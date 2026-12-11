"""
Standalone FastAPI Inference Microservice for student_academic_risk_model.joblib
Runs in an isolated scikit-learn==1.8.0 environment on port 8001.
"""

import math
import os
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Dict, List, Optional

import joblib
import pandas as pd
import sklearn
from fastapi import FastAPI, HTTPException, status
from pydantic import BaseModel, ConfigDict, Field, field_validator

PROJECT_ROOT = Path(__file__).resolve().parents[1]
DEFAULT_MODEL_PATH = (
    PROJECT_ROOT / "ml_pipeline" / "artifacts" / "models" / "student_academic_risk_model.joblib"
)
MODEL_PATH = Path(os.environ.get("ML_MODEL_PATH", str(DEFAULT_MODEL_PATH)))

EXPECTED_FEATURES: List[str] = [
    "course_load",
    "attendance_rate",
    "attendance_trend",
    "test_average",
    "recent_test_average",
    "test_score_trend",
    "quiz_average",
    "recent_quiz_average",
    "quiz_score_trend",
    "practical_average",
    "assignment_completion_rate",
    "recent_submission_rate",
    "submission_trend",
    "lms_logins_past_30_days",
    "avg_session_duration_minutes",
    "forum_participation_count",
    "video_completion_rate",
    "recent_academic_average",
    "overall_performance_trend",
]


class ModelState:
    def __init__(self) -> None:
        self.is_loaded: bool = False
        self.pipeline = None
        self.model_name: str = "unknown"
        self.feature_names: List[str] = list(EXPECTED_FEATURES)
        self.target_classes: List[str] = []
        self.load_error: Optional[str] = None

    def load(self) -> None:
        if not MODEL_PATH.exists():
            self.is_loaded = False
            self.load_error = f"Model file not found at {MODEL_PATH}"
            return

        bundle = joblib.load(MODEL_PATH)
        if not isinstance(bundle, dict) or "model" not in bundle:
            raise ValueError("Invalid model bundle format: expected dict with 'model' key.")

        self.pipeline = bundle["model"]
        self.model_name = str(bundle.get("model_name", "Logistic Regression"))
        self.feature_names = list(bundle.get("feature_names", EXPECTED_FEATURES))
        self.target_classes = [str(c) for c in bundle.get("target_classes", [])]
        self.is_loaded = True
        self.load_error = None


model_state = ModelState()


@asynccontextmanager
async def lifespan(app: FastAPI):
    try:
        model_state.load()
        if model_state.is_loaded:
            print(
                f"[OK] Loaded '{model_state.model_name}' "
                f"({len(model_state.feature_names)} features, sklearn {sklearn.__version__})"
            )
        else:
            print(f"[WARNING] {model_state.load_error}")
    except Exception as exc:
        model_state.is_loaded = False
        model_state.load_error = str(exc)
        print(f"[ERROR] Failed to load model: {exc}")
    yield


app = FastAPI(
    title="Student Academic Risk ML Inference Service",
    version="1.0.0",
    lifespan=lifespan,
)


class StudentRiskFeatures(BaseModel):
    model_config = ConfigDict(extra="forbid")

    course_load: int = Field(..., ge=1, le=20)
    attendance_rate: float = Field(..., ge=0.0, le=1.0)
    attendance_trend: float = Field(..., ge=-1.0, le=1.0)
    test_average: float = Field(..., ge=0.0, le=100.0)
    recent_test_average: float = Field(..., ge=0.0, le=100.0)
    test_score_trend: float = Field(..., ge=-100.0, le=100.0)
    quiz_average: float = Field(..., ge=0.0, le=100.0)
    recent_quiz_average: float = Field(..., ge=0.0, le=100.0)
    quiz_score_trend: float = Field(..., ge=-100.0, le=100.0)
    practical_average: float = Field(..., ge=0.0, le=100.0)
    assignment_completion_rate: float = Field(..., ge=0.0, le=1.0)
    recent_submission_rate: float = Field(..., ge=0.0, le=1.0)
    submission_trend: float = Field(..., ge=-1.0, le=1.0)
    lms_logins_past_30_days: int = Field(..., ge=0, le=1000)
    avg_session_duration_minutes: float = Field(..., ge=0.0, le=1440.0)
    forum_participation_count: int = Field(..., ge=0, le=1000)
    video_completion_rate: float = Field(..., ge=0.0, le=1.0)
    recent_academic_average: float = Field(..., ge=0.0, le=100.0)
    overall_performance_trend: float = Field(..., ge=-100.0, le=100.0)

    @field_validator("*")
    @classmethod
    def check_finite(cls, v):
        if isinstance(v, float) and not math.isfinite(v):
            raise ValueError("Value must be a finite number (NaN/Inf not allowed).")
        return v


class BatchPredictRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    records: List[StudentRiskFeatures] = Field(..., min_length=1, max_length=1000)


class SinglePredictResponse(BaseModel):
    risk_level: str
    probabilities: Dict[str, float]
    confidence: float
    model_name: str


class BatchPredictResponse(BaseModel):
    count: int
    model_name: str
    predictions: List[SinglePredictResponse]


def _format_predictions(df: pd.DataFrame) -> List[SinglePredictResponse]:
    if not model_state.is_loaded or model_state.pipeline is None:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=model_state.load_error or "ML model is not loaded.",
        )

    ordered_df = df[model_state.feature_names]
    raw_preds = model_state.pipeline.predict(ordered_df)
    raw_probs = model_state.pipeline.predict_proba(ordered_df)

    clf = model_state.pipeline.named_steps.get("model") or model_state.pipeline[-1]
    clf_classes = list(clf.classes_)

    results: List[SinglePredictResponse] = []
    for pred_val, prob_row in zip(raw_preds, raw_probs):
<<<<<<< HEAD
=======
        # Handle both string classes ('High Risk', ...) and integer-encoded classes (0, 1, 2)
>>>>>>> 30fe354d4d9d61e17c7478d8850ed92ce9151705
        if all(isinstance(c, str) for c in clf_classes):
            risk_label = str(pred_val)
            prob_map = {str(cls_name): round(float(p), 6) for cls_name, p in zip(clf_classes, prob_row)}
        else:
            pred_idx = int(pred_val)
            risk_label = (
                model_state.target_classes[pred_idx]
                if pred_idx < len(model_state.target_classes)
                else str(pred_idx)
            )
            prob_map = {}
            for cls_idx, p in zip(clf_classes, prob_row):
                idx = int(cls_idx)
                lbl = (
                    model_state.target_classes[idx]
                    if idx < len(model_state.target_classes)
                    else str(idx)
                )
                prob_map[lbl] = round(float(p), 6)

        confidence = round(max(prob_map.values()), 6) if prob_map else 0.0
        results.append(
            SinglePredictResponse(
                risk_level=risk_label,
                probabilities=prob_map,
                confidence=confidence,
                model_name=model_state.model_name,
            )
        )
    return results


@app.get("/health")
def health():
    return {
        "status": "healthy" if model_state.is_loaded else "degraded",
        "model_loaded": model_state.is_loaded,
        "model_name": model_state.model_name,
        "sklearn_version": sklearn.__version__,
        "n_features": len(model_state.feature_names),
        "feature_names": model_state.feature_names,
        "target_classes": model_state.target_classes,
        "error": model_state.load_error,
    }


@app.post("/predict", response_model=SinglePredictResponse)
def predict_single(payload: StudentRiskFeatures):
    df = pd.DataFrame([payload.model_dump()])
    return _format_predictions(df)[0]


@app.post("/predict/batch", response_model=BatchPredictResponse)
def predict_batch(payload: BatchPredictRequest):
    df = pd.DataFrame([item.model_dump() for item in payload.records])
    preds = _format_predictions(df)
    return BatchPredictResponse(
        count=len(preds),
        model_name=model_state.model_name,
        predictions=preds,
    )