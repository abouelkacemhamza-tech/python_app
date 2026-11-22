# timetablegen 

Generates a complete weekly university timetable from the data stored in a **PostgreSQL** database and saves the result back into the same database.

```python
from timetablegen import gen

res = gen("user", "password", "localhost", "university_db")           
print(res.valid, res.run_id, res.soft_score)

res = gen("user", "password", "localhost", "university_db", "greedy", include_data=True)
res.data          
res.json()        

```

---

## 1. How it works

```text
 PostgreSQL ──read──▶ in-memory university ──▶ checks ──▶ solver(s) ──▶ validator ──▶ save ──▶ PostgreSQL
 (8 input tables)     majors, cohorts, TP      data OK?    RL model      independent    1 transaction   (4 output tables)
                      groups, modules,         feasible?   and/or        re-check of    timetable_run,
                      teachers, rooms                      greedy        every rule     placement, ...

```

1. **Log in** to PostgreSQL with the given credentials (the password is never logged or put in error messages).
2. **Read** the university from the tables listed in [section 4](https://www.google.com/search?q=%234-data-it-reads-from-the-database).
3. **Check the data.** Inconsistent data (e.g. TP group sizes that do not add up) raises an error; data that can never be scheduled (e.g. a module without a teacher) is reported before any work is done.
4. **Expand modules into activities.** Each module becomes one or more schedulable sessions (a 2 h or 4 h block, one TP session per lab group, ...).
5. **Solve** with the selected `mode`:

| mode | what runs |
| --- | --- |
| `"best"` *(default)* | runs **both** solvers on the same data and keeps the better one: a complete valid schedule always beats an incomplete one; between two valid schedules the higher quality score wins. If neither is valid, up to `retries` (default 3) extra sampled RL attempts are made. If the RL model cannot be loaded, `best` silently falls back to greedy. |
| `"rl"` | the trained reinforcement-learning policy (MaskablePPO) places the sessions one at a time. |
| `"greedy"` | a constraint-aware greedy heuristic with limited backtracking (no model, no torch needed at run time). |

6. **Validate.** Every produced schedule is re-checked by a separate validator that rebuilds all occupancy from the placements alone. A timetable is **valid** only if *every* session is placed and there are **zero** hard-rule violations. Nothing invalid is ever written as a timetable.
7. **Save** everything in a single database transaction (all or nothing) and return a `GenerationResult`.

Every call produces a **new run**; earlier runs are kept (history).

> Which solver wins? In the evaluation of the trained model, greedy solved slightly more instances than RL and scored higher on quality, while RL sometimes solves instances greedy misses. `best` exists to get the benefit of both; in practice it will mostly return the greedy timetable. `res.runs` shows what each solver achieved.

---

## 2. Install

```bash
pip install timetablegen.whl

```

Requires Python ≥ 3.10. Dependencies (installed automatically): `torch`, `stable-baselines3`, `sb3-contrib`, `gymnasium`, `numpy`, `SQLAlchemy ≥ 2`, `psycopg2-binary`. The trained model (`best_model.zip`, 3 MB) and the SQL schemas are **bundled in the wheel**. To save disk space you can install the CPU-only torch first (`pip install torch --index-url [https://download.pytorch.org/whl/cpu](https://download.pytorch.org/whl/cpu)`).

---

## 3. Inputs (arguments)

```python
gen(user, password, host, db, mode="best", *, port=5432, include_data=False,
    retries=3, publish=False, save=True, force=False, model_path=None) -> GenerationResult

```

| argument       | required | default       | meaning                                                                                                                  |
| -------------- | -------- | ------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `user`         | yes      |               | PostgreSQL user                                                                                                          |
| `password`     | yes      |               | PostgreSQL password (special characters such as `@ : / #` are fine)                                                      |
| `host`         | yes      |               | server host name or IP                                                                                                   |
| `db`           | yes      |               | database name                                                                                                            |
| `mode`         | no       | `"best"`      | `"best"`, `"rl"` or `"greedy"` (see above). Anything else raises `ValueError` before connecting                          |
| `port`         | no       | `5432`        | server port                                                                                                              |
| `include_data` | no       | `False`       | `True` → the timetable is also returned as JSON-ready dict in `res.data`                                                 |
***There are others but we will not touch them so i will not put them here***

Other entry points:

* `await agen(...)` – same arguments, async (runs `gen` in a worker thread; use it in FastAPI endpoints).
* `generate(engine, mode="best", ...)` – same options but takes an existing SQLAlchemy **Hadik Li Gal Hamza** `Engine` instead of credentials.
* `preload_model()` –load torch + the model at application start-up (otherwise the first RL call loads it, ~3 s).
* `create_schema(engine)`  create the tables
---

## 4. Data it reads from the database

The package reads **8 tables by name and column name** (extra columns are ignored). The exact DDL is in `timetablegen/schema/postgres.sql`.

| table            | columns used                                               | meaning                                                                                   |
| ---------------- | ---------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| `major`          | `id`, `name`                                               | a field of study                                                                          |
| `cohort`         | `id`, `major_id`, `academic_year`, `student_count`         | one academic year of one major (a class). The timetable is built per cohort               |
| `tp_group`       | `id`, `cohort_id`, `student_count`                         | fixed lab sub-groups of a cohort (e.g. G1…G4). Their sizes must add up to the cohort size |
| `teacher`        | `id`, `name`, `max_weekly_hours`                           | teaching staff and their weekly limit                                                     |
| `room`           | `id`, `name`, `capacity`                                   | rooms                                                                                     |
| `room_type`      | `room_id`, `activity_type`                                 | which kinds of session each room can host (a room may have several)                       |
| `module`         | `id`, `name`, `cohort_id`, `weekly_hours`, `two_hour_type` | a subject taught to a cohort                                                              |
| `module_teacher` | `module_id`, `activity_type`, `teacher_id`                 | which teachers are allowed to teach which part of a module                                |

### Value domains

* `activity_type` ∈ `COURSE` (lecture), `TD` (tutorial), `TP` (lab, one session per group), `COURSE_TD` (lecture + tutorial in one block).
* `module.weekly_hours` ∈ `2`, `4`, `6`. `two_hour_type` (`COURSE`/`TD`/`TP`) is required for 2 h modules and must be NULL otherwise.
* IDs are text (e.g. `MAJ001_Y1`, `T0001`, `R0001`).

### How a module becomes sessions ("activities")

| `weekly_hours`           | sessions created                                                                | teacher list used    |
| ------------------------ | ------------------------------------------------------------------------------- | -------------------- |
| 2, type `COURSE` or `TD` | 1 whole-cohort session of 2 h                                                   | that type            |
| 2, type `TP`             | one 2 h session **per TP group** of the cohort                                  | `TP`                 |
| 4                        | 1 whole-cohort `COURSE_TD` block of 4 h                                         | `COURSE_TD`          |
| 6                        | 1 whole-cohort `COURSE_TD` block of 4 h **+** one 2 h `TP` session per TP group | `COURSE_TD` and `TP` |

Activity ids look like `MAJ001_Y1_M01__COURSE_TD__WHOLE` and `MAJ001_Y1_M01__TP__MAJ001_Y1_G1`.

### Checks done before solving

* **Error (`InvalidDataError`):** unknown references (major/cohort/teacher), duplicate ids, non-positive sizes/hours/capacities, TP group sizes not summing to the cohort size, a cohort without TP groups, invalid hours/types, a room without types, an empty teacher list for a listed type, **no modules at all**.
* **Infeasible (`InfeasibleDataError`):** a session with no eligible teacher, no teacher with enough weekly hours, or no room of the right type and capacity; total teaching hours above total teacher capacity; whole-cohort hours exceeding the week. (`force=True` tries anyway.)

---

## 5. The scheduling rules

**The week:** Monday–Friday, four 2-hour slots per day, with a lunch break:

| slot | time        |     | slot | time        |
| ---- | ----------- | --- | ---- | ----------- |
| `S1` | 08:00–10:00 |     | `S3` | 14:00–16:00 |
| `S2` | 10:00–12:00 |     | `S4` | 16:00–18:00 |

A 2 h session occupies one slot; a **4 h block occupies two consecutive slots and must start at `S1` (S1+S2) or `S3` (S3+S4)** so it never straddles lunch.

**Hard rules** (all must hold, otherwise the timetable is not valid and is not saved):

1. Every session is scheduled exactly once.
2. A teacher is only used for sessions they are allowed to teach (`module_teacher`).
3. A teacher is never in two places at once, and never exceeds `max_weekly_hours`.
4. A room is never double-booked.
5. The room has the right type for the session and `capacity ≥ number of students`.
6. A cohort never has two overlapping sessions; a TP session for one group may run in parallel with TP sessions of *other* groups of the same cohort, but not with a whole-cohort session or another session of the same group.
7. 4 h blocks start only at `S1` or `S3`.

**Soft quality score** (`soft_score`, 0–1, higher is better; used to compare valid timetables and reported in the result). Weighted mean of: fewer idle gaps for students (30 %), balanced load across days (15 %), few full-length days (15 %), few single-session days (10 %), few sessions in the last slot `S4` (10 %), room size matching class size (10 %), fewer idle gaps for teachers (10 %).

---

## 6. Outputs

### 6.1 The returned object  `GenerationResult`

| field             | meaning                                                                                                                                            |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `valid`           | `True` only for a complete timetable with 0 hard-rule violations                                                                                   |
| `run_id`          | id of the new row in `timetable_run` (`None` if `save=False`)                                                                                      |
| `method`          | solver that produced the chosen timetable: `"greedy"`, `"rl"` or `"rl-sampled"`                                                                    |
| `mode`            | the mode that was requested                                                                                                                        |
| `n_activities`    | number of sessions that had to be scheduled                                                                                                        |
| `completion`      | fraction of sessions placed (`1.0` when valid)                                                                                                     |
| `hard_violations` | number of rule violations found by the validator (`0` when valid)                                                                                  |
| `soft_score`      | quality score 0–1                                                                                                                                  |
| `seconds`         | total time of the call                                                                                                                             |
| `saved`           | whether anything was written to the database                                                                                                       |
| `runs`            | list with one summary per solver that ran: `method, valid, complete, completion, hard_violations, soft_score, seconds, failure_reason, backtracks` |
| `message`         | human-readable summary                                                                                                                             |
| `data`            | the timetable JSON  **only** if `include_data=True` **and** the run is valid, otherwise `None`                                                     |

It is a dataclass: `res.to_dict()` gives a plain dict, and FastAPI can return it directly. `res.json()` returns the `data` as a string (raises `ValueError` if there is no data).

### 6.2 The timetable JSON  `res.data`

```json
{
  "instance_id": "university_db",
  "schema_version": "1.0.0",
  "run_id": 12,
  "method": "rl",
  "mode": "best",
  "generated_at": "2026-11-22T03:41:09+00:00",
  "n_activities": 812,
  "valid": true,
  "hard_violations": 0,
  "soft_score": 0.9435,
  "placements": [
    {
      "activity_id": "MAJ001_Y1_M05__COURSE_TD__WHOLE",
      "module_id": "MAJ001_Y1_M05",   "module_name": "MAJ001_Y1 M5",
      "major_id": "MAJ001",           "year_id": "MAJ001_Y1",
      "activity_type": "COURSE_TD",   "group_id": null,   "group_size": null,
      "day": "MON", "start_slot": "S1", "end_slot": "S2",
      "start_time": "08:00", "end_time": "12:00",
      "teacher_id": "T0094", "teacher_name": "Teacher 94",
      "room_id": "R0061",    "room_name": "course_room_61",
      "duration_hours": 4,   "student_count": 157
    }
  ]
}

```

One record per session, sorted by cohort (`year_id` = the cohort id), day, slot. `group_id` / `group_size` are set only for TP sessions. This is the same structure as the `timetable.json` of the earlier script, plus `run_id`, `method`, `mode`, `generated_at`, `soft_score`, `teacher_name`, `room_name`. The JSON is identical to what is stored in `placement` for that run.

Group it however you need, e.g. per cohort:

```python
from collections import defaultdict
by_cohort = defaultdict(list)
for p in res.data["placements"]:
    by_cohort[p["year_id"]].append(p)

```

### 6.3 When no valid timetable is found

This is **not** an exception. You get `valid=False`, `data=None`, `completion < 1` / `hard_violations > 0`, and `message` explains why. A `timetable_run` row is still saved (with `is_valid = false`, **no placements**) so failures are visible in the history.

---

## 7. Tables it writes to

All writes happen in **one transaction**. Four tables are written:

| table | what is written | when |
| --- | --- | --- |
| `activity` | the sessions derived from the modules (`id, module_id, activity_type, duration_hours, student_count, tp_group_id`). Only **missing** ids are inserted; existing rows are never changed or deleted | every saved run |
| `timetable_run` | **one row per call**: `id` (auto), `created_at`, `method`, `mode`, `is_valid`, `hard_violations`, `soft_score`, `is_published` | every saved run (valid or not) |
| `placement` | **the timetable**: one row per session  `run_id, activity_id, day, start_slot, teacher_id, room_id`. Primary key `(run_id, activity_id)` | valid runs only |
| `placement_slot` | the same placements expanded to **one row per occupied 2 h slot** (a 4 h block = 2 rows): `run_id, activity_id, day, slot, teacher_id, room_id`. `UNIQUE (run_id, teacher_id, day, slot)` and `UNIQUE (run_id, room_id, day, slot)` make the database itself refuse teacher/room double-booking | valid runs only |

The 8 input tables are **never modified**. Runs are never deleted: delete old ones yourself if you want (`DELETE FROM timetable_run WHERE id = ...` cascades to `placement` and `placement_slot`). Because `placement` rows reference `activity`, activities are kept even when the curriculum later changes.

Two views are created by the schema for convenience: `v_timetable` (placements joined with module/cohort/time) and `v_teacher_load` (scheduled vs. maximum hours per teacher).

**Useful queries**

```sql
-- the published timetable (or the newest valid one)
SELECT id FROM timetable_run WHERE is_valid ORDER BY is_published DESC, id DESC LIMIT 1;

-- weekly timetable of one cohort for a run
SELECT day, start_slot, module, activity_type, tp_group, teacher_id, room_id
FROM v_timetable
WHERE run_id = 12 AND cohort = 'MAJ001_Y1'
ORDER BY CASE day WHEN 'MON' THEN 1 WHEN 'TUE' THEN 2 WHEN 'WED' THEN 3 WHEN 'THU' THEN 4 ELSE 5 END, start_slot;

-- teacher workload
SELECT * FROM v_teacher_load WHERE run_id = 12 ORDER BY scheduled_hours DESC;

```

---

## 8. Errors

All inherit from `timetablegen.TimetableGenError`.

| exception                 | when                                                                                                       | extra attribute  |
| ------------------------- | ---------------------------------------------------------------------------------------------------------- | ---------------- |
| `DatabaseConnectionError` | cannot log in / reach the server / unknown database (message has user, host, port, db  never the password) |                  |
| `SchemaError`             | a required table is missing                                                                                | `.missing`       |
| `InvalidDataError`        | inconsistent data, or no modules                                                                           | `.errors` (list) |
| `InfeasibleDataError`     | data can never be scheduled                                                                                | `.issues` (list) |
| `ModelError`              | the RL model cannot be loaded  **only** in `mode="rl"` (`best` falls back to greedy)                       | Makhasox ikon    |
| `ValueError`              | unknown `mode`                                                                                             |                  |

---

## 9. Using it in FastAPI

```python
import os
from contextlib import asynccontextmanager
from fastapi import FastAPI, HTTPException
from timetablegen import agen, preload_model, TimetableGenError

DB = dict(user=os.environ["DB_USER"], password=os.environ["DB_PASS"],
          host=os.environ["DB_HOST"], db=os.environ["DB_NAME"])

@asynccontextmanager
async def lifespan(app):
    preload_model()                       # load torch + the model once at start-up
    yield

app = FastAPI(lifespan=lifespan)

@app.post("/timetables/generate")
async def generate_timetable(mode: str = "best", with_data: bool = False):
    try:
        return await agen(DB["user"], DB["password"], DB["host"], DB["db"], mode, include_data=with_data)
    except TimetableGenError as e:                    # bad / infeasible data, no connection, ...
        raise HTTPException(status_code=422, detail=str(e))
    except ValueError as e:                           # unknown mode
        raise HTTPException(status_code=400, detail=str(e))

```

* `agen` runs the CPU-bound work in a worker thread, so the event loop stays responsive.
* The model is loaded **once per process** and RL inference is serialised by a lock, so concurrent requests are safe (verified with 3–4 simultaneous calls). With several uvicorn workers each worker loads its own copy.
* For jobs you do not want to wait for, call the sync `gen(...)` from `BackgroundTasks` and read the outcome later from `timetable_run` / `placement`.
* Each call creates a new `timetable_run`; two simultaneous calls simply produce two runs.

---

## 10. Creating the tables

If your database does not have the tables yet:

```python
from timetablegen import make_engine, create_schema
create_schema(make_engine("user", "password", "localhost", "university_db"))   # empty database only

```

This runs `timetablegen/schema/postgres.sql` (tables, constraints, indexes, reference rows `day`, `time_slot`, `activity_type`, and the two views). 

---

## 12. Arch

```text
src/timetablegen/
  api.py            gen(), agen(), generate(), preload_model()
  db.py             read tables -> university; write run/placements
  engine.py         credentials -> SQLAlchemy engine
  solver.py         rl / greedy / best, model cache + lock
  model.py          data model, module -> activity expansion
  validation.py     data checks + independent schedule validator
  candidates.py, env.py, scoring.py, baselines.py    scheduling engine (identical to training)
  export.py         builds the res.data JSON
  result.py, errors.py, schema_tools.py, demo.py
  weights/best_model.zip     trained model        schema/postgres.sql, sqlite.sql

```

Demo data: `from timetablegen.demo import seed_demo_database; seed_demo_database(engine, "small", 3000001)` fills empty tables with a generated university (profiles `tiny`, `small`, `medium`, `large`).
