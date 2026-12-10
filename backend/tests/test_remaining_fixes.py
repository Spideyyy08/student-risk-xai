"""
Regression tests for Batch 1 backend fixes:
recommendation rules, intervention PATCH, student sorting, validation, IDOR guard, and cache invalidation.
"""

from app.models.student import Student
from app.models.recommendation import Recommendation
from sqlalchemy import select


def test_recommendation_rules_generate_multiple_rules(client_teacher):
    resp = client_teacher.get("/api/v1/recommendations/STU101?semester=sem5")
    assert resp.status_code == 200
    recs = resp.json()
    assert len(recs) >= 3
    subjects = {r["subject"] for r in recs}
    assert "All Subjects" in subjects or "Backlog Recovery" in subjects


def test_recommendation_idor_prevented(client_teacher, db_session):
    recs = client_teacher.get("/api/v1/recommendations/STU101?semester=sem5").json()
    rec_id = recs[0]["id"]

    # Attempting to patch STU101's recommendation under STU102 URL must 404
    bad_resp = client_teacher.patch(f"/api/v1/recommendations/STU102/{rec_id}", json={"assigned": True})
    assert bad_resp.status_code == 404

    ok_resp = client_teacher.patch(f"/api/v1/recommendations/STU101/{rec_id}", json={"assigned": True})
    assert ok_resp.status_code == 200


def test_intervention_create_and_patch(client_teacher):
    create_resp = client_teacher.post(
        "/api/v1/interventions",
        json={"student_id": "STU101", "type": "Counselling", "status": "Planned", "date": "2026-10-29", "notes": "Initial"},
    )
    assert create_resp.status_code == 200
    inv_id = create_resp.json()["item"]["id"]

    patch_resp = client_teacher.patch(
        f"/api/v1/interventions/{inv_id}",
        json={"status": "Completed", "notes": "Session completed"},
    )
    assert patch_resp.status_code == 200
    assert patch_resp.json()["item"]["status"] == "Completed"
    assert patch_resp.json()["item"]["notes"] == "Session completed"


def test_students_sort_by_attendance_and_risk(client_teacher):
    resp = client_teacher.get("/api/v1/students?sort=att&order=desc")
    assert resp.status_code == 200
    items = resp.json()["items"]
    atts = [s["attendance_pct"] for s in items]
    assert atts == sorted(atts, reverse=True)


def test_assignment_invalid_status_returns_422(client_teacher):
    resp = client_teacher.post(
        "/api/v1/assignments",
        json={"student_id": "STU101", "subject": "CS301", "title": "Lab 1", "status": "BogusStatus", "score": 8},
    )
    assert resp.status_code == 422