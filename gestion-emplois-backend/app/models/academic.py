"""ORM models mirroring the timetablegen schema (see Model/README.md section 4).

These tables live in each user's own database and are created by
``timetablegen.create_schema``   never by Alembic. Column names and types match the
bundled ``timetablegen/schema/postgres.sql`` exactly; the package reads them by name.
A separate declarative base keeps them out of the main database's metadata.
"""
from sqlalchemy import Column, String, Integer, Text, ForeignKey, Boolean, Float, DateTime
from sqlalchemy.orm import declarative_base, relationship

AcademicBase = declarative_base()

ACTIVITY_TYPES = ("COURSE", "TD", "TP", "COURSE_TD")
TWO_HOUR_TYPES = ("COURSE", "TD", "TP")
WEEKLY_HOURS_CHOICES = (2, 4, 6)


class ActivityTypeRef(AcademicBase):
    """Reference table seeded by the package schema."""
    __tablename__ = "activity_type"
    code = Column(Text, primary_key=True)


class DayRef(AcademicBase):
    __tablename__ = "day"
    code = Column(Text, primary_key=True)
    day_order = Column(Integer, nullable=False)
    name = Column(Text, nullable=False)


class TimeSlotRef(AcademicBase):
    __tablename__ = "time_slot"
    code = Column(Text, primary_key=True)
    slot_order = Column(Integer, nullable=False)
    start_time = Column(Text, nullable=False)
    end_time = Column(Text, nullable=False)
    can_start_4h = Column(Integer, nullable=False)


class Major(AcademicBase):
    __tablename__ = "major"
    id = Column(Text, primary_key=True)                      # MAJ001
    name = Column(Text, nullable=False)

    cohorts = relationship("Cohort", back_populates="major", passive_deletes=True)


class Cohort(AcademicBase):
    __tablename__ = "cohort"
    id = Column(Text, primary_key=True)                      # MAJ001_Y1
    major_id = Column(Text, ForeignKey("major.id"), nullable=False)
    academic_year = Column(Integer, nullable=False)
    student_count = Column(Integer, nullable=False)

    major = relationship("Major", back_populates="cohorts")
    tp_groups = relationship("TPGroup", back_populates="cohort", passive_deletes=True)
    modules = relationship("Module", back_populates="cohort", passive_deletes=True)


class TPGroup(AcademicBase):
    __tablename__ = "tp_group"
    id = Column(Text, primary_key=True)                      # MAJ001_Y1_G1
    cohort_id = Column(Text, ForeignKey("cohort.id"), nullable=False)
    student_count = Column(Integer, nullable=False)

    cohort = relationship("Cohort", back_populates="tp_groups")


class Teacher(AcademicBase):
    __tablename__ = "teacher"
    id = Column(Text, primary_key=True)                      # T0001
    name = Column(Text, nullable=False)
    max_weekly_hours = Column(Integer, nullable=False)


class Room(AcademicBase):
    __tablename__ = "room"
    id = Column(Text, primary_key=True)                      # R0001
    name = Column(Text, nullable=False)
    capacity = Column(Integer, nullable=False)

    types = relationship("RoomType", back_populates="room", cascade="all, delete-orphan")


class RoomType(AcademicBase):
    __tablename__ = "room_type"
    room_id = Column(Text, ForeignKey("room.id"), primary_key=True)
    activity_type = Column(Text, ForeignKey("activity_type.code"), primary_key=True)

    room = relationship("Room", back_populates="types")


class Module(AcademicBase):
    __tablename__ = "module"
    id = Column(Text, primary_key=True)                      # MAJ001_Y1_M01
    name = Column(Text, nullable=False)
    cohort_id = Column(Text, ForeignKey("cohort.id"), nullable=False)
    weekly_hours = Column(Integer, nullable=False)           # 2 / 4 / 6
    two_hour_type = Column(Text, ForeignKey("activity_type.code"), nullable=True)

    cohort = relationship("Cohort", back_populates="modules")
    teachers = relationship("ModuleTeacher", back_populates="module", cascade="all, delete-orphan")


class ModuleTeacher(AcademicBase):
    __tablename__ = "module_teacher"
    module_id = Column(Text, ForeignKey("module.id"), primary_key=True)
    activity_type = Column(Text, ForeignKey("activity_type.code"), primary_key=True)
    teacher_id = Column(Text, ForeignKey("teacher.id"), primary_key=True)

    module = relationship("Module", back_populates="teachers")
    teacher = relationship("Teacher")


class Activity(AcademicBase):
    """Derived sessions, written by timetablegen (read-only for the backend)."""
    __tablename__ = "activity"
    id = Column(Text, primary_key=True)
    module_id = Column(Text, ForeignKey("module.id"), nullable=False)
    activity_type = Column(Text, nullable=False)
    duration_hours = Column(Integer, nullable=False)
    student_count = Column(Integer, nullable=False)
    tp_group_id = Column(Text, ForeignKey("tp_group.id"), nullable=True)


class TimetableRun(AcademicBase):
    """One row per generation call, written by timetablegen."""
    __tablename__ = "timetable_run"
    id = Column(Integer, primary_key=True)
    created_at = Column(DateTime(timezone=True), nullable=False)
    method = Column(Text, nullable=False)
    mode = Column(Text, nullable=False)
    is_valid = Column(Boolean, nullable=False)
    hard_violations = Column(Integer, nullable=False)
    soft_score = Column(Float, nullable=True)
    is_published = Column(Boolean, nullable=False)


class Placement(AcademicBase):
    __tablename__ = "placement"
    run_id = Column(Integer, ForeignKey("timetable_run.id", ondelete="CASCADE"), primary_key=True)
    activity_id = Column(Text, ForeignKey("activity.id"), primary_key=True)
    day = Column(Text, nullable=False)
    start_slot = Column(Text, nullable=False)
    teacher_id = Column(Text, ForeignKey("teacher.id"), nullable=False)
    room_id = Column(Text, ForeignKey("room.id"), nullable=False)