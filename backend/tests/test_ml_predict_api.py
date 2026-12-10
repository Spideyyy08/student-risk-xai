"""
Tests for /api/v1/predict, /api/v1/predict/batch, validation, RBAC, DB persistence, and ML service errors.
"""

from sqlalchemy import select
from app.core.exceptions import AppException
from app.models.prediction import Prediction
from app.models.student import Student


SAMPLE_V2_PAYLOAD = {
    "course_load": 7,
    "attendance_rate": 0.2093,
    "attendance_trend": 0.3565,
    "test_average": 36.65,
    "recent_test_average": 40.3,
    "test_score_trend": 10.93,
    "quiz_average": 34.57,
    "recent_quiz_average": 32.49,
    "quiz_score_trend": -4.16,
    "practical_average": 50.45,
    "assignment_completion_rate": 0.0,
    "recent_submission_rate": 0.0,
    "submission_trend": 0.0,
    "lms_logins_past_30_days": 9,
    "avg_session_duration_minutes": 30.0,
    "forum_participation_count": 2,
    "video_completion_rate": 0.0433,
    "recent_academic_average": 42.82,
    "overall_performance_trend": 7.48,
}


def test_predict_requires_auth(client):
    resp = client.post("/api/v1/predict", json=SAMPLE_V2_PAYLOAD)
    assert resp.status_code == 401


def test_predict_single_and_save_to_db(client_teacher, db_session, monkeypatch):
    def fake_call(features):
        assert len(features) == 19
        return {
            "risk_level": "High Risk",
            "probabilities": {"High Risk": 0.99, "Low Risk": 0.0, "Medium Risk": 0.01},
            "confidence": 0.99,
            "model_name": "Logistic Regression",
        }

    monkeypatch.setattr("app.api.v1.endpoints.predict.call_ml_predict", fake_call)

    payload = {**SAMPLE_V2_PAYLOAD, "save_to_db": True, "student_id": "STU101", "semester": "sem5"}
    resp = client_teacher.post("/api/v1/predict", json=payload)
    assert resp.status_code == 200
    data = resp.json()
    assert data["risk_level"] == "High Risk"
    assert data["normalized_risk_level"] == "High"
    assert data["saved_to_db"] is True
    assert data["prediction_id"] is not None

    st = db_session.scalar(select(Student).where(Student.student_code == "STU101"))
    latest = db_session.scalar(
        select(Prediction).where(
            Prediction.student_id == st.id,
            Prediction.semester_code == "sem5",
            Prediction.is_latest == True,
        )
    )
    assert latest is not None
    assert latest.model_version == "lr-v2"
    assert latest.risk_level == "High"


def test_student_cannot_save_to_db_or_run_batch(client_student, monkeypatch):
    monkeypatch.setattr(
        "app.api.v1.endpoints.predict.call_ml_predict",
        lambda _: {
            "risk_level": "Low Risk",
            "probabilities": {"High Risk": 0.01, "Low Risk": 0.95, "Medium Risk": 0.04},
            "confidence": 0.95,
            "model_name": "Logistic Regression",
        },
    )

    # Standalone prediction is allowed for student
    ok_resp = client_student.post("/api/v1/predict", json=SAMPLE_V2_PAYLOAD)
    assert ok_resp.status_code == 200

    # Persisting to DB is forbidden for student
    forbid_save = client_student.post(
        "/api/v1/predict",
        json={**SAMPLE_V2_PAYLOAD, "save_to_db": True, "student_id": "STU101"},
    )
    assert forbid_save.status_code == 403

    # Batch endpoint is forbidden for student
    forbid_batch = client_student.post("/api/v1/predict/batch", json={"records": [SAMPLE_V2_PAYLOAD]})
    assert forbid_batch.status_code == 403


def test_predict_missing_and_invalid_features(client_teacher):
    # Missing required feature
    missing = dict(SAMPLE_V2_PAYLOAD)
    del missing["attendance_rate"]
    resp1 = client_teacher.post("/api/v1/predict", json=missing)
    assert resp1.status_code == 422
    assert isinstance(resp1.json()["detail"], str)

    # Out-of-bounds value
    invalid = dict(SAMPLE_V2_PAYLOAD)
    invalid["attendance_rate"] = 1.5
    resp2 = client_teacher.post("/api/v1/predict", json=invalid)
    assert resp2.status_code == 422
    assert isinstance(resp2.json()["detail"], str)


def test_predict_handles_ml_service_unavailable(client_teacher, monkeypatch):
    def raise_unavailable(_):
        raise AppException("ML prediction service is unavailable.", status_code=503)

    monkeypatch.setattr("app.api.v1.endpoints.predict.call_ml_predict", raise_unavailable)
    resp = client_teacher.post("/api/v1/predict", json=SAMPLE_V2_PAYLOAD)
    assert resp.status_code == 503
    assert "unavailable" in resp.json()["detail"].lower()


def test_predict_batch_success_and_empty_rejected(client_teacher, monkeypatch):
    monkeypatch.setattr(
        "app.api.v1.endpoints.predict.call_ml_predict_batch",
        lambda recs: {
            "count": len(recs),
            "model_name": "Logistic Regression",
            "predictions": [
                {
                    "risk_level": "Medium Risk",
                    "probabilities": {"High Risk": 0.1, "Low Risk": 0.1, "Medium Risk": 0.8},
                    "confidence": 0.8,
                    "model_name": "Logistic Regression",
                }
                for _ in recs
            ],
        },
    )

    resp = client_teacher.post("/api/v1/predict/batch", json={"records": [SAMPLE_V2_PAYLOAD, SAMPLE_V2_PAYLOAD]})
    assert resp.status_code == 200
    assert resp.json()["count"] == 2

    empty_resp = client_teacher.post("/api/v1/predict/batch", json={"records": []})
    assert empty_resp.status_code == 422