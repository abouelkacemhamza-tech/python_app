from pydantic import BaseModel, Field, model_validator

from app.models.academic import TWO_HOUR_TYPES, WEEKLY_HOURS_CHOICES
from .teacher import TeacherSimple


def required_activity_types(weekly_hours: int, two_hour_type: str | None) -> list[str]:
    """The activity types a module needs teachers for (see Model/README.md section 4)."""
    if weekly_hours == 2:
        return [two_hour_type]
    if weekly_hours == 4:
        return ["COURSE_TD"]
    return ["COURSE_TD", "TP"]


class ModuleCreate(BaseModel):
    name: str = Field(min_length=1, max_length=150)
    cohort_id: str
    weekly_hours: int
    two_hour_type: str | None = None
    # activity_type -> allowed teacher ids, e.g. {"COURSE_TD": ["T0001"], "TP": ["T0002"]}
    teachers: dict[str, list[str]] = {}

    @model_validator(mode="after")
    def check_module(self):
        if self.weekly_hours not in WEEKLY_HOURS_CHOICES:
            raise ValueError("weekly_hours must be 2, 4 or 6")
        if self.weekly_hours == 2:
            if self.two_hour_type not in TWO_HOUR_TYPES:
                raise ValueError("two_hour_type (COURSE/TD/TP) is required for 2h modules")
        elif self.two_hour_type is not None:
            raise ValueError("two_hour_type must be null for 4h/6h modules")
        required = required_activity_types(self.weekly_hours, self.two_hour_type)
        if set(self.teachers) != set(required):
            raise ValueError(f"teachers must cover exactly {required}")
        for atype, ids in self.teachers.items():
            if not ids:
                raise ValueError(f"at least one teacher is required for {atype}")
            if len(set(ids)) != len(ids):
                raise ValueError(f"duplicate teachers for {atype}")
        return self


class ModuleUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=150)
    weekly_hours: int | None = None
    two_hour_type: str | None = None
    teachers: dict[str, list[str]] | None = None


class ModuleRead(BaseModel):
    id: str
    name: str
    cohort_id: str
    cohort_label: str
    weekly_hours: int
    two_hour_type: str | None
    teachers: dict[str, list[TeacherSimple]] = {}