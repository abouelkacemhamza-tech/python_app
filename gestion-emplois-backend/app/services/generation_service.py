"""Timetable generation through the timetablegen package (RL model + greedy).

The package reads the 8 input tables of the user's database and writes the result
(activity / timetable_run / placement / placement_slot) in one transaction.
"""
from __future__ import annotations

import asyncio
import logging

import timetablegen as ttg
from fastapi import HTTPException
from sqlalchemy import func, text
from sqlalchemy.orm import Session

from app.database.user_db import get_user_engine
from app.models.academic import (Activity, Cohort, Major, Module, Placement, Room, RoomType,
                                 Teacher, TimetableRun, TPGroup)

log = logging.getLogger(__name__)

SLOT_ORDER = {"S1": 0, "S2": 1, "S3": 2, "S4": 3}
DAY_ORDER = {"MON": 0, "TUE": 1, "WED": 2, "THU": 3, "FRI": 4}


async def run_generation(user_id: int, mode: str) -> dict:
    """Run the solver in a worker thread (CPU-bound) and return result.to_dict()."""
    engine = get_user_engine(user_id)
    try:
        result = await asyncio.to_thread(ttg.generate, engine, mode, include_data=True)
    except ttg.InvalidDataError as e:
        raise HTTPException(status_code=422,
                            detail={"message": str(e), "errors": e.errors})
    except ttg.InfeasibleDataError as e:
        raise HTTPException(status_code=422,
                            detail={"message": str(e), "issues": e.issues})
    except ttg.SchemaError as e:
        raise HTTPException(status_code=500,
                            detail={"message": str(e), "missing": e.missing})
    except ttg.DatabaseConnectionError as e:
        raise HTTPException(status_code=503, detail={"message": str(e)})
    except ttg.ModelError as e:
        raise HTTPException(status_code=500, detail={"message": str(e)})
    except ValueError as e:
        raise HTTPException(status_code=400, detail={"message": str(e)})
    return result.to_dict()


def get_overview(db: Session) -> dict:
    """Compact summary of the data that will be fed to the generator."""
    n = lambda model: db.query(func.count(model.id)).scalar()
    demand = db.query(func.coalesce(func.sum(Module.weekly_hours), 0)).scalar()
    capacity = db.query(func.coalesce(func.sum(Teacher.max_weekly_hours), 0)).scalar()
    rooms_by_type = dict(db.query(RoomType.activity_type, func.count(RoomType.room_id))
                         .group_by(RoomType.activity_type).all())
    return {
        "majors": n(Major), "cohorts": n(Cohort), "tp_groups": n(TPGroup),
        "teachers": n(Teacher), "rooms": n(Room), "modules": n(Module),
        "weekly_teaching_hours": int(demand), "teacher_capacity_hours": int(capacity),
        "rooms_by_type": rooms_by_type,
    }


# ------------------------------------------------------------------ runs & display

def _run_summary(run: TimetableRun, n_placements: int) -> dict:
    return {
        "id": run.id,
        "created_at": run.created_at.isoformat() if run.created_at else None,
        "method": run.method, "mode": run.mode,
        "is_valid": bool(run.is_valid), "hard_violations": run.hard_violations,
        "soft_score": run.soft_score, "is_published": bool(run.is_published),
        "n_placements": n_placements,
    }


def list_runs(db: Session) -> list[dict]:
    counts = dict(db.query(Placement.run_id, func.count(Placement.activity_id))
                  .group_by(Placement.run_id).all())
    runs = db.query(TimetableRun).order_by(TimetableRun.id.desc()).all()
    return [_run_summary(r, counts.get(r.id, 0)) for r in runs]


def get_run(db: Session, run_id: int) -> TimetableRun:
    run = db.get(TimetableRun, run_id)
    if not run:
        raise HTTPException(status_code=404, detail="Run not found")
    return run


def build_run_data(db: Session, run: TimetableRun) -> dict | None:
    """Rebuild the timetable JSON (same shape as GenerationResult.data) from the DB."""
    if not run.is_valid:
        return None
    rows = (db.query(Placement, Activity, Module, Cohort, Major, Teacher, Room)
            .join(Activity, Activity.id == Placement.activity_id)
            .join(Module, Module.id == Activity.module_id)
            .join(Cohort, Cohort.id == Module.cohort_id)
            .join(Major, Major.id == Cohort.major_id)
            .join(Teacher, Teacher.id == Placement.teacher_id)
            .join(Room, Room.id == Placement.room_id)
            .filter(Placement.run_id == run.id).all())

    slot_times = {code: (start, end) for code, start, end in
                  db.execute(text("SELECT code, start_time, end_time FROM time_slot")).all()}
    slots = sorted(slot_times, key=lambda c: SLOT_ORDER[c])

    placements = []
    for p, a, m, c, maj, t, r in rows:
        end_idx = SLOT_ORDER[p.start_slot] + a.duration_hours // 2 - 1
        end_slot = slots[end_idx]
        placements.append({
            "activity_id": a.id, "module_id": m.id, "module_name": m.name,
            "major_id": maj.id, "year_id": c.id, "activity_type": a.activity_type,
            "group_id": a.tp_group_id,
            "group_size": a.student_count if a.tp_group_id else None,
            "day": p.day, "start_slot": p.start_slot, "end_slot": end_slot,
            "start_time": slot_times[p.start_slot][0], "end_time": slot_times[end_slot][1],
            "teacher_id": t.id, "teacher_name": t.name,
            "room_id": r.id, "room_name": r.name,
            "duration_hours": a.duration_hours, "student_count": a.student_count,
        })
    placements.sort(key=lambda x: (x["year_id"], DAY_ORDER[x["day"]],
                                   SLOT_ORDER[x["start_slot"]], x["group_id"] or ""))
    return {
        "instance_id": db.get_bind().url.database,
        "schema_version": "1.0.0",
        "run_id": run.id, "method": run.method, "mode": run.mode,
        "generated_at": run.created_at.isoformat() if run.created_at else None,
        "n_activities": len(placements), "valid": True, "hard_violations": 0,
        "soft_score": run.soft_score,
        "placements": placements,
    }


def cohorts_info(db: Session) -> list[dict]:
    cohorts = (db.query(Cohort, Major).join(Major, Major.id == Cohort.major_id)
               .order_by(Cohort.id).all())
    return [{"id": c.id, "major_id": c.major_id, "major_name": maj.name,
             "academic_year": c.academic_year, "student_count": c.student_count,
             "label": f"{maj.name}   Year {c.academic_year}"} for c, maj in cohorts]


def get_run_detail(db: Session, run_id: int) -> dict:
    run = get_run(db, run_id)
    n = db.query(func.count(Placement.activity_id)).filter(Placement.run_id == run_id).scalar()
    return {"run": _run_summary(run, n), "data": build_run_data(db, run),
            "cohorts": cohorts_info(db)}


def delete_run(db: Session, run_id: int) -> None:
    run = get_run(db, run_id)
    db.delete(run)  # cascades to placement / placement_slot
    db.commit()


def publish_run(db: Session, run_id: int) -> TimetableRun:
    run = get_run(db, run_id)
    if not run.is_valid:
        raise HTTPException(status_code=422,
                            detail="Only a valid timetable can be published")
    db.query(TimetableRun).update({TimetableRun.is_published: False},
                                  synchronize_session=False)
    run.is_published = True
    db.commit()
    db.refresh(run)
    return run