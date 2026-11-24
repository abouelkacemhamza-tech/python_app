from pydantic import BaseModel
from datetime import datetime
from typing import Optional


class TimeTableRead(BaseModel):
    id: int
    run_id: int
    cohort_id: str
    title: str
    url: Optional[str] = None
    created_at: Optional[datetime] = None

    class Config:
        from_attributes = True