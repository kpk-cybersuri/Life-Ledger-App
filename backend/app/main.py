from datetime import date
from decimal import Decimal

from fastapi import FastAPI, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import (
    User,
    Location,
    ExpenseCategory,
    StudySubject,
    StudyLecture,
    DailyLectureLog,
    CodingPlatform,
    DailyEntry,
    DailyExpense,
    CodingProblem
)
from app.schemas import (
    LoginRequest,
    LoginResponse,
    DailyEntryCreate,
    DailyEntryListItem,
    LookupItem
)

app = FastAPI(title="LifeLedger API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:8080", "http://localhost:8081"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Temporary simple user logic.
# Later replace with password_hash verification + JWT.
CURRENT_USER_ID = 1


@app.get("/")
def root():
    return {"message": "LifeLedger API running"}


@app.get("/health/db")
def db_health(db: Session = Depends(get_db)):
    result = db.execute(func.now().select()).scalar()
    return {
        "status": "ok",
        "database_time": str(result)
    }


@app.post("/auth/login", response_model=LoginResponse)
def login(payload: LoginRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.username == payload.username).first()

    if not user:
        raise HTTPException(status_code=401, detail="Invalid username or password")

    # Temporary MVP password check.
    # For now, password_hash column may contain plain text like 'admin123'.
    if user.password_hash != payload.password:
        raise HTTPException(status_code=401, detail="Invalid username or password")

    return LoginResponse(
        message="Login successful",
        user_id=user.user_id,
        username=user.username
    )


@app.get("/lookups/locations", response_model=list[LookupItem])
def get_locations(db: Session = Depends(get_db)):
    rows = db.query(Location).filter(Location.is_active == True).all()

    return [
        LookupItem(id=row.location_id, name=row.location_name)
        for row in rows
    ]


@app.get("/lookups/expense-categories", response_model=list[LookupItem])
def get_expense_categories(db: Session = Depends(get_db)):
    rows = db.query(ExpenseCategory).filter(ExpenseCategory.is_active == True).all()

    return [
        LookupItem(id=row.expense_category_id, name=row.category_name)
        for row in rows
    ]


@app.get("/lookups/study-subjects", response_model=list[LookupItem])
def get_study_subjects(db: Session = Depends(get_db)):
    rows = db.query(StudySubject).filter(StudySubject.is_active == True).all()

    return [
        LookupItem(id=row.subject_id, name=row.subject_name)
        for row in rows
    ]


@app.get("/lookups/coding-platforms", response_model=list[LookupItem])
def get_coding_platforms(db: Session = Depends(get_db)):
    rows = db.query(CodingPlatform).filter(CodingPlatform.is_active == True).all()

    return [
        LookupItem(id=row.platform_id, name=row.platform_name)
        for row in rows
    ]


@app.get("/daily-entries/today")
def get_today_entry(db: Session = Depends(get_db)):
    today = date.today()

    entry = (
        db.query(DailyEntry)
        .filter(
            DailyEntry.user_id == CURRENT_USER_ID,
            DailyEntry.entry_date == today
        )
        .first()
    )

    if not entry:
        return {
            "exists": False,
            "entry": None
        }

    return {
        "exists": True,
        "entry_id": entry.entry_id,
        "entry_date": entry.entry_date
    }


@app.post("/daily-entries")
def create_daily_entry(payload: DailyEntryCreate, db: Session = Depends(get_db)):
    existing_entry = (
        db.query(DailyEntry)
        .filter(
            DailyEntry.user_id == CURRENT_USER_ID,
            DailyEntry.entry_date == payload.entry_date
        )
        .first()
    )

    if existing_entry:
        raise HTTPException(
            status_code=400,
            detail="Daily entry already exists for this date"
        )

    total_expense_amount = sum(
        expense.amount for expense in payload.expenses
    ) if payload.expenses else Decimal("0.00")

    daily_entry = DailyEntry(
        user_id=CURRENT_USER_ID,
        entry_date=payload.entry_date,
        wake_up_time=payload.wake_up_time,
        gym_done=payload.gym_done,
        primary_location_id=payload.primary_location_id,
        prayer_rounds=payload.prayer_rounds,
        masturbation_count=payload.masturbation_count,
        screen_time_minutes=payload.screen_time_minutes,
        short_video_minutes=payload.short_video_minutes,
        short_video_count_estimate=payload.short_video_count_estimate,
        diet_notes=payload.diet_notes,
        office_work_notes=payload.office_work_notes,
        general_notes=payload.general_notes,
        total_expense_amount=total_expense_amount
    )

    db.add(daily_entry)
    db.flush()

    for expense in payload.expenses:
        db_expense = DailyExpense(
            entry_id=daily_entry.entry_id,
            expense_category_id=expense.expense_category_id,
            amount=expense.amount,
            description=expense.description,
            spent_at=expense.spent_at
        )
        db.add(db_expense)

    for lecture in payload.lectures:
        db_lecture = StudyLecture(
            subject_id=lecture.subject_id,
            lecture_title=lecture.lecture_title,
            source_platform=lecture.source_platform,
            lecture_url=lecture.lecture_url,
            total_duration_minutes=lecture.total_duration_minutes
        )
        db.add(db_lecture)
        db.flush()

        db_lecture_log = DailyLectureLog(
            entry_id=daily_entry.entry_id,
            lecture_id=db_lecture.lecture_id,
            watched_minutes=lecture.watched_minutes,
            progress_percent=lecture.progress_percent,
            completed_today=lecture.completed_today,
            notes=lecture.notes
        )
        db.add(db_lecture_log)

    for problem in payload.coding_problems:
        db_problem = CodingProblem(
            entry_id=daily_entry.entry_id,
            platform_id=problem.platform_id,
            problem_name=problem.problem_name,
            problem_url=problem.problem_url,
            difficulty=problem.difficulty,
            topic=problem.topic,
            solved=problem.solved,
            notes=problem.notes
        )
        db.add(db_problem)

    db.commit()

    return {
        "message": "Daily entry created successfully",
        "entry_id": daily_entry.entry_id
    }


@app.get("/daily-entries", response_model=list[DailyEntryListItem])
def list_daily_entries(db: Session = Depends(get_db)):
    rows = (
        db.query(
            DailyEntry.entry_id,
            DailyEntry.entry_date,
            DailyEntry.wake_up_time,
            DailyEntry.gym_done,
            Location.location_name.label("primary_location"),
            DailyEntry.prayer_rounds,
            DailyEntry.masturbation_count,
            DailyEntry.screen_time_minutes,
            DailyEntry.short_video_minutes,
            DailyEntry.short_video_count_estimate,
            DailyEntry.total_expense_amount,
            func.count(func.distinct(DailyLectureLog.lecture_log_id)).label("lecture_log_count"),
            func.coalesce(func.sum(DailyLectureLog.watched_minutes), 0).label("total_lecture_minutes"),
            func.count(func.distinct(CodingProblem.coding_problem_id)).label("coding_problem_count"),
            DailyEntry.diet_notes,
            DailyEntry.office_work_notes,
            DailyEntry.general_notes
        )
        .outerjoin(Location, DailyEntry.primary_location_id == Location.location_id)
        .outerjoin(DailyLectureLog, DailyEntry.entry_id == DailyLectureLog.entry_id)
        .outerjoin(CodingProblem, DailyEntry.entry_id == CodingProblem.entry_id)
        .filter(DailyEntry.user_id == CURRENT_USER_ID)
        .group_by(
            DailyEntry.entry_id,
            DailyEntry.entry_date,
            DailyEntry.wake_up_time,
            DailyEntry.gym_done,
            Location.location_name,
            DailyEntry.prayer_rounds,
            DailyEntry.masturbation_count,
            DailyEntry.screen_time_minutes,
            DailyEntry.short_video_minutes,
            DailyEntry.short_video_count_estimate,
            DailyEntry.total_expense_amount,
            DailyEntry.diet_notes,
            DailyEntry.office_work_notes,
            DailyEntry.general_notes
        )
        .order_by(DailyEntry.entry_date.desc())
        .all()
    )

    return rows