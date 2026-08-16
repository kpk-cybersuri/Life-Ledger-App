from datetime import date, datetime
from decimal import Decimal

from fastapi import FastAPI, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import func
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from jose import JWTError

from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from jose import JWTError

from fastapi import Query

import urllib.request
import json

from app.security import (
    hash_password,
    verify_password,
    create_access_token,
    decode_access_token
)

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
    CodingProblem,
    DeadlineTarget
)
from app.schemas import (
    LoginRequest,
    LoginResponse,
    DailyEntryCreate,
    DailyEntryListItem,
    LookupItem,
    TokenResponse,
    RegisterRequest,
    LectureCreate,
    DeadlineTargetCreate,
    DeadlineTargetUpdate
)

app = FastAPI(title="LifeLedger API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:8080", "http://localhost:8081"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

security_scheme = HTTPBearer()


def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security_scheme),
    db: Session = Depends(get_db)
) -> User:
    token = credentials.credentials

    try:
        payload = decode_access_token(token)
        user_id = payload.get("user_id")

        if user_id is None:
            raise HTTPException(status_code=401, detail="Invalid token")

    except JWTError:
        raise HTTPException(status_code=401, detail="Invalid or expired token")

    user = db.query(User).filter(
        User.user_id == user_id,
        User.is_active == True
    ).first()

    if not user:
        raise HTTPException(
            status_code=401, detail="User not found or inactive")

    return user


@app.get("/")
def root():
    return {"message": "LifeLedger API running"}


@app.get("/auth/me")
def get_me(current_user: User = Depends(get_current_user)):
    return {
        "user_id": current_user.user_id,
        "username": current_user.username,
        "display_name": current_user.display_name
    }


@app.get("/health/db")
def db_health(db: Session = Depends(get_db)):
    result = db.execute(func.now().select()).scalar()
    return {
        "status": "ok",
        "database_time": str(result)
    }


@app.post("/auth/login", response_model=TokenResponse)
def login(payload: LoginRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.username == payload.username).first()

    if not user:
        raise HTTPException(
            status_code=401, detail="Invalid username or password")

    if not verify_password(payload.password, user.password_hash):
        raise HTTPException(
            status_code=401, detail="Invalid username or password")

    token = create_access_token(
        data={
            "user_id": user.user_id,
            "username": user.username
        }
    )

    return TokenResponse(
        access_token=token,
        token_type="bearer",
        user_id=user.user_id,
        username=user.username
    )


@app.post("/auth/register", response_model=TokenResponse)
def register(payload: RegisterRequest, db: Session = Depends(get_db)):
    existing_user = db.query(User).filter(
        User.username == payload.username).first()

    if existing_user:
        raise HTTPException(status_code=400, detail="Username already exists")

    user = User(
        username=payload.username,
        password_hash=hash_password(payload.password),
        display_name=payload.display_name,
        is_active=True
    )

    db.add(user)
    db.commit()
    db.refresh(user)

    token = create_access_token(
        data={
            "user_id": user.user_id,
            "username": user.username
        }
    )

    return TokenResponse(
        access_token=token,
        token_type="bearer",
        user_id=user.user_id,
        username=user.username
    )


