"""CRUD for the university data, stored in each user's timetablegen database.

Table/column names follow the schema bundled with the timetablegen wheel
(Model/README.md, section 4). IDs are generated server-side using the same
conventions as the training data (MAJ001, MAJ001_Y1, MAJ001_Y1_G1, T0001, ...).
"""
from __future__ import annotations

import re

from fastapi import HTTPException
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.models.academic import (AcademicBase, Activity, Cohort, Major, Module, ModuleTeacher,
                                 Placement, Room, RoomType, Teacher, TPGroup)
from app.schemas.cohort import CohortCreate, CohortRead, CohortUpdate
from app.schemas.major import MajorCreate, MajorRead, MajorUpdate
from app.schemas.module import (ModuleCreate, ModuleRead, ModuleUpdate,
                                required_activity_types)
from app.schemas.room import RoomCreate, RoomRead, RoomUpdate
from app.schemas.teacher import TeacherCreate, TeacherRead, TeacherUpdate


# ------------------------------------------------------------------ helpers

def _next_id(db: Session, model, prefix: str, width: int) -> str:
    """Next free id like MAJ001 / T0001 / R0001 / <cohort>_M01."""
    pat = re.compile(re.escape(prefix) + r"(\d+)$")
    used = [int(m.group(1)) for (i,) in db.query(model.id).all() if (m := pat.match(i))]
    return f"{prefix}{(max(used) + 1 if used else 1):0{width}d}"


def _commit(db: Session):
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=409, detail="Conflicting or referenced data; operation refused")


def _purge_unreferenced_activities(db: Session, module_ids: list[str]) -> None:
    """Drop derived activities that no saved timetable uses, so the next generation
    rebuilds them from the current curriculum. Referenced rows are kept (history)."""
    if not module_ids:
        return
    referenced = select(Placement.activity_id)
    db.query(Activity).filter(Activity.module_id.in_(module_ids),
                              Activity.id.not_in(referenced)).delete(synchronize_session=False)


def _activities_in_use(db: Session, module_ids: list[str]) -> int:
    if not module_ids:
        return 0
    return (db.query(Placement)
            .join(Activity, Activity.id == Placement.activity_id)
            .filter(Activity.module_id.in_(module_ids)).count())


def _cohort_label(cohort: Cohort) -> str:
    return f"{cohort.major.name}   Year {cohort.academic_year}"


def _split_groups(n: int, k: int) -> list[int]:
    base, extra = divmod(n, k)
    return [base + (1 if i < extra else 0) for i in range(k)]


def _replace_tp_groups(db: Session, cohort: Cohort, sizes: list[int]) -> None:
    """Replace the TP groups of a cohort (ids are regenerated G1..Gn)."""
    old_ids = [g.id for g in cohort.tp_groups]
    if old_ids:
        used = (db.query(Placement).join(Activity, Activity.id == Placement.activity_id)
                .filter(Activity.tp_group_id.in_(old_ids)).count())
        if used:
            raise HTTPException(
                status_code=409,
                detail="TP groups are used by a saved timetable; delete that run first")
        _purge_unreferenced_activities(db, [m.id for m in cohort.modules])
        db.query(TPGroup).filter(TPGroup.cohort_id == cohort.id).delete(synchronize_session="fetch")
    for i, size in enumerate(sizes, start=1):
        db.add(TPGroup(id=f"{cohort.id}_G{i}", cohort_id=cohort.id, student_count=size))


def _validate_teacher_ids(db: Session, teachers: dict[str, list[str]]) -> None:
    ids = {t for ids in teachers.values() for t in ids}
    if not ids:
        return
    found = {t.id for t in db.query(Teacher).filter(Teacher.id.in_(ids)).all()}
    missing = ids - found
    if missing:
        raise HTTPException(status_code=422, detail=f"Unknown teacher ids: {sorted(missing)}")


def _module_read(db: Session, m: Module) -> ModuleRead:
    teachers: dict[str, list] = {}
    for mt in sorted(m.teachers, key=lambda x: (x.activity_type, x.teacher_id)):
        teachers.setdefault(mt.activity_type, []).append(
            {"id": mt.teacher.id, "name": mt.teacher.name})
    return ModuleRead(id=m.id, name=m.name, cohort_id=m.cohort_id,
                      cohort_label=_cohort_label(m.cohort), weekly_hours=m.weekly_hours,
                      two_hour_type=m.two_hour_type, teachers=teachers)


