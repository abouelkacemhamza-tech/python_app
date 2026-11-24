# University Timetable Generator (RL model + FastAPI + React)

Full-stack application that generates conflict-free weekly university timetables with the
trained reinforcement-learning package **`timetablegen`** (in [`Model/`](Model/README.md)),
then displays and exports them per cohort.

```
frontend/                  React 19 + Vite + Tailwind (port 3000)
gestion-emplois-backend/   FastAPI + PostgreSQL + Alembic (port 8000)
Model/                     timetablegen wheel + documentation (read-only)
```

## How it fits together

- The backend stores **accounts** in a main PostgreSQL database (`emploi_db`).
- Each user gets **their own database** (`emploi_u<id>`) created at registration with the
  **exact schema the model was trained on** (`major`, `cohort`, `tp_group`, `teacher`, `room`,
  `room_type`, `module`, `module_teacher` + output tables `activity`, `timetable_run`,
  `placement`, `placement_slot`). The package reads all rows of its tables, so per-user
  databases keep everyone's data isolated.
- Generation calls `timetablegen.generate(...)`   modes: `best` (RL + greedy, keeps the better
  valid timetable), `rl`, `greedy`. Results are saved by the package itself; the backend reads
  them back for display and PDF export.
- The RL model is loaded **lazily on the first RL generation**, so the API starts immediately.
  Set `PRELOAD_MODEL=true` to warm it up at startup instead.
- The week is **Monday–Friday**, slots **08:00–10:00 / 10:00–12:00 / 14:00–16:00 / 16:00–18:00**;
  4h blocks span two consecutive slots (start S1 or S3). Modules are 2h (COURSE/TD/TP),
  4h (COURSE_TD) or 6h (COURSE_TD + TP per group).
- Only real, user-entered data is used: there is no demo/sample dataset in the app.

## Quickstart

### 1. PostgreSQL

Needs a running PostgreSQL and a role with `CREATEDB` (per-user databases):

```sql
CREATE ROLE emploi LOGIN PASSWORD 'change-me' CREATEDB;
CREATE DATABASE emploi_db OWNER emploi;
```

(Any local PostgreSQL works   system service, or a user-owned cluster:
`initdb -D ~/pgdata/emploi -U postgres` then `pg_ctl -D ~/pgdata/emploi start`.)

### 2. Backend

```bash
cd gestion-emplois-backend
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
bash scripts/install_model_pkg.sh        # installs Model/timetablegen.whl (torch CPU recommended)
cp .env.example .env                     # set DATABASE_URL + SECRET_KEY
alembic upgrade head
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

### 3. Frontend

```bash
cd frontend
npm ci
npm run dev                              # http://localhost:3000
```

### 4. Use it

Register → create your data in this order: **Majors → Cohorts → Teachers → Rooms → Modules** →
**Generate Schedule** → review the weekly grids → **Validate & create PDFs** → download from the
Time Table page. The dashboard shows a setup hint while majors/cohorts/modules are still missing.

See the per-part READMEs for details:
[backend](gestion-emplois-backend/README.md) · [frontend](frontend/README.md) · [model package](Model/README.md).
