"""
Analytics and Trend Visualization Service.
Generates 6-month longitudinal trends, past SGPA histories, and subject breakdown statuses.
"""

from datetime import datetime
from typing import Dict, Any, List
from collections import defaultdict
import numpy as np
from sqlalchemy import select, desc
from sqlalchemy.orm import Session

from app.models.subject import Subject
from app.models.attendance import AttendanceRecord
from app.models.assessment import Assessment
from app.models.assignment import Assignment
from app.models.semester_result import SemesterResult


def get_student_subject_breakdown(
    db: Session,
    student_id: int,
    semester_code: str = "sem5",
) -> List[Dict[str, Any]]:
    """Subject-wise academic breakdown with status indicators."""
    subjects = db.scalars(select(Subject).where(Subject.semester_code == semester_code)).all()
    if not subjects:
        subjects = db.scalars(select(Subject)).all()

    breakdown = []
    for s in subjects:
        latest_att = db.scalars(
            select(AttendanceRecord.attendance_pct)
            .where(
                AttendanceRecord.student_id == student_id,
                AttendanceRecord.subject_id == s.id,
            )
            .order_by(desc(AttendanceRecord.id), desc(AttendanceRecord.record_date))
            .limit(1)
        ).first()
        att_val = int(round(float(latest_att))) if latest_att is not None else 75

        quizzes = db.scalars(
            select(Assessment).where(
                Assessment.student_id == student_id,
                Assessment.subject_id == s.id,
                Assessment.kind == "QUIZ",
            )
        ).all()
        q_pcts = [(q.score / q.max_score) * 100.0 for q in quizzes if q.max_score > 0]
        quiz_val = int(round(sum(q_pcts) / len(q_pcts))) if q_pcts else 65

        midsem = db.scalars(
            select(Assessment)
            .where(
                Assessment.student_id == student_id,
                Assessment.subject_id == s.id,
                Assessment.kind == "MIDSEM",
            )
            .order_by(desc(Assessment.id), desc(Assessment.assessed_on))
        ).first()
        internal_val = int(round((midsem.score / midsem.max_score) * 30.0)) if (midsem and midsem.max_score > 0) else 18

        assigns = db.scalars(
            select(Assignment).where(
                Assignment.student_id == student_id,
                Assignment.subject_id == s.id,
            )
        ).all()
        if assigns:
            a_scores = [
                0.70 * (100.0 if a.status == "Submitted on time" else (60.0 if a.status == "Submitted late" else 0.0))
                + 0.30 * ((a.score / 10.0) * 100.0)
                for a in assigns
            ]
            assign_val = int(round(sum(a_scores) / len(a_scores)))
        else:
            assign_val = 70

        if att_val < 60 or quiz_val < 50 or internal_val < 14:
            stat = "Critical"
        elif att_val < 75 or quiz_val < 65 or internal_val < 18:
            stat = "Attention"
        else:
            stat = "Satisfactory"

        breakdown.append({
            "subject_code": s.code,
            "subject_name": s.name,
            "subject_short": s.short_name,
            "attendance_pct": att_val,
            "quiz_avg": quiz_val,
            "quiz_max": 100,
            "assignment_pct": assign_val,
            "internal_marks": internal_val,
            "internal_max": 30,
            "status": stat,
        })

    return breakdown


def get_student_trends(
    db: Session,
    student_id: int,
    semester_code: str = "sem5",
) -> Dict[str, Any]:
    """Generate chronological 6-month timeline data and past 2 semester SGPAs."""
    subjects = db.scalars(select(Subject).where(Subject.semester_code == semester_code)).all()
    subject_ids = [s.id for s in subjects]

    att_q = select(AttendanceRecord).where(AttendanceRecord.student_id == student_id).order_by(AttendanceRecord.record_date)
    if subject_ids:
        att_q = att_q.where(AttendanceRecord.subject_id.in_(subject_ids))
    att_records = db.scalars(att_q).all()

    att_by_ym = defaultdict(list)
    for r in att_records:
        att_by_ym[r.record_date.strftime("%Y-%m")].append(float(r.attendance_pct))

    quiz_q = select(Assessment).where(
        Assessment.student_id == student_id,
        Assessment.kind == "QUIZ",
    ).order_by(Assessment.assessed_on)
    if subject_ids:
        quiz_q = quiz_q.where(Assessment.subject_id.in_(subject_ids))
    quizzes = db.scalars(quiz_q).all()

    quiz_by_ym = defaultdict(list)
    for q in quizzes:
        if q.max_score > 0:
            quiz_by_ym[q.assessed_on.strftime("%Y-%m")].append(float((q.score / q.max_score) * 100.0))

    sorted_ym = sorted(set(att_by_ym.keys()) | set(quiz_by_ym.keys()))[-6:]

    if not sorted_ym:
        if semester_code == "sem4":
            months = ["Dec 2025", "Jan 2026", "Feb 2026", "Mar 2026", "Apr 2026", "May 2026"]
        else:
            months = ["May 2026", "Jun 2026", "Jul 2026", "Aug 2026", "Sep 2026", "Oct 2026"]
        att_series = [75] * len(months)
        quiz_series = [65] * len(months)
    else:
        months = [datetime.strptime(ym, "%Y-%m").strftime("%b %Y") for ym in sorted_ym]
        last_att = 75
        last_quiz = 65
        att_series = []
        quiz_series = []
        for ym in sorted_ym:
            if att_by_ym[ym]:
                last_att = int(round(np.mean(att_by_ym[ym])))
            att_series.append(last_att)
            if quiz_by_ym[ym]:
                last_quiz = int(round(np.mean(quiz_by_ym[ym])))
            quiz_series.append(last_quiz)

    def sem_num(c: str) -> int:
        try:
            return int(c.lower().replace("sem", ""))
        except Exception:
            return 0

    target_num = sem_num(semester_code)
    results = db.scalars(select(SemesterResult).where(SemesterResult.student_id == student_id)).all()
    prior_results = [
        r for r in sorted(results, key=lambda x: sem_num(x.semester_code))
        if sem_num(r.semester_code) < target_num
    ]

    past_sgpa = [
        {"semester": f"Sem {sem_num(r.semester_code)}", "sgpa": round(float(r.sgpa), 2)}
        for r in prior_results[-2:]
    ]

    return {
        "months": months,
        "attendance": att_series,
        "quiz_scores": quiz_series,
        "past_sgpa": past_sgpa,
    }