from pydantic import BaseModel, Field


class TeacherCreate(BaseModel):
    name: str = Field(min_length=1, max_length=150)
    max_weekly_hours: int = Field(gt=0, le=40)


class TeacherUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=150)
    max_weekly_hours: int | None = Field(default=None, gt=0, le=40)


class TeacherSimple(BaseModel):
    id: str
    name: str

    class Config:
        from_attributes = True


class TeacherRead(TeacherSimple):
    max_weekly_hours: int