def _cohort_read(c: Cohort) -> CohortRead:
    return CohortRead(id=c.id, major_id=c.major_id, major_name=c.major.name,
                      academic_year=c.academic_year, student_count=c.student_count,
                      tp_groups=[{"id": g.id, "student_count": g.student_count}
                                 for g in sorted(c.tp_groups, key=lambda g: g.id)])


def _room_read(r: Room) -> RoomRead:
    return RoomRead(id=r.id, name=r.name, capacity=r.capacity,
                    activity_types=sorted(t.activity_type for t in r.types))


# ------------------------------------------------------------------ majors

class MajorService:
    def get_all(self, db: Session) -> list[MajorRead]:
        majors = db.query(Major).order_by(Major.id).all()
        return [MajorRead(id=m.id, name=m.name,
                          cohorts=[{"id": c.id, "academic_year": c.academic_year,
                                    "student_count": c.student_count}
                                   for c in sorted(m.cohorts, key=lambda c: c.academic_year)])
                for m in majors]

    def get(self, db: Session, major_id: str) -> Major:
        m = db.get(Major, major_id)
        if not m:
            raise HTTPException(status_code=404, detail="Major not found")
        return m

    def read(self, db: Session, major_id: str) -> MajorRead:
        m = self.get(db, major_id)
        return MajorRead(id=m.id, name=m.name,
                         cohorts=[{"id": c.id, "academic_year": c.academic_year,
                                   "student_count": c.student_count}
                                  for c in sorted(m.cohorts, key=lambda c: c.academic_year)])

    def create(self, db: Session, obj: MajorCreate) -> MajorRead:
        major = Major(id=_next_id(db, Major, "MAJ", 3), name=obj.name.strip())
        db.add(major)
        _commit(db)
        return MajorRead(id=major.id, name=major.name, cohorts=[])

    def update(self, db: Session, major_id: str, obj: MajorUpdate) -> MajorRead:
        major = self.get(db, major_id)
        if obj.name is not None:
            major.name = obj.name.strip()
        _commit(db)
        return self.read(db, major_id)

    def delete(self, db: Session, major_id: str) -> None:
        major = self.get(db, major_id)
        for cohort in list(major.cohorts):
            cohort_service.delete(db, cohort.id)
        db.delete(major)
        _commit(db)


# ------------------------------------------------------------------ cohorts

class CohortService:
    def get_all(self, db: Session) -> list[CohortRead]:
        return [_cohort_read(c) for c in db.query(Cohort).order_by(Cohort.id).all()]

    def get(self, db: Session, cohort_id: str) -> Cohort:
        c = db.get(Cohort, cohort_id)
        if not c:
            raise HTTPException(status_code=404, detail="Cohort not found")
        return c

    def read(self, db: Session, cohort_id: str) -> CohortRead:
        return _cohort_read(self.get(db, cohort_id))

    def create(self, db: Session, obj: CohortCreate) -> CohortRead:
        major_service.get(db, obj.major_id)
        cohort_id = f"{obj.major_id}_Y{obj.academic_year}"
        if db.get(Cohort, cohort_id):
            raise HTTPException(status_code=409,
                                detail=f"Year {obj.academic_year} already exists for this major")
        cohort = Cohort(id=cohort_id, major_id=obj.major_id,
                        academic_year=obj.academic_year, student_count=obj.student_count)
        db.add(cohort)
        db.flush()
        for i, size in enumerate(_split_groups(obj.student_count, obj.tp_group_count), start=1):
            db.add(TPGroup(id=f"{cohort_id}_G{i}", cohort_id=cohort_id, student_count=size))
        _commit(db)
        db.refresh(cohort)
        return _cohort_read(cohort)

    def update(self, db: Session, cohort_id: str, obj: CohortUpdate) -> CohortRead:
        cohort = self.get(db, cohort_id)
        new_count = obj.student_count if obj.student_count is not None else cohort.student_count

        if obj.tp_group_sizes is not None:
            sizes = obj.tp_group_sizes
            if sum(sizes) != new_count:
                raise HTTPException(status_code=422,
                                    detail="TP group sizes must add up to student_count")
        elif obj.tp_group_count is not None or obj.student_count is not None:
            k = obj.tp_group_count if obj.tp_group_count is not None else len(cohort.tp_groups)
            if k > new_count:
                raise HTTPException(status_code=422,
                                    detail="tp_group_count cannot exceed student_count")
            sizes = _split_groups(new_count, k)
        else:
            sizes = None

        cohort.student_count = new_count
        if sizes is not None:
            _replace_tp_groups(db, cohort, sizes)
        _purge_unreferenced_activities(db, [m.id for m in cohort.modules])
        _commit(db)
        db.refresh(cohort)
        return _cohort_read(cohort)

    def delete(self, db: Session, cohort_id: str) -> None:
        cohort = self.get(db, cohort_id)
        module_ids = [m.id for m in cohort.modules]
        if _activities_in_use(db, module_ids):
            raise HTTPException(
                status_code=409,
                detail="This cohort appears in a saved timetable; delete that run first")
        _purge_unreferenced_activities(db, module_ids)
        db.query(ModuleTeacher).filter(ModuleTeacher.module_id.in_(module_ids)).delete(
            synchronize_session="fetch")
        db.query(Module).filter(Module.cohort_id == cohort_id).delete(synchronize_session="fetch")
        db.query(TPGroup).filter(TPGroup.cohort_id == cohort_id).delete(synchronize_session="fetch")
        db.delete(cohort)
        _commit(db)


