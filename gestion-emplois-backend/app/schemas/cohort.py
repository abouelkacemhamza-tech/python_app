from pydantic import BaseModel, Field, model_validator


class TPGroupRead(BaseModel):
    id: str
    student_count: int

    class Config:
        from_attributes = True


class CohortCreate(BaseModel):
    major_id: str
    academic_year: int = Field(ge=1, le=10)
    student_count: int = Field(gt=0, le=10000)
    tp_group_count: int = Field(default=4, ge=1, le=50)

    @model_validator(mode="after")
    def check_groups(self):
        if self.tp_group_count > self.student_count:
            raise ValueError("tp_group_count cannot exceed student_count")
        return self


class CohortUpdate(BaseModel):
    student_count: int | None = Field(default=None, gt=0, le=10000)
    tp_group_count: int | None = Field(default=None, ge=1, le=50)
    # explicit sizes, replaces tp_group_count when given
    tp_group_sizes: list[int] | None = None

    @model_validator(mode="after")
    def check_sizes(self):
        if self.tp_group_sizes is not None:
            if not self.tp_group_sizes or any(s <= 0 for s in self.tp_group_sizes):
                raise ValueError("tp_group_sizes must be positive")
        return self


class CohortRead(BaseModel):
    id: str
    major_id: str
    major_name: str
    academic_year: int
    student_count: int
    tp_groups: list[TPGroupRead] = []