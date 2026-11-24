from sqlalchemy import Column, String, Integer, ForeignKey, DateTime, func
from sqlalchemy.orm import relationship
from app.database.db import Base


class TimeTable(Base):
    """Metadata of a generated PDF. The timetable itself lives in the user's
    timetablegen database (run_id references timetable_run there)."""
    __tablename__ = "time_tables"
    id = Column(Integer, primary_key=True)
    run_id = Column(Integer, nullable=False)
    cohort_id = Column(String(100), nullable=False)
    title = Column(String(200), nullable=False)
    url = Column(String(255), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    user = relationship("User", back_populates="time_tables", passive_deletes=True)