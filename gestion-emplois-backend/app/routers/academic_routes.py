"""CRUD routers for the university data (majors, cohorts, teachers, rooms, modules).

All routes operate on the CURRENT USER's timetablegen database. The five entities
share the same CRUD shape, built here from their service.
"""
from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.api.deps import get_user_db
from app.schemas.cohort import CohortCreate, CohortRead, CohortUpdate
from app.schemas.major import MajorCreate, MajorRead, MajorUpdate
from app.schemas.module import ModuleCreate, ModuleRead, ModuleUpdate
from app.schemas.room import RoomCreate, RoomRead, RoomUpdate
from app.schemas.teacher import TeacherCreate, TeacherRead, TeacherUpdate
from app.services.academic_service import (cohort_service, major_service, module_service,
                                           room_service, teacher_service)


def _crud_router(prefix: str, tag: str, service, create_schema, update_schema, read_schema):
    router = APIRouter(prefix=prefix, tags=[tag])

    @router.post("", response_model=read_schema, status_code=status.HTTP_201_CREATED)
    def create(obj: create_schema, db: Session = Depends(get_user_db)):
        return service.create(db, obj)

    @router.get("", response_model=list[read_schema])
    def get_all(db: Session = Depends(get_user_db)):
        return service.get_all(db)

    @router.get("/{item_id}", response_model=read_schema)
    def get_one(item_id: str, db: Session = Depends(get_user_db)):
        return service.read(db, item_id)

    @router.put("/{item_id}", response_model=read_schema)
    def update(item_id: str, obj: update_schema, db: Session = Depends(get_user_db)):
        return service.update(db, item_id, obj)

    @router.delete("/{item_id}", status_code=status.HTTP_204_NO_CONTENT)
    def delete(item_id: str, db: Session = Depends(get_user_db)):
        service.delete(db, item_id)
        return None

    return router


major_router = _crud_router("/majors", "Majors", major_service,
                            MajorCreate, MajorUpdate, MajorRead)
cohort_router = _crud_router("/cohorts", "Cohorts", cohort_service,
                             CohortCreate, CohortUpdate, CohortRead)
teacher_router = _crud_router("/teachers", "Teachers", teacher_service,
                              TeacherCreate, TeacherUpdate, TeacherRead)
room_router = _crud_router("/rooms", "Rooms", room_service,
                           RoomCreate, RoomUpdate, RoomRead)
module_router = _crud_router("/modules", "Modules", module_service,
                             ModuleCreate, ModuleUpdate, ModuleRead)