# ------------------------------------------------------------------ teachers

class TeacherService:
    def get_all(self, db: Session) -> list[TeacherRead]:
        return [TeacherRead(id=t.id, name=t.name, max_weekly_hours=t.max_weekly_hours)
                for t in db.query(Teacher).order_by(Teacher.id).all()]

    def get(self, db: Session, teacher_id: str) -> Teacher:
        t = db.get(Teacher, teacher_id)
        if not t:
            raise HTTPException(status_code=404, detail="Teacher not found")
        return t

    def read(self, db: Session, teacher_id: str) -> TeacherRead:
        t = self.get(db, teacher_id)
        return TeacherRead(id=t.id, name=t.name, max_weekly_hours=t.max_weekly_hours)

    def create(self, db: Session, obj: TeacherCreate) -> TeacherRead:
        t = Teacher(id=_next_id(db, Teacher, "T", 4), name=obj.name.strip(),
                    max_weekly_hours=obj.max_weekly_hours)
        db.add(t)
        _commit(db)
        return TeacherRead(id=t.id, name=t.name, max_weekly_hours=t.max_weekly_hours)

    def update(self, db: Session, teacher_id: str, obj: TeacherUpdate) -> TeacherRead:
        t = self.get(db, teacher_id)
        if obj.name is not None:
            t.name = obj.name.strip()
        if obj.max_weekly_hours is not None:
            t.max_weekly_hours = obj.max_weekly_hours
        _commit(db)
        db.refresh(t)
        return TeacherRead(id=t.id, name=t.name, max_weekly_hours=t.max_weekly_hours)

    def delete(self, db: Session, teacher_id: str) -> None:
        t = self.get(db, teacher_id)
        if db.query(Placement).filter(Placement.teacher_id == teacher_id).count():
            raise HTTPException(
                status_code=409,
                detail="This teacher appears in a saved timetable; delete that run first")
        db.query(ModuleTeacher).filter(ModuleTeacher.teacher_id == teacher_id).delete(
            synchronize_session=False)
        db.delete(t)
        _commit(db)


# ------------------------------------------------------------------ rooms

class RoomService:
    def get_all(self, db: Session) -> list[RoomRead]:
        return [_room_read(r) for r in db.query(Room).order_by(Room.id).all()]

    def get(self, db: Session, room_id: str) -> Room:
        r = db.get(Room, room_id)
        if not r:
            raise HTTPException(status_code=404, detail="Room not found")
        return r

    def read(self, db: Session, room_id: str) -> RoomRead:
        return _room_read(self.get(db, room_id))

    def create(self, db: Session, obj: RoomCreate) -> RoomRead:
        r = Room(id=_next_id(db, Room, "R", 4), name=obj.name.strip(), capacity=obj.capacity)
        db.add(r)
        db.flush()
        for atype in obj.activity_types:
            db.add(RoomType(room_id=r.id, activity_type=atype))
        _commit(db)
        db.refresh(r)
        return _room_read(r)

    def update(self, db: Session, room_id: str, obj: RoomUpdate) -> RoomRead:
        r = self.get(db, room_id)
        if obj.name is not None:
            r.name = obj.name.strip()
        if obj.capacity is not None:
            r.capacity = obj.capacity
        if obj.activity_types is not None:
            if db.query(Placement).filter(Placement.room_id == room_id).count():
                raise HTTPException(
                    status_code=409,
                    detail="This room appears in a saved timetable; delete that run first "
                           "before changing its types")
            db.query(RoomType).filter(RoomType.room_id == room_id).delete(synchronize_session="fetch")
            for atype in obj.activity_types:
                db.add(RoomType(room_id=room_id, activity_type=atype))
        _commit(db)
        db.refresh(r)
        return _room_read(r)

    def delete(self, db: Session, room_id: str) -> None:
        r = self.get(db, room_id)
        if db.query(Placement).filter(Placement.room_id == room_id).count():
            raise HTTPException(
                status_code=409,
                detail="This room appears in a saved timetable; delete that run first")
        db.delete(r)  # room_type rows cascade via the ORM
        _commit(db)


