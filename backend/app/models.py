from sqlalchemy import (
    Column,
    BigInteger,
    String,
    Boolean,
    Date,
    Time,
    Integer,
    Text,
    Numeric,
    TIMESTAMP,
    ForeignKey,
    Enum,
    DateTime,
    UniqueConstraint
)
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from app.database import Base


class User(Base):
    __tablename__ = "users"

    user_id = Column(BigInteger, primary_key=True, autoincrement=True)
    username = Column(String(50), nullable=False, unique=True)
    password_hash = Column(String(255), nullable=False)
    display_name = Column(String(100))
    is_active = Column(Boolean, nullable=False, default=True)
    created_at = Column(TIMESTAMP, server_default=func.now())
    updated_at = Column(
        TIMESTAMP, server_default=func.now(), onupdate=func.now())

    daily_entries = relationship("DailyEntry", back_populates="user")


class Location(Base):
    __tablename__ = "locations"

    location_id = Column(BigInteger, primary_key=True, autoincrement=True)
    location_name = Column(String(100), nullable=False, unique=True)
    description = Column(String(255))
    is_active = Column(Boolean, nullable=False, default=True)
    created_at = Column(TIMESTAMP, server_default=func.now())
    updated_at = Column(
        TIMESTAMP, server_default=func.now(), onupdate=func.now())


class DailyEntry(Base):
    __tablename__ = "daily_entries"
    __table_args__ = (
        UniqueConstraint("user_id", "entry_date", name="uq_user_entry_date"),
    )

    entry_id = Column(BigInteger, primary_key=True, autoincrement=True)
    user_id = Column(BigInteger, ForeignKey("users.user_id"), nullable=False)
    entry_date = Column(Date, nullable=False)
    wake_up_time = Column(Time)
    brush_time = Column(Time)
    breakfast_time = Column(Time)
    lunch_time = Column(Time)
    dinner_time = Column(Time)
    gym_done = Column(Boolean, nullable=False, default=False)
    body_weight_kg = Column(Numeric(5, 2), nullable=True)
    self_productivity_score = Column(Integer, nullable=True)
    office_productivity_score = Column(Integer, nullable=True)
    day_quality_score = Column(Integer, nullable=True)
    primary_location_id = Column(
        BigInteger, ForeignKey("locations.location_id"))
    prayer_rounds = Column(Integer, nullable=False, default=0)
    masturbation_count = Column(Integer, nullable=False, default=0)
    screen_time_minutes = Column(Integer)
    short_video_minutes = Column(Integer)
    hours_slept_during_day = Column(Numeric(4, 2), nullable=True)
    short_video_count_estimate = Column(Integer)  # --> Deprecated Column
    diet_notes = Column(Text)
    office_work_notes = Column(Text)
    general_notes = Column(Text)
    personal_goals_notes = Column(Text)
    browser_daily_analytics_id = Column(BigInteger)
    total_expense_amount = Column(Numeric(10, 2), nullable=False, default=0.00)
    created_at = Column(TIMESTAMP, server_default=func.now())
    updated_at = Column(
        TIMESTAMP, server_default=func.now(), onupdate=func.now())

    user = relationship("User", back_populates="daily_entries")
    location = relationship("Location")
    expenses = relationship("DailyExpense", back_populates="daily_entry")
    lecture_logs = relationship(
        "DailyLectureLog", back_populates="daily_entry")
    coding_problems = relationship(
        "CodingProblem", back_populates="daily_entry")


class ExpenseCategory(Base):
    __tablename__ = "expense_categories"

    expense_category_id = Column(
        BigInteger, primary_key=True, autoincrement=True)
    category_name = Column(String(100), nullable=False, unique=True)
    description = Column(String(255))
    is_active = Column(Boolean, nullable=False, default=True)
    created_at = Column(TIMESTAMP, server_default=func.now())
    updated_at = Column(
        TIMESTAMP, server_default=func.now(), onupdate=func.now())


class DailyExpense(Base):
    __tablename__ = "daily_expenses"

    expense_id = Column(BigInteger, primary_key=True, autoincrement=True)
    entry_id = Column(BigInteger, ForeignKey(
        "daily_entries.entry_id"), nullable=False)
    expense_category_id = Column(BigInteger, ForeignKey(
        "expense_categories.expense_category_id"))
    amount = Column(Numeric(10, 2), nullable=False)
    description = Column(String(255))
    spent_at = Column(Time)
    created_at = Column(TIMESTAMP, server_default=func.now())
    updated_at = Column(
        TIMESTAMP, server_default=func.now(), onupdate=func.now())

    daily_entry = relationship("DailyEntry", back_populates="expenses")
    category = relationship("ExpenseCategory")


