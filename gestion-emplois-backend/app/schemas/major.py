from pydantic import BaseModel, Field


class MajorCreate(BaseModel):
    name: str = Field(min_length=1, max_length=100)


class MajorUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=100)


class MajorRead(BaseModel):
    id: str
    name: str
    cohorts: list["CohortSimple"] = []

    class Config:
        from_attributes = True


class CohortSimple(BaseModel):
    id: str
    academic_year: int
    student_count: int

    class Config:
        from_attributes = True


MajorRead.model_rebuild()