# ------------------------------------------------------------------ modules

class ModuleService:
    def get_all(self, db: Session) -> list[ModuleRead]:
        return [_module_read(db, m) for m in db.query(Module).order_by(Module.id).all()]

    def get(self, db: Session, module_id: str) -> Module:
        m = db.get(Module, module_id)
        if not m:
            raise HTTPException(status_code=404, detail="Module not found")
        return m

    def read(self, db: Session, module_id: str) -> ModuleRead:
        return _module_read(db, self.get(db, module_id))

    def create(self, db: Session, obj: ModuleCreate) -> ModuleRead:
        cohort_service.get(db, obj.cohort_id)
        _validate_teacher_ids(db, obj.teachers)
        m = Module(id=_next_id(db, Module, f"{obj.cohort_id}_M", 2), name=obj.name.strip(),
                   cohort_id=obj.cohort_id, weekly_hours=obj.weekly_hours,
                   two_hour_type=obj.two_hour_type)
        db.add(m)
        db.flush()
        for atype, ids in obj.teachers.items():
            for tid in ids:
                db.add(ModuleTeacher(module_id=m.id, activity_type=atype, teacher_id=tid))
        _commit(db)
        db.refresh(m)
        return _module_read(db, m)

    def update(self, db: Session, module_id: str, obj: ModuleUpdate) -> ModuleRead:
        m = self.get(db, module_id)
        hours = obj.weekly_hours if obj.weekly_hours is not None else m.weekly_hours
        if obj.weekly_hours is not None and obj.weekly_hours not in (2, 4, 6):
            raise HTTPException(status_code=422, detail="weekly_hours must be 2, 4 or 6")

        two = obj.two_hour_type if obj.two_hour_type is not None else m.two_hour_type
        if hours == 2:
            if two not in ("COURSE", "TD", "TP"):
                raise HTTPException(status_code=422,
                                    detail="two_hour_type (COURSE/TD/TP) is required for 2h modules")
        else:
            two = None

        teachers = obj.teachers
        if teachers is None:
            current: dict[str, list[str]] = {}
            for mt in m.teachers:
                current.setdefault(mt.activity_type, []).append(mt.teacher_id)
            teachers = current
        required = required_activity_types(hours, two)
        if set(teachers) != set(required) or any(not ids for ids in teachers.values()):
            raise HTTPException(status_code=422,
                                detail=f"teachers must cover exactly {required} (non-empty lists)")
        _validate_teacher_ids(db, teachers)

        m.name = obj.name.strip() if obj.name is not None else m.name
        m.weekly_hours = hours
        m.two_hour_type = two
        db.query(ModuleTeacher).filter(ModuleTeacher.module_id == module_id).delete(
            synchronize_session="fetch")
        for atype, ids in teachers.items():
            for tid in ids:
                db.add(ModuleTeacher(module_id=module_id, activity_type=atype, teacher_id=tid))
        _purge_unreferenced_activities(db, [module_id])
        _commit(db)
        db.refresh(m)
        return _module_read(db, m)

    def delete(self, db: Session, module_id: str) -> None:
        m = self.get(db, module_id)
        if _activities_in_use(db, [module_id]):
            raise HTTPException(
                status_code=409,
                detail="This module appears in a saved timetable; delete that run first")
        _purge_unreferenced_activities(db, [module_id])
        db.delete(m)  # module_teacher rows cascade via the ORM
        _commit(db)


major_service = MajorService()
cohort_service = CohortService()
teacher_service = TeacherService()
room_service = RoomService()
module_service = ModuleService()