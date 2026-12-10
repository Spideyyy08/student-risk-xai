"""
Student Roster and Detailed Profile Endpoints.
Implements pagination, cohort filtering, multi-field searching, and role access control.
"""

from typing import Annotated, Optional
import math
from fastapi import APIRouter, Depends, Query, Request
from sqlalchemy.orm import Session
from sqlalchemy import select, func

from app.db.session import get_db
from app.core.deps import get_current_user, require_roles, require_self_or_staff
from app.core.roles import STAFF_ROLES
from app.schemas.student import StudentOut, StudentListResponse, PastSGPAItem
from app.models.user import User
from app.models.student import Student
from app.models.semester import Semester
from app.models.semester_result import SemesterResult
from app.models.prediction import Prediction
from app.services.prediction_service import score_and_store_prediction
from ml_pipeline.src.feature_engineering import compute_key_factor

router = APIRouter(prefix="/students", tags=["Students"])


def build_student_out(
    db: Session,
    student: Student,
    semester_code: str = "sem5",
    sem_label: Optional[str] = None,
    pred: Optional[Prediction] = None,
) -> StudentOut:
    """Format single student into exact frozen contract representation."""
    if not sem_label:
        sem_obj = db.scalar(select(Semester).where(Semester.code == semester_code))
        sem_label = sem_obj.label if sem_obj else "Semester 5 (AY 2026-27)"

    if pred is None:
        pred = db.scalar(
            select(Prediction).where(
                Prediction.student_id == student.id,
                Prediction.semester_code == semester_code,
                Prediction.is_latest == True,
            )
        )

    if not pred:
        pred = score_and_store_prediction(db, student.id, semester_code=semester_code)

    feats = pred.features or {}
    probs = {"low": pred.p_low, "medium": pred.p_medium, "high": pred.p_high}
    updated_str = pred.created_at.strftime("%Y-%m-%d")

    results = db.scalars(
        select(SemesterResult).where(SemesterResult.student_id == student.id)
    ).all()

    def sem_num(c: str) -> int:
        try:
            return int(c.lower().replace("sem", ""))
        except Exception:
            return 0

    target_num = sem_num(semester_code)
    prior_results = [
        r for r in sorted(results, key=lambda x: sem_num(x.semester_code))
        if sem_num(r.semester_code) < target_num
    ]

    past_sgpa = []
    for r in prior_results[-2:]:
        num = sem_num(r.semester_code)
        past_sgpa.append(PastSGPAItem(semester=f"Sem {num}", sgpa=round(float(r.sgpa), 2)))

    kf = compute_key_factor(pred.shap or [], pred.risk_level)

    return StudentOut(
        id=student.student_code,
        roll=student.roll,
        name=student.name,
        division=student.division,
        semester=sem_label,
        risk_level=pred.risk_level,
        probabilities=probs,
        updated_at=updated_str,
        attendance_pct=int(round(float(feats.get("attendance_pct", 75)))),
        quiz_avg=int(round(float(feats.get("quiz_avg", 65)))),
        assignment_pct=int(round(float(feats.get("assignment_pct", 70)))),
        internal_marks=int(round(float(feats.get("internal_marks", 18)))),
        practical_marks=int(round(float(feats.get("practical_marks", 18)))),
        backlogs=int(round(float(feats.get("backlogs", 0)))),
        key_factor=kf,
        past_sgpa=past_sgpa,
    )


@router.get("", response_model=StudentListResponse)
def list_students(
    request: Request,
    current_user: Annotated[User, Depends(require_roles(STAFF_ROLES))],
    db: Session = Depends(get_db),
    division: Optional[str] = Query(None),
    risk: Optional[str] = Query(None),
    q: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(10, ge=1, le=200),
    semester: Optional[str] = Query("sem5"),
    sort: Optional[str] = Query(None),
    order: Optional[str] = Query("asc"),
):
    """
    Search and paginate students with cohort filters and server-side sorting.
    STUDENT role receives 403 Forbidden.
    """
    sem_obj = db.scalar(select(Semester).where(Semester.code == semester))
    sem_label = sem_obj.label if sem_obj else "Semester 5 (AY 2026-27)"

    query = (
        select(Student, Prediction)
        .outerjoin(
            Prediction,
            (Prediction.student_id == Student.id)
            & (Prediction.semester_code == semester)
            & (Prediction.is_latest == True),
        )
        .where(Student.is_active == True)
    )

    if division and division.upper() != "ALL":
        query = query.where(Student.division == division.strip())

    if q and q.strip():
        term = f"%{q.strip().lower()}%"
        query = query.where(
            (func.lower(Student.name).like(term))
            | (func.lower(Student.roll).like(term))
            | (func.lower(Student.student_code).like(term))
        )

    raw_pairs = db.execute(query).all()

    # Ensure every matched student has a prediction before risk-filtering and sorting
    all_pairs = []
    for st, pred in raw_pairs:
        if pred is None:
            pred = score_and_store_prediction(db, st.id, semester_code=semester)
        all_pairs.append((st, pred))

    if risk and risk.upper() != "ALL":
        target_risk = risk.strip().upper()
        all_pairs = [(st, p) for st, p in all_pairs if p.risk_level.upper() == target_risk]

    effective_sort = sort
    effective_order = order.lower() if order else "asc"
    if not effective_sort:
        if risk and risk.upper() == "HIGH":
            effective_sort = "p_high"
            effective_order = "desc"
        else:
            effective_sort = "roll"
            effective_order = "asc"

    risk_rank = {"High": 3, "Medium": 2, "Low": 1}

    def sort_key(pair):
        st, pred = pair
        feats = pred.features or {}
        if effective_sort == "name":
            return st.name.lower()
        if effective_sort == "risk":
            return risk_rank.get(pred.risk_level, 0)
        if effective_sort == "p_high":
            return float(pred.p_high)
        if effective_sort in ("att", "attendance_pct"):
            return float(feats.get("attendance_pct", 0.0))
        if effective_sort in ("quiz", "quiz_avg"):
            return float(feats.get("quiz_avg", 0.0))
        if effective_sort == "backlogs":
            return float(feats.get("backlogs", 0.0))
        return st.roll

    all_pairs = sorted(all_pairs, key=sort_key, reverse=(effective_order == "desc"))

    total = len(all_pairs)
    total_pages = max(1, math.ceil(total / page_size))
    offset = (page - 1) * page_size
    paged_pairs = all_pairs[offset : offset + page_size]

    items = [
        build_student_out(db, st, semester_code=semester, sem_label=sem_label, pred=pred)
        for st, pred in paged_pairs
    ]

    return StudentListResponse(
        items=items,
        total=total,
        page=page,
        total_pages=total_pages,
        page_size=page_size,
        semester=semester,
    )


@router.get("/{student_identifier}", response_model=StudentOut)
def get_student_detail(
    student_identifier: str,
    request: Request,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Session = Depends(get_db),
    semester: Optional[str] = Query("sem5"),
):
    """Retrieve single student profile."""
    student = require_self_or_staff(student_identifier, current_user, db, request)
    return build_student_out(db, student, semester_code=semester)