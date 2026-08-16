from datetime import date, time, datetime
from decimal import Decimal
from typing import Optional, List
from typing import Literal

from pydantic import BaseModel, Field


class LoginRequest(BaseModel):
    username: str
    password: str


class LoginResponse(BaseModel):
    message: str
    user_id: int
    username: str


class ExpenseCreate(BaseModel):
    expense_category_id: Optional[int] = None
    amount: Decimal = Field(ge=0)
    description: Optional[str] = None
    spent_at: Optional[time] = None


class LectureCreate(BaseModel):
    lecture_id: Optional[int] = None

    subject_id: Optional[int] = None
    lecture_title: Optional[str] = None
    source_platform: Optional[str] = None
    lecture_url: Optional[str] = None
    total_duration_minutes: Optional[int] = Field(default=None, ge=0)

    watched_minutes: Optional[int] = Field(default=None, ge=0)
    progress_percent: Optional[Decimal] = Field(default=None, ge=0, le=100)
    completed_today: bool = False
    notes: Optional[str] = None


class CodingProblemCreate(BaseModel):
    platform_id: Optional[int] = None
    problem_name: str
    problem_url: Optional[str] = None
    difficulty: Literal["EASY", "MEDIUM", "HARD", "UNKNOWN"] = "UNKNOWN"
    topic: Optional[str] = None
    solved: bool = True
    notes: Optional[str] = None


class DailyEntryCreate(BaseModel):
    entry_date: date
    wake_up_time: Optional[time] = None
    brush_time: Optional[time] = None
    breakfast_time: Optional[time] = None
    lunch_time: Optional[time] = None
    dinner_time: Optional[time] = None
    gym_done: bool = False
    body_weight_kg: Optional[Decimal] = Field(default=None, ge=20, le=250)
    self_productivity_score: Optional[int] = Field(default=None, ge=1, le=5)
    office_productivity_score: Optional[int] = Field(default=None, ge=1, le=5)
    day_quality_score: Optional[int] = Field(default=None, ge=1, le=5)
    primary_location_id: Optional[int] = None
    prayer_rounds: int = Field(default=0, ge=0)
    masturbation_count: int = Field(default=0, ge=0)
    screen_time_minutes: Optional[int] = Field(default=None, ge=0)
    short_video_minutes: Optional[int] = Field(default=None, ge=0)
    hours_slept_during_day: Optional[Decimal] = Field(default=None, ge=0, le=24)
    short_video_count_estimate: Optional[int] = Field(default=None, ge=0) # <-- deprecated column/field
    diet_notes: Optional[str] = None
    office_work_notes: Optional[str] = None
    general_notes: Optional[str] = None
    personal_goals_notes: Optional[str] = None
    browser_daily_analytics_id: Optional[int] = None

    expenses: List[ExpenseCreate] = Field(default_factory=list)
    lectures: List[LectureCreate] = Field(default_factory=list)
    coding_problems: List[CodingProblemCreate] = Field(default_factory=list)


class DailyEntryListItem(BaseModel):
    entry_id: int
    entry_date: date
    wake_up_time: Optional[time]
    brush_time: Optional[time] = None
    breakfast_time: Optional[time] = None
    lunch_time: Optional[time] = None
    dinner_time: Optional[time] = None
    gym_done: bool
    primary_location: Optional[str]
    prayer_rounds: int
    masturbation_count: int
    screen_time_minutes: Optional[int]
    short_video_minutes: Optional[int]
    hours_slept_during_day: Optional[Decimal] = None
    # short_video_count_estimate: Optional[int] = None
    self_productivity_score: Optional[int] = None
    office_productivity_score: Optional[int] = None
    day_quality_score: Optional[int] = None

    total_expense_amount: Decimal
    lecture_log_count: int
    total_lecture_minutes: int
    coding_problem_count: int
    diet_notes: Optional[str]
    office_work_notes: Optional[str]
    general_notes: Optional[str]
    personal_goals_notes: Optional[str] = None
    browser_daily_analytics_id: Optional[int] = None

    class Config:
        from_attributes = True


class LookupItem(BaseModel):
    id: int
    name: str


class RegisterRequest(BaseModel):
    username: str
    password: str
    display_name: Optional[str] = None


class TokenResponse(BaseModel):
    access_token: str
    token_type: str
    user_id: int
    username: str


class DeadlineTargetCreate(BaseModel):
    title: str = Field(min_length=1, max_length=150)
    description: Optional[str] = None
    target_datetime: datetime
    deadline_type: Literal["OFFICE", "PERSONAL_STUDY", "HAPPY_EVENT", "OTHER"] = "OTHER"


class DeadlineTargetUpdate(BaseModel):
    title: Optional[str] = Field(default=None, max_length=150)
    description: Optional[str] = None
    target_datetime: Optional[datetime] = None
    status: Optional[Literal["ACTIVE", "COMPLETED", "CANCELLED"]] = None
