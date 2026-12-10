"""
Feature Engineering and Derivation Service.
Single source of truth for converting normalized database records into model feature vectors.
"""

from typing import Dict, List
from collections import defaultdict
import numpy as np
from sqlalchemy import select, desc
from sqlalchemy.orm import Session

from app.models.subject import Subject
from app.models.attendance import AttendanceRecord
from app.models.assessment import Assessment
from app.models.assignment import Assignment
from app.models.semester_result import SemesterResult


def compute_features_for_student_semester(
    db: Session,
    student_id: int,
    semester_code: str = "sem5",
) -> Dict[str, float]:
    """
    Derive the 10 machine learning features for a student in a specific semester.
    All outputs cast to native Python float.
    """
    subjects = db.scalars(
        select(Subject).where(Subject.semester_code == semester_code)
    ).all()
    subject_ids = [s.id for s in subjects]

    if not subject_ids:
        subjects = db.scalars(select(Subject)).all()
        subject_ids = [s.id for s in subjects]

    # 1. Overall Attendance: mean over subjects of latest attendance_pct (tie-broken by id)
    subject_att_list: List[float] = []
    for sid in subject_ids:
        latest_att = db.scalars(
            select(AttendanceRecord.attendance_pct)
            .where(
                AttendanceRecord.student_id == student_id,
                AttendanceRecord.subject_id == sid,
            )
            .order_by(desc(AttendanceRecord.record_date), desc(AttendanceRecord.id))
            .limit(1)
        ).first()
        if latest_att is not None:
            subject_att_list.append(float(latest_att))

    overall_att = float(np.mean(subject_att_list)) if subject_att_list else 75.0

    # 2. Quiz Average
    subject_quiz_means: List[float] = []
    for sid in subject_ids:
        quizzes = db.scalars(
            select(Assessment).where(
                Assessment.student_id == student_id,
                Assessment.subject_id == sid,
                Assessment.kind == "QUIZ",
            )
        ).all()
        if quizzes:
            q_pcts = [float((q.score / q.max_score) * 100.0) for q in quizzes if q.max_score > 0]
            if q_pcts:
                subject_quiz_means.append(float(np.mean(q_pcts)))

    overall_quiz = float(np.mean(subject_quiz_means)) if subject_quiz_means else 65.0

    # 3. Assignment Completion
    assign_q = select(Assignment).where(Assignment.student_id == student_id)
    if subject_ids:
        assign_q = assign_q.where(Assignment.subject_id.in_(subject_ids))
    assignments = db.scalars(assign_q).all()

    assign_scores: List[float] = []
    for a in assignments:
        status_score = 100.0 if a.status == "Submitted on time" else (60.0 if a.status == "Submitted late" else 0.0)
        mark_score = float((a.score / 10.0) * 100.0)
        assign_scores.append(0.70 * status_score + 0.30 * mark_score)
    overall_assign = float(np.mean(assign_scores)) if assign_scores else 70.0

    # 4. Internal Marks (0-30)
    mid_q = select(Assessment).where(
        Assessment.student_id == student_id,
        Assessment.kind == "MIDSEM",
    )
    if subject_ids:
        mid_q = mid_q.where(Assessment.subject_id.in_(subject_ids))
    midsems = db.scalars(mid_q).all()
    midsem_scores = [float((m.score / m.max_score) * 30.0) for m in midsems if m.max_score > 0]
    overall_internal = float(np.mean(midsem_scores)) if midsem_scores else 18.0

    # 5. Practical Marks (0-30)
    lab_q = select(Assessment).where(
        Assessment.student_id == student_id,
        Assessment.kind == "LABTEST",
    )
    if subject_ids:
        lab_q = lab_q.where(Assessment.subject_id.in_(subject_ids))
    labtests = db.scalars(lab_q).all()
    labtest_scores = [float((l.score / l.max_score) * 30.0) for l in labtests if l.max_score > 0]
    overall_practical = float(np.mean(labtest_scores)) if labtest_scores else 18.0

    # 6. Backlogs, Prev SGPA, SGPA Delta
    results = db.scalars(
        select(SemesterResult).where(SemesterResult.student_id == student_id)
    ).all()

    def sem_num(code: str) -> int:
        try:
            return int(code.lower().replace("sem", ""))
        except Exception:
            return 0

    sorted_results = sorted(results, key=lambda r: sem_num(r.semester_code))
    target_num = sem_num(semester_code)
    prior_results = [r for r in sorted_results if sem_num(r.semester_code) < target_num]

    if prior_results:
        last_sem = prior_results[-1]
        backlogs = float(last_sem.backlogs_count)
        prev_sgpa = float(last_sem.sgpa)
        if len(prior_results) >= 2:
            second_last = prior_results[-2]
            sgpa_delta = float(last_sem.sgpa - second_last.sgpa)
        else:
            sgpa_delta = 0.0
    else:
        backlogs = 0.0
        prev_sgpa = 7.0
        sgpa_delta = 0.0

    # 7. Attendance & Quiz Trends
    att_q = (
        select(AttendanceRecord)
        .where(AttendanceRecord.student_id == student_id)
        .order_by(AttendanceRecord.record_date, AttendanceRecord.id)
    )
    if subject_ids:
        att_q = att_q.where(AttendanceRecord.subject_id.in_(subject_ids))
    all_att_records = db.scalars(att_q).all()

    att_by_month_subj = defaultdict(dict)
    for rec in all_att_records:
        m_key = rec.record_date.strftime("%Y-%m")
        att_by_month_subj[m_key][rec.subject_id] = float(rec.attendance_pct)

    att_monthly_means = [
        float(np.mean(list(att_by_month_subj[m_key].values())))
        for m_key in sorted(att_by_month_subj.keys())
        if att_by_month_subj[m_key]
    ]

    if len(att_monthly_means) >= 2:
        recent_att = att_monthly_means[-6:]
        slope, _ = np.polyfit(np.arange(len(recent_att)), recent_att, deg=1)
        attendance_trend = float(slope)
    else:
        attendance_trend = 0.0

    quiz_q = (
        select(Assessment)
        .where(Assessment.student_id == student_id, Assessment.kind == "QUIZ")
        .order_by(Assessment.assessed_on, Assessment.id)
    )
    if subject_ids:
        quiz_q = quiz_q.where(Assessment.subject_id.in_(subject_ids))
    all_quizzes = db.scalars(quiz_q).all()

    quiz_by_month = defaultdict(list)
    for q in all_quizzes:
        if q.max_score > 0:
            quiz_by_month[q.assessed_on.strftime("%Y-%m")].append(float((q.score / q.max_score) * 100.0))

    quiz_monthly_means = [
        float(np.mean(quiz_by_month[m_key]))
        for m_key in sorted(quiz_by_month.keys())
        if quiz_by_month[m_key]
    ]

    if len(quiz_monthly_means) >= 2:
        recent_quiz = quiz_monthly_means[-6:]
        slope, _ = np.polyfit(np.arange(len(recent_quiz)), recent_quiz, deg=1)
        quiz_trend = float(slope)
    else:
        quiz_trend = 0.0

    return {
        "attendance_pct": round(float(np.clip(overall_att, 0.0, 100.0)), 2),
        "quiz_avg": round(float(np.clip(overall_quiz, 0.0, 100.0)), 2),
        "assignment_pct": round(float(np.clip(overall_assign, 0.0, 100.0)), 2),
        "internal_marks": round(float(np.clip(overall_internal, 0.0, 30.0)), 2),
        "practical_marks": round(float(np.clip(overall_practical, 0.0, 30.0)), 2),
        "backlogs": float(np.clip(backlogs, 0, 6)),
        "prev_sgpa": round(float(np.clip(prev_sgpa, 0.0, 10.0)), 2),
        "sgpa_delta": round(float(np.clip(sgpa_delta, -5.0, 5.0)), 2),
        "attendance_trend": round(float(np.clip(attendance_trend, -30.0, 30.0)), 2),
        "quiz_trend": round(float(np.clip(quiz_trend, -30.0, 30.0)), 2),
    }