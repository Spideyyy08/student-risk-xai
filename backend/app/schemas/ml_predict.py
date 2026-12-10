"""
Schemas for Pre-Trained Logistic Regression (v2, 19-feature) Prediction Endpoints.
"""

import math
from typing import Dict, List, Optional
from pydantic import BaseModel, ConfigDict, Field, field_validator


class StudentRiskFeaturesV2(BaseModel):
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


class PredictV2Request(StudentRiskFeaturesV2):
    student_id: Optional[str] = None
    semester: str = "sem5"
    save_to_db: bool = False


class PredictV2Response(BaseModel):
    risk_level: str
    normalized_risk_level: str
    probabilities: Dict[str, float]
    confidence: float
    model_name: str
    saved_to_db: bool = False
    prediction_id: Optional[int] = None


class BatchPredictV2Request(BaseModel):
    model_config = ConfigDict(extra="forbid")
    records: List[StudentRiskFeaturesV2] = Field(..., min_length=1, max_length=1000)


class BatchPredictV2Item(BaseModel):
    risk_level: str
    normalized_risk_level: str
    probabilities: Dict[str, float]
    confidence: float
    model_name: str


class BatchPredictV2Response(BaseModel):
    count: int
    model_name: str
    predictions: List[BatchPredictV2Item]