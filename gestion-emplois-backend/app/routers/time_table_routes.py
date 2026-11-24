import os

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from app.api.deps import get_current_user_id, get_db
from app.models.time_table import TimeTable
from app.schemas.time_table import TimeTableRead

router = APIRouter(prefix="/time-tables", tags=["TimeTables"])

STATIC_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), "static", "timetables")


@router.get("", response_model=list[TimeTableRead])
def get_time_tables(db: Session = Depends(get_db),
                    user_id: int = Depends(get_current_user_id)):
    return (db.query(TimeTable).filter(TimeTable.user_id == user_id)
            .order_by(TimeTable.id.desc()).all())


@router.get("/{tt_id}", response_model=TimeTableRead)
def get_time_table(tt_id: int, db: Session = Depends(get_db),
                   user_id: int = Depends(get_current_user_id)):
    tt = db.get(TimeTable, tt_id)
    if not tt or tt.user_id != user_id:
        raise HTTPException(status_code=404, detail="Timetable not found")
    return tt


@router.get("/{tt_id}/download")
def download_time_table(tt_id: int, db: Session = Depends(get_db),
                        user_id: int = Depends(get_current_user_id)):
    tt = db.get(TimeTable, tt_id)
    if not tt:
        raise HTTPException(status_code=404, detail="Timetable not found")
    if tt.user_id != user_id:
        raise HTTPException(status_code=403, detail="Not authorized")
    filename = os.path.basename(tt.url or "")
    filepath = os.path.join(STATIC_DIR, filename)
    if not filename or not os.path.isfile(filepath):
        raise HTTPException(status_code=404, detail="PDF not found")
    return FileResponse(filepath, media_type="application/pdf", filename=filename)


@router.delete("/{tt_id}", status_code=204)
def delete_time_table(tt_id: int, db: Session = Depends(get_db),
                      user_id: int = Depends(get_current_user_id)):
    tt = db.get(TimeTable, tt_id)
    if not tt or tt.user_id != user_id:
        raise HTTPException(status_code=404, detail="Timetable not found")
    if tt.url:
        filepath = os.path.join(STATIC_DIR, os.path.basename(tt.url))
        if os.path.isfile(filepath):
            try:
                os.remove(filepath)
            except OSError:
                pass
    db.delete(tt)
    db.commit()
    return None