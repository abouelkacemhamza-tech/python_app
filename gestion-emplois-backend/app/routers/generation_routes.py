from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.api.deps import get_current_user_id, get_db, get_user_db
from app.models.time_table import TimeTable
from app.schemas.time_table import TimeTableRead
from app.services import generation_service
from app.services.pdf_service import pdf_service

import os

router = APIRouter(prefix="/generation", tags=["Generation"])

STATIC_PATH = os.path.join(os.path.dirname(os.path.dirname(__file__)), "static")


@router.get("/data")
def get_generation_data(db: Session = Depends(get_user_db)):
    """Overview of the data that will be fed to the generator (diagnostics)."""
    return generation_service.get_overview(db)


@router.post("/generate")
async def generate_timetable(
    mode: str = Query("best", pattern="^(best|rl|greedy)$"),
    user_id: int = Depends(get_current_user_id),
):
    """Generate a timetable with the timetablegen package (RL model and/or greedy).

    Returns the GenerationResult as JSON; the run is saved in the user's database.
    """
    return await generation_service.run_generation(user_id, mode)


@router.get("/runs")
def get_runs(db: Session = Depends(get_user_db)):
    """History of generation runs (newest first)."""
    return generation_service.list_runs(db)


@router.get("/runs/{run_id}")
def get_run(run_id: int, db: Session = Depends(get_user_db)):
    """Run details + the full timetable JSON (placements with names)."""
    return generation_service.get_run_detail(db, run_id)


@router.delete("/runs/{run_id}", status_code=204)
def delete_run(run_id: int, db: Session = Depends(get_user_db),
               main_db: Session = Depends(get_db),
               user_id: int = Depends(get_current_user_id)):
    generation_service.delete_run(db, run_id)
    # drop PDF metadata of that run (files included)
    for tt in main_db.query(TimeTable).filter(TimeTable.user_id == user_id,
                                              TimeTable.run_id == run_id).all():
        if tt.url:
            path = os.path.join(STATIC_PATH, "timetables", os.path.basename(tt.url))
            if os.path.isfile(path):
                try:
                    os.remove(path)
                except OSError:
                    pass
        main_db.delete(tt)
    main_db.commit()
    return None


@router.post("/runs/{run_id}/validate")
def validate_run(run_id: int, db: Session = Depends(get_user_db),
                 main_db: Session = Depends(get_db),
                 user_id: int = Depends(get_current_user_id)):
    """Publish the run and generate one protected PDF per cohort."""
    run = generation_service.publish_run(db, run_id)
    detail = generation_service.get_run_detail(db, run_id)
    placements = detail["data"]["placements"]
    cohort_labels = {c["id"]: c["label"] for c in detail["cohorts"]}

    by_cohort: dict[str, list] = {}
    for p in placements:
        by_cohort.setdefault(p["year_id"], []).append(p)

    pdfs = []
    for cohort_id, items in sorted(by_cohort.items()):
        label = cohort_labels.get(cohort_id, cohort_id)
        filename = pdf_service.generate_cohort_pdf(
            label,
            {"run_id": run_id, "cohort_id": cohort_id,
             "method": run.method, "soft_score": run.soft_score,
             "n_sessions": len(items)},
            items, STATIC_PATH)
        main_db.query(TimeTable).filter(TimeTable.user_id == user_id,
                                        TimeTable.run_id == run_id,
                                        TimeTable.cohort_id == cohort_id).delete(
            synchronize_session=False)
        tt = TimeTable(user_id=user_id, run_id=run_id, cohort_id=cohort_id,
                       title=label, url=filename)
        main_db.add(tt)
        main_db.commit()
        main_db.refresh(tt)
        pdfs.append(TimeTableRead.model_validate(tt))

    return {"published": True, "run_id": run_id, "pdfs": pdfs}