class StudySubject(Base):
    __tablename__ = "study_subjects"

    subject_id = Column(BigInteger, primary_key=True, autoincrement=True)
    subject_name = Column(String(100), nullable=False, unique=True)
    description = Column(String(255))
    is_active = Column(Boolean, nullable=False, default=True)
    created_at = Column(TIMESTAMP, server_default=func.now())
    updated_at = Column(
        TIMESTAMP, server_default=func.now(), onupdate=func.now())


class StudyLecture(Base):
    __tablename__ = "study_lectures"

    lecture_id = Column(BigInteger, primary_key=True, autoincrement=True)
    user_id = Column(BigInteger, ForeignKey("users.user_id"), nullable=False)
    subject_id = Column(BigInteger, ForeignKey("study_subjects.subject_id"))
    lecture_title = Column(String(255), nullable=False)
    source_platform = Column(String(100))
    lecture_url = Column(String(500))
    total_duration_minutes = Column(Integer)
    description = Column(Text)
    is_active = Column(Boolean, nullable=False, default=True)
    created_at = Column(TIMESTAMP, server_default=func.now())
    updated_at = Column(
        TIMESTAMP, server_default=func.now(), onupdate=func.now())

    subject = relationship("StudySubject")
    user = relationship("User")


class DailyLectureLog(Base):
    __tablename__ = "daily_lecture_logs"

    lecture_log_id = Column(BigInteger, primary_key=True, autoincrement=True)
    entry_id = Column(BigInteger, ForeignKey(
        "daily_entries.entry_id"), nullable=False)
    lecture_id = Column(BigInteger, ForeignKey(
        "study_lectures.lecture_id"), nullable=False)
    watched_minutes = Column(Integer)
    progress_percent = Column(Numeric(5, 2))
    completed_today = Column(Boolean, nullable=False, default=False)
    notes = Column(Text)
    created_at = Column(TIMESTAMP, server_default=func.now())
    updated_at = Column(
        TIMESTAMP, server_default=func.now(), onupdate=func.now())

    daily_entry = relationship("DailyEntry", back_populates="lecture_logs")
    lecture = relationship("StudyLecture")


class CodingPlatform(Base):
    __tablename__ = "coding_platforms"

    platform_id = Column(BigInteger, primary_key=True, autoincrement=True)
    platform_name = Column(String(100), nullable=False, unique=True)
    website_url = Column(String(255))
    is_active = Column(Boolean, nullable=False, default=True)
    created_at = Column(TIMESTAMP, server_default=func.now())
    updated_at = Column(
        TIMESTAMP, server_default=func.now(), onupdate=func.now())


class CodingProblem(Base):
    __tablename__ = "coding_problems"

    coding_problem_id = Column(
        BigInteger, primary_key=True, autoincrement=True)
    entry_id = Column(BigInteger, ForeignKey(
        "daily_entries.entry_id"), nullable=False)
    platform_id = Column(BigInteger, ForeignKey(
        "coding_platforms.platform_id"))
    problem_name = Column(String(255), nullable=False)
    problem_url = Column(String(500))
    difficulty = Column(Enum("EASY", "MEDIUM", "HARD",
                        "UNKNOWN"), nullable=False, default="UNKNOWN")
    topic = Column(String(100))
    solved = Column(Boolean, nullable=False, default=True)
    notes = Column(Text)
    created_at = Column(TIMESTAMP, server_default=func.now())
    updated_at = Column(
        TIMESTAMP, server_default=func.now(), onupdate=func.now())

    daily_entry = relationship("DailyEntry", back_populates="coding_problems")
    platform = relationship("CodingPlatform")


class DeadlineTarget(Base):
    __tablename__ = "deadline_targets"

    target_id = Column(BigInteger, primary_key=True, autoincrement=True)
    user_id = Column(BigInteger, ForeignKey("users.user_id"), nullable=False)

    title = Column(String(150), nullable=False)
    description = Column(Text, nullable=True)

    target_datetime = Column(DateTime, nullable=False)

    deadline_type = Column(String(30), nullable=False, default="OTHER")

    status = Column(String(20), nullable=False, default="ACTIVE")

    created_at = Column(DateTime, nullable=False, server_default=func.now())
    updated_at = Column(DateTime, nullable=True, onupdate=func.now())

    user = relationship("User")