@app.get("/lookups/locations", response_model=list[LookupItem])
def get_locations(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    rows = db.query(Location).filter(Location.is_active == True).all()

    return [
        LookupItem(id=row.location_id, name=row.location_name)
        for row in rows
    ]


@app.get("/lookups/expense-categories", response_model=list[LookupItem])
def get_expense_categories(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    rows = db.query(ExpenseCategory).filter(
        ExpenseCategory.is_active == True).all()

    return [
        LookupItem(id=row.expense_category_id, name=row.category_name)
        for row in rows
    ]


@app.get("/lookups/study-subjects", response_model=list[LookupItem])
def get_study_subjects(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    rows = db.query(StudySubject).filter(StudySubject.is_active == True).all()

    return [
        LookupItem(id=row.subject_id, name=row.subject_name)
        for row in rows
    ]


@app.get("/lookups/coding-platforms", response_model=list[LookupItem])
def get_coding_platforms(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    rows = db.query(CodingPlatform).filter(
        CodingPlatform.is_active == True).all()

    return [
        LookupItem(id=row.platform_id, name=row.platform_name)
        for row in rows
    ]


@app.get("/daily-entries/today")
def get_today_entry(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    today = date.today()

    entry = (
        db.query(DailyEntry)
        .filter(
            DailyEntry.user_id == current_user.user_id,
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
def create_daily_entry(
    payload: DailyEntryCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    # Validations -------------------------------
    if payload.entry_date > date.today():
        raise HTTPException(
            status_code=400,
            detail="Future date entries are not allowed"
        )

    if payload.prayer_rounds < 0:
        raise HTTPException(
            status_code=400, detail="Prayer rounds cannot be negative")

    if payload.masturbation_count < 0:
        raise HTTPException(
            status_code=400, detail="Masturbation count cannot be negative")

    if payload.screen_time_minutes is not None and payload.screen_time_minutes < 0:
        raise HTTPException(
            status_code=400, detail="Screen time cannot be negative")

    if payload.short_video_minutes is not None and payload.short_video_minutes < 0:
        raise HTTPException(
            status_code=400, detail="Short video minutes cannot be negative")

    if payload.hours_slept_during_day is not None and not 0 <= payload.hours_slept_during_day <= 24:
        raise HTTPException(
            status_code=400, detail="Hours slept during day must be between 0 and 24")

    if payload.short_video_count_estimate is not None and payload.short_video_count_estimate < 0:
        raise HTTPException(
            status_code=400, detail="Short video count estimate cannot be negative")
    # ----------------------------------------------

    existing_entry = (
        db.query(DailyEntry)
        .filter(
            DailyEntry.user_id == current_user.user_id,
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
        user_id=current_user.user_id,
        entry_date=payload.entry_date,
        wake_up_time=payload.wake_up_time,
        brush_time=payload.brush_time,
        breakfast_time=payload.breakfast_time,
        lunch_time=payload.lunch_time,
        dinner_time=payload.dinner_time,
        gym_done=payload.gym_done,
        body_weight_kg=payload.body_weight_kg,
        self_productivity_score=payload.self_productivity_score,
        office_productivity_score=payload.office_productivity_score,
        day_quality_score=payload.day_quality_score,
        primary_location_id=payload.primary_location_id,
        prayer_rounds=payload.prayer_rounds,
        masturbation_count=payload.masturbation_count,
        screen_time_minutes=payload.screen_time_minutes,
        short_video_minutes=payload.short_video_minutes,
        hours_slept_during_day=payload.hours_slept_during_day,
        short_video_count_estimate=payload.short_video_count_estimate,
        diet_notes=payload.diet_notes,
        office_work_notes=payload.office_work_notes,
        general_notes=payload.general_notes,
        personal_goals_notes=payload.personal_goals_notes,
        browser_daily_analytics_id=payload.browser_daily_analytics_id,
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
        db_lecture = None

        has_existing_lecture = lecture.lecture_id is not None
        has_new_lecture = lecture.lecture_title is not None and lecture.lecture_title.strip() != ""

        if not has_existing_lecture and not has_new_lecture:
            raise HTTPException(
                status_code=400,
                detail="Either lecture_id or lecture_title is required"
            )

        if lecture.watched_minutes is None and lecture.progress_percent is None:
            raise HTTPException(
                status_code=400,
                detail="Either watched_minutes or progress_percent is required for lecture log"
            )

        if lecture.watched_minutes is not None and lecture.watched_minutes < 0:
            raise HTTPException(
                status_code=400,
                detail="Watched minutes cannot be negative"
            )

        if lecture.progress_percent is not None and (
            lecture.progress_percent < 0 or lecture.progress_percent > 100
        ):
            raise HTTPException(
                status_code=400,
                detail="Progress percent must be between 0 and 100"
            )

        # Case 1: Existing lecture selected
        if has_existing_lecture:
            db_lecture = (
                db.query(StudyLecture)
                .filter(
                    StudyLecture.lecture_id == lecture.lecture_id,
                    StudyLecture.user_id == current_user.user_id,
                    StudyLecture.is_active == True
                )
                .first()
            )

            if not db_lecture:
                raise HTTPException(
                    status_code=400,
                    detail=f"Lecture ID {lecture.lecture_id} not found for current user"
                )

        # Case 2: New lecture or reuse by title + platform
        else:
            if lecture.total_duration_minutes is None or lecture.total_duration_minutes <= 0:
                raise HTTPException(
                    status_code=400,
                    detail="Total duration minutes is required for new lecture"
                )

            db_lecture = (
                db.query(StudyLecture)
                .filter(
                    StudyLecture.user_id == current_user.user_id,
                    StudyLecture.lecture_title == lecture.lecture_title,
                    StudyLecture.source_platform == lecture.source_platform
                )
                .first()
            )

            if not db_lecture:
                db_lecture = StudyLecture(
                    user_id=current_user.user_id,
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

    try:
        db.commit()
    except IntegrityError as e:
        db.rollback()

        database_error_args = getattr(e.orig, "args", ())
        mysql_error_code = database_error_args[0] if database_error_args else None
        if mysql_error_code == 1062:
            raise HTTPException(
                status_code=409,
                detail="Daily entry already exists for this date"
            )

        raise HTTPException(
            status_code=500,
            detail="Database constraint prevented creating the daily entry"
        )
    except HTTPException:
        db.rollback()
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail=f"Failed to create daily entry: {str(e)}"
        )

    return {
        "message": "Daily entry created successfully",
        "entry_id": daily_entry.entry_id
    }


@app.get("/daily-entries", response_model=list[DailyEntryListItem])
def list_daily_entries(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    rows = (
        db.query(
            DailyEntry.entry_id,
            DailyEntry.entry_date,
            DailyEntry.wake_up_time,
            DailyEntry.brush_time,
            DailyEntry.breakfast_time,
            DailyEntry.lunch_time,
            DailyEntry.dinner_time,
            DailyEntry.gym_done,
            DailyEntry.self_productivity_score,
            DailyEntry.office_productivity_score,
            DailyEntry.day_quality_score,
            Location.location_name.label("primary_location"),
            DailyEntry.prayer_rounds,
            DailyEntry.masturbation_count,
            DailyEntry.screen_time_minutes,
            DailyEntry.short_video_minutes,
            DailyEntry.hours_slept_during_day,
            DailyEntry.short_video_count_estimate,
            DailyEntry.total_expense_amount,
            func.count(func.distinct(DailyLectureLog.lecture_log_id)
                       ).label("lecture_log_count"),
            func.coalesce(func.sum(DailyLectureLog.watched_minutes), 0).label(
                "total_lecture_minutes"),
            func.count(func.distinct(CodingProblem.coding_problem_id)).label(
                "coding_problem_count"),
            DailyEntry.diet_notes,
            DailyEntry.office_work_notes,
            DailyEntry.general_notes,
            DailyEntry.personal_goals_notes,
            DailyEntry.browser_daily_analytics_id
        )
        .outerjoin(Location, DailyEntry.primary_location_id == Location.location_id)
        .outerjoin(DailyLectureLog, DailyEntry.entry_id == DailyLectureLog.entry_id)
        .outerjoin(CodingProblem, DailyEntry.entry_id == CodingProblem.entry_id)
        .filter(DailyEntry.user_id == current_user.user_id)
        .group_by(
            DailyEntry.entry_id,
            DailyEntry.entry_date,
            DailyEntry.wake_up_time,
            DailyEntry.brush_time,
            DailyEntry.breakfast_time,
            DailyEntry.lunch_time,
            DailyEntry.dinner_time,
            DailyEntry.gym_done,
            Location.location_name,
            DailyEntry.prayer_rounds,
            DailyEntry.masturbation_count,
            DailyEntry.screen_time_minutes,
            DailyEntry.short_video_minutes,
            DailyEntry.hours_slept_during_day,
            DailyEntry.short_video_count_estimate,
            DailyEntry.total_expense_amount,
            DailyEntry.diet_notes,
            DailyEntry.office_work_notes,
            DailyEntry.general_notes,
            DailyEntry.personal_goals_notes,
            DailyEntry.browser_daily_analytics_id,
            DailyEntry.self_productivity_score,
            DailyEntry.office_productivity_score,
            DailyEntry.day_quality_score,
        )
        .order_by(DailyEntry.entry_date.desc())
        .all()
    )

    return rows


@app.post("/lectures")
def create_lecture(
    payload: LectureCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if not payload.lecture_title:
        raise HTTPException(
            status_code=400, detail="lecture_title is required")

    existing_lecture = (
        db.query(StudyLecture)
        .filter(
            StudyLecture.user_id == current_user.user_id,
            StudyLecture.lecture_title == payload.lecture_title,
            StudyLecture.source_platform == payload.source_platform
        )
        .first()
    )

    if existing_lecture:
        return {
            "message": "Lecture already exists",
            "lecture_id": existing_lecture.lecture_id
        }

    lecture = StudyLecture(
        user_id=current_user.user_id,
        subject_id=payload.subject_id,
        lecture_title=payload.lecture_title,
        source_platform=payload.source_platform,
        lecture_url=payload.lecture_url,
        total_duration_minutes=payload.total_duration_minutes
    )

    db.add(lecture)
    db.commit()
    db.refresh(lecture)

    return {
        "message": "Lecture created successfully",
        "lecture_id": lecture.lecture_id
    }


@app.get("/lectures")
def list_lectures(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    lectures = (
        db.query(StudyLecture)
        .filter(
            StudyLecture.user_id == current_user.user_id,
            StudyLecture.is_active == True
        )
        .order_by(StudyLecture.created_at.desc())
        .all()
    )

    return [
        {
            "lecture_id": lecture.lecture_id,
            "subject_id": lecture.subject_id,
            "lecture_title": lecture.lecture_title,
            "source_platform": lecture.source_platform,
            "lecture_url": lecture.lecture_url,
            "total_duration_minutes": lecture.total_duration_minutes
        }
        for lecture in lectures
    ]


@app.get("/daily-entries/by-date/{entry_date}")
def check_entry_by_date(
    entry_date: date,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if entry_date > date.today():
        raise HTTPException(
            status_code=400,
            detail="Future date entries are not allowed"
        )

    entry = (
        db.query(DailyEntry)
        .filter(
            DailyEntry.user_id == current_user.user_id,
            DailyEntry.entry_date == entry_date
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
        "entry": {
            "entry_id": entry.entry_id,
            "entry_date": entry.entry_date
        }
    }


@app.get("/lectures/incomplete")
def list_incomplete_lectures(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    rows = (
        db.query(
            StudyLecture.lecture_id,
            StudyLecture.lecture_title,
            StudyLecture.source_platform,
            StudyLecture.lecture_url,
            StudyLecture.total_duration_minutes,
            StudySubject.subject_name,
            func.coalesce(func.sum(DailyLectureLog.watched_minutes), 0).label(
                "watched_minutes_total"),
            func.max(DailyLectureLog.completed_today).label(
                "has_completed_log")
        )
        .outerjoin(StudySubject, StudyLecture.subject_id == StudySubject.subject_id)
        .outerjoin(DailyLectureLog, StudyLecture.lecture_id == DailyLectureLog.lecture_id)
        .filter(
            StudyLecture.user_id == current_user.user_id,
            StudyLecture.is_active == True,
            StudyLecture.total_duration_minutes.isnot(None)
        )
        .group_by(
            StudyLecture.lecture_id,
            StudyLecture.lecture_title,
            StudyLecture.source_platform,
            StudyLecture.lecture_url,
            StudyLecture.total_duration_minutes,
            StudySubject.subject_name
        )
        .having(
            func.coalesce(func.sum(DailyLectureLog.watched_minutes),
                          0) < StudyLecture.total_duration_minutes
        )
        .all()
    )

    result = []

    for row in rows:
        watched_total = int(row.watched_minutes_total or 0)
        total_duration = int(row.total_duration_minutes or 0)
        remaining = max(total_duration - watched_total, 0)

        if total_duration > 0:
            progress_percent = round((watched_total / total_duration) * 100, 2)
        else:
            progress_percent = 0

        result.append({
            "lecture_id": row.lecture_id,
            "lecture_title": row.lecture_title,
            "subject_name": row.subject_name,
            "source_platform": row.source_platform,
            "lecture_url": row.lecture_url,
            "total_duration_minutes": total_duration,
            "watched_minutes_total": watched_total,
            "remaining_minutes": remaining,
            "progress_percent": progress_percent
        })

    result.sort(
        key=lambda item: (
            item["remaining_minutes"],
            -item["progress_percent"]
        )
    )

    return result


@app.get("/daily-entries/{entry_id}/details")
def get_daily_entry_details(
    entry_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    entry = (
        db.query(DailyEntry)
        .filter(
            DailyEntry.entry_id == entry_id,
            DailyEntry.user_id == current_user.user_id
        )
        .first()
    )

    if not entry:
        raise HTTPException(
            status_code=404,
            detail="Daily entry not found"
        )

    expenses = (
        db.query(
            DailyExpense.expense_id,
            DailyExpense.amount,
            DailyExpense.description,
            DailyExpense.spent_at,
            ExpenseCategory.category_name
        )
        .outerjoin(
            ExpenseCategory,
            DailyExpense.expense_category_id == ExpenseCategory.expense_category_id
        )
        .filter(DailyExpense.entry_id == entry.entry_id)
        .all()
    )

    lectures = (
        db.query(
            DailyLectureLog.lecture_log_id,
            DailyLectureLog.watched_minutes,
            DailyLectureLog.progress_percent,
            DailyLectureLog.completed_today,
            DailyLectureLog.notes,
            StudyLecture.lecture_id,
            StudyLecture.lecture_title,
            StudyLecture.source_platform,
            StudyLecture.lecture_url,
            StudyLecture.total_duration_minutes,
            StudySubject.subject_name
        )
        .join(
            StudyLecture,
            DailyLectureLog.lecture_id == StudyLecture.lecture_id
        )
        .outerjoin(
            StudySubject,
            StudyLecture.subject_id == StudySubject.subject_id
        )
        .filter(
            DailyLectureLog.entry_id == entry.entry_id,
            StudyLecture.user_id == current_user.user_id
        )
        .all()
    )

    coding_problems = (
        db.query(
            CodingProblem.coding_problem_id,
            CodingProblem.problem_name,
            CodingProblem.problem_url,
            CodingProblem.difficulty,
            CodingProblem.topic,
            CodingProblem.solved,
            CodingProblem.notes,
            CodingPlatform.platform_name
        )
        .outerjoin(
            CodingPlatform,
            CodingProblem.platform_id == CodingPlatform.platform_id
        )
        .filter(CodingProblem.entry_id == entry.entry_id)
        .all()
    )

    return {
        "entry": {
            "entry_id": entry.entry_id,
            "entry_date": entry.entry_date,
            "wake_up_time": entry.wake_up_time,
            "brush_time": entry.brush_time,
            "breakfast_time": entry.breakfast_time,
            "lunch_time": entry.lunch_time,
            "dinner_time": entry.dinner_time,
            "gym_done": entry.gym_done,
            "self_productivity_score": entry.self_productivity_score,
            "office_productivity_score": entry.office_productivity_score,
            "day_quality_score": entry.day_quality_score,
            "body_weight_kg": entry.body_weight_kg,
            "primary_location": entry.location.location_name if entry.location else None,
            "prayer_rounds": entry.prayer_rounds,
            "masturbation_count": entry.masturbation_count,
            "screen_time_minutes": entry.screen_time_minutes,
            "short_video_minutes": entry.short_video_minutes,
            "hours_slept_during_day": entry.hours_slept_during_day,
            "short_video_count_estimate": entry.short_video_count_estimate,
            "total_expense_amount": entry.total_expense_amount,
            "diet_notes": entry.diet_notes,
            "office_work_notes": entry.office_work_notes,
            "general_notes": entry.general_notes,
            "personal_goals_notes": entry.personal_goals_notes,
            "browser_daily_analytics_id": entry.browser_daily_analytics_id
        },
        "expenses": [
            {
                "expense_id": row.expense_id,
                "category_name": row.category_name,
                "amount": row.amount,
                "description": row.description,
                "spent_at": row.spent_at
            }
            for row in expenses
        ],
        "lectures": [
            {
                "lecture_log_id": row.lecture_log_id,
                "lecture_id": row.lecture_id,
                "lecture_title": row.lecture_title,
                "subject_name": row.subject_name,
                "source_platform": row.source_platform,
                "lecture_url": row.lecture_url,
                "total_duration_minutes": row.total_duration_minutes,
                "watched_minutes": row.watched_minutes,
                "progress_percent": row.progress_percent,
                "completed_today": row.completed_today,
                "notes": row.notes
            }
            for row in lectures
        ],
        "coding_problems": [
            {
                "coding_problem_id": row.coding_problem_id,
                "platform_name": row.platform_name,
                "problem_name": row.problem_name,
                "problem_url": row.problem_url,
                "difficulty": row.difficulty,
                "topic": row.topic,
                "solved": row.solved,
                "notes": row.notes
            }
            for row in coding_problems
        ]
    }


# ------------ QUOTES API --------------------------------------------------

@app.get("/quotes/motivational")
def get_motivational_quote(current_user: User = Depends(get_current_user)):
    try:
        url = "https://zenquotes.io/api/random"

        request = urllib.request.Request(
            url,
            headers={
                "User-Agent": "LifeLedgerLocalApp/1.0"
            }
        )

        with urllib.request.urlopen(request, timeout=5) as response:
            raw_data = response.read().decode("utf-8")
            data = json.loads(raw_data)

        if not data or not isinstance(data, list):
            raise Exception("Invalid quote response")

        quote_item = data[0]

        return {
            "quote": quote_item.get("q", "Keep going."),
            "author": quote_item.get("a", "Unknown"),
            "source": "ZenQuotes"
        }

    except Exception:
        return {
            "quote": "Discipline is choosing what you want most over what you want now.",
            "author": "LifeLedger",
            "source": "Fallback"
        }

# -------------------------------------------------------------------

# ----------- DEADLINES APIS ----------------------------------------


@app.get("/deadlines")
def list_deadlines(
    include_inactive: bool = False,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    query = db.query(DeadlineTarget).filter(
        DeadlineTarget.user_id == current_user.user_id
    )

    if not include_inactive:
        query = query.filter(DeadlineTarget.status == "ACTIVE")

    rows = query.order_by(DeadlineTarget.target_datetime.asc()).all()

    return [
        {
            "target_id": row.target_id,
            "title": row.title,
            "description": row.description,
            "target_datetime": row.target_datetime,
            "deadline_type": row.deadline_type,
            "status": row.status,
            "created_at": row.created_at,
            "updated_at": row.updated_at
        }
        for row in rows
    ]


@app.post("/deadlines")
def create_deadline(
    payload: DeadlineTargetCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if payload.target_datetime <= datetime.now():
        raise HTTPException(
            status_code=400,
            detail="Target datetime must be in the future"
        )

    row = DeadlineTarget(
        user_id=current_user.user_id,
        title=payload.title.strip(),
        description=payload.description,
        target_datetime=payload.target_datetime,
        deadline_type=payload.deadline_type,
        status="ACTIVE"
    )

    db.add(row)
    db.commit()
    db.refresh(row)

    return {
        "target_id": row.target_id,
        "title": row.title,
        "description": row.description,
        "target_datetime": row.target_datetime,
        "deadline_type": row.deadline_type,
        "status": row.status,
        "created_at": row.created_at
    }


@app.patch("/deadlines/{target_id}")
def update_deadline(
    target_id: int,
    payload: DeadlineTargetUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    row = db.query(DeadlineTarget).filter(
        DeadlineTarget.target_id == target_id,
        DeadlineTarget.user_id == current_user.user_id
    ).first()

    if not row:
        raise HTTPException(status_code=404, detail="Deadline not found")

    if payload.title is not None:
        row.title = payload.title.strip()

    if payload.description is not None:
        row.description = payload.description

    if payload.target_datetime is not None:
        if payload.target_datetime <= datetime.now():
            raise HTTPException(
                status_code=400,
                detail="Target datetime must be in the future"
            )
        row.target_datetime = payload.target_datetime

    if payload.status is not None:
        row.status = payload.status

    db.commit()
    db.refresh(row)

    return {
        "target_id": row.target_id,
        "title": row.title,
        "description": row.description,
        "target_datetime": row.target_datetime,
        "status": row.status,
        "created_at": row.created_at,
        "updated_at": row.updated_at
    }


@app.delete("/deadlines/{target_id}")
def delete_deadline(
    target_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    row = db.query(DeadlineTarget).filter(
        DeadlineTarget.target_id == target_id,
        DeadlineTarget.user_id == current_user.user_id
    ).first()

    if not row:
        raise HTTPException(status_code=404, detail="Deadline not found")

    db.delete(row)
    db.commit()

    return {
        "message": "Deadline deleted"
    }
