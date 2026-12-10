"""
Direct Prediction Endpoints (POST /predict & POST /predict/batch).
Delegates inference to the isolated scikit-learn==1.8.0 ML microservice.
"""

from datetime import datetime, timezone
from typing import Annotated, Dict
from fastapi import APIRouter, Depends, status
from sqlalchemy import select, update
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.core.deps import get_current_user, require_roles
from app.core.roles import UserRole, STAFF_ROLES
from app.core.exceptions import AppException, ForbiddenException, NotFoundException
from app.models.user import User
from app.models.student import Student
from app.models.prediction import Prediction
from app.schemas.ml_predict import (
    PredictV2Request,
    PredictV2Response,
    BatchPredictV2Request,
    BatchPredictV2Item,
    BatchPredictV2Response,
)
from app.services.ml_client import call_ml_predict, call_ml_predict_batch

router = APIRouter(prefix="/predict", tags=["ML Direct Prediction"])

RISK_LABEL_MAP: Dict[str, str] = {
    "High Risk": "High",
    "Medium Risk": "Medium",
    "Low Risk": "Low",
    "High": "High",
    "Medium": "Medium",
    "Low": "Low",
}


def _normalize_risk(raw_label: str) -> str:
    return RISK_LABEL_MAP.get(raw_label, "Medium")


@router.post("", response_model=PredictV2Response)
def predict_single_v2(
    payload: PredictV2Request,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Session = Depends(get_db),
):
    """
    Run single-student prediction using the pre-trained 19-feature Logistic Regression model.
    Optionally persists the result to `predictions` when `save_to_db=True` (staff only).
    """
    feature_payload = payload.model_dump(exclude={"student_id", "semester", "save_to_db"})
    ml_res = call_ml_predict(feature_payload)

    raw_label = str(ml_res["risk_level"])
    norm_label = _normalize_risk(raw_label)
    probs = ml_res["probabilities"]
    confidence = float(ml_res["confidence"])
    model_name = str(ml_res["model_name"])

    saved_to_db = False
    prediction_id = None

    if payload.save_to_db:
        if current_user.role not in [UserRole.ADMIN.value, UserRole.TEACHER.value, "ADMIN", "TEACHER"]:
            raise ForbiddenException("Only faculty or administrators can persist predictions to student records.")
        if not payload.student_id:
            raise AppException(
                "student_id is required when save_to_db=True.",
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            )

        student = db.scalar(
            select(Student).where(
                (Student.student_code == payload.student_id) | (Student.roll == payload.student_id)
            )
        )
        if not student:
            raise NotFoundException(f"Student '{payload.student_id}' not found.")

        p_low = round(float(probs.get("Low Risk", 0.0)), 4)
        p_med = round(float(probs.get("Medium Risk", 0.0)), 4)
        p_high = round(float(probs.get("High Risk", 0.0)), 4)

        db.execute(
            update(Prediction)
            .where(
                Prediction.student_id == student.id,
                Prediction.semester_code == payload.semester,
                Prediction.is_latest == True,
            )
            .values(is_latest=False)
        )

        pred_record = Prediction(
            student_id=student.id,
            semester_code=payload.semester,
            model_version="lr-v2",
            risk_level=norm_label,
            p_low=p_low,
            p_medium=p_med,
            p_high=p_high,
            low_confidence=(max(p_low, p_med, p_high) < 0.45),
            features=feature_payload,
            shap=[],
            base_value=0.0,
            created_at=datetime.now(timezone.utc),
            is_latest=True,
        )
        db.add(pred_record)
        db.commit()
        db.refresh(pred_record)
        saved_to_db = True
        prediction_id = pred_record.id

    return PredictV2Response(
        risk_level=raw_label,
        normalized_risk_level=norm_label,
        probabilities=probs,
        confidence=confidence,
        model_name=model_name,
        saved_to_db=saved_to_db,
        prediction_id=prediction_id,
    )


@router.post("/batch", response_model=BatchPredictV2Response)
def predict_batch_v2(
    payload: BatchPredictV2Request,
    current_user: Annotated[User, Depends(require_roles(STAFF_ROLES))],
):
    """
    Run batch prediction for multiple 19-feature records via ml_service.
    Restricted to ADMIN and TEACHER roles.
    """
    records = [item.model_dump() for item in payload.records]
    ml_res = call_ml_predict_batch(records)

    items = [
        BatchPredictV2Item(
            risk_level=str(p["risk_level"]),
            normalized_risk_level=_normalize_risk(str(p["risk_level"])),
            probabilities=p["probabilities"],
            confidence=float(p["confidence"]),
            model_name=str(p["model_name"]),
        )
        for p in ml_res["predictions"]
    ]

    return BatchPredictV2Response(
        count=ml_res["count"],
        model_name=ml_res["model_name"],
        predictions=items,
    )