from pydantic import BaseModel, Field, field_validator

from app.models.academic import ACTIVITY_TYPES


class RoomCreate(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    capacity: int = Field(gt=0, le=10000)
    activity_types: list[str] = Field(min_length=1)

    @field_validator("activity_types")
    @classmethod
    def check_types(cls, v):
        bad = [t for t in v if t not in ACTIVITY_TYPES]
        if bad:
            raise ValueError(f"unknown activity types: {bad} (use {list(ACTIVITY_TYPES)})")
        if len(set(v)) != len(v):
            raise ValueError("duplicate activity types")
        return v


class RoomUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=100)
    capacity: int | None = Field(default=None, gt=0, le=10000)
    activity_types: list[str] | None = None

    @field_validator("activity_types")
    @classmethod
    def check_types(cls, v):
        if v is None:
            return v
        if not v:
            raise ValueError("a room needs at least one activity type")
        bad = [t for t in v if t not in ACTIVITY_TYPES]
        if bad:
            raise ValueError(f"unknown activity types: {bad}")
        if len(set(v)) != len(v):
            raise ValueError("duplicate activity types")
        return v


class RoomRead(BaseModel):
    id: str
    name: str
    capacity: int
    activity_types: list[str] = []