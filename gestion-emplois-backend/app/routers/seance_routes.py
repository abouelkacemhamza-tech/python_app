from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.api.deps import get_db, get_current_user_id
from app.repository.seance_repository import seance_repository
from app.services.pdf_service import pdf_service
from app.services.time_table_service import time_table_service
from app.services.timetable_transformation_service import timetable_transformation_service
from app.services.data_retrieval_service import data_retrieval_service
from app.schemas.time_table import TimeTableCreate
from app.models.time_table import TimeTable
from typing import List, Dict, Any
import os

router = APIRouter(prefix="/seances", tags=["Seances"])

@router.post("/bulk")
def bulk_create_seances(
    payload: Dict[str, Any], # Expecting {"seances": [...], "display_timetable": [...]}
    db: Session = Depends(get_db),
    user_id: int = Depends(get_current_user_id)
):
    """
    Bulk create seances and generate PDFs using synchronized preview data.
    """
    try:
        grouped_seances = payload.get("seances", [])
        display_timetables = payload.get("display_timetable", [])
        
        if not grouped_seances:
             raise HTTPException(status_code=400, detail="No seances provided")
             
        created_seances = seance_repository.bulk_create(db, grouped_seances, user_id)
        
        static_path = os.path.join(os.path.dirname(os.path.dirname(__file__)), "static")
        created_timetables_count = 0
        
        for tt_data in display_timetables:
            field_name = tt_data.get("field")
            semester = tt_data.get("semester")
            schedule = tt_data.get("schedule")
            
            # Generate PDF
            pdf_url = pdf_service.generate_timetable_pdf(field_name, str(semester), schedule, static_path)
            
            # Create TimeTable Record
            # Calculate dynamic university year to match PDF
            from datetime import datetime
            now = datetime.now()
            if now.month >= 9:
                university_year = f"{now.year}-{now.year + 1}"
            else:
                university_year = f"{now.year - 1}-{now.year}"
            
            tt_create = TimeTableCreate(
                university_year=university_year, 
                semester=int(semester.replace("S", "")) if isinstance(semester, str) and semester.startswith("S") else 1, # Parsing S1 -> 1
                field=field_name,
                url=pdf_url
            )
            db.query(TimeTable).filter(
                TimeTable.user_id == user_id,
                TimeTable.field == field_name,
                TimeTable.semester == tt_create.semester,
            ).delete(synchronize_session=False)
            time_table_service.create(db, tt_create, user_id)
            created_timetables_count += 1

        return {
            "message": "Seances created and PDF generated successfully", 
            "count": len(created_seances),
            "pdfs_generated": created_timetables_count
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.delete("/")
def delete_all_seances(
    db: Session = Depends(get_db),
    user_id: int = Depends(get_current_user_id)
):
    """
    Deletes all seances for the current user.
    """
    try:
        seance_repository.delete_all(db, user_id)
        return {"message": "All seances deleted successfully"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
