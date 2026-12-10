"""
HTTP Client Service for communicating with the isolated ML inference microservice.
Handles timeouts, connection failures, HTTP errors, and response validation.
"""

from typing import Any, Dict, List
import httpx
from fastapi import status

from app.core.config import settings
from app.core.exceptions import AppException


def _validate_single_result(data: Any) -> Dict[str, Any]:
    if not isinstance(data, dict):
        raise AppException("Invalid response type from ML service.", status_code=status.HTTP_502_BAD_GATEWAY)

    required = {"risk_level", "probabilities", "confidence", "model_name"}
    missing = required - set(data.keys())
    if missing:
        raise AppException(
            f"ML service response missing fields: {sorted(missing)}",
            status_code=status.HTTP_502_BAD_GATEWAY,
        )
    if not isinstance(data["probabilities"], dict):
        raise AppException("ML service returned invalid probabilities format.", status_code=status.HTTP_502_BAD_GATEWAY)
    return data


def check_ml_service_health() -> Dict[str, Any]:
    """Non-throwing health probe for /api/v1/health."""
    base_url = settings.ML_SERVICE_URL.rstrip("/")
    try:
        with httpx.Client(timeout=2.0) as client:
            resp = client.get(f"{base_url}/health")
        if resp.status_code == 200:
            payload = resp.json()
            return {
                "reachable": True,
                "status": payload.get("status", "unknown"),
                "model_loaded": bool(payload.get("model_loaded", False)),
                "model_name": payload.get("model_name"),
                "n_features": payload.get("n_features"),
            }
        return {"reachable": False, "status": f"http_{resp.status_code}", "model_loaded": False}
    except Exception as exc:
        return {"reachable": False, "status": "unreachable", "model_loaded": False, "error": str(exc)}


def call_ml_predict(features: Dict[str, Any]) -> Dict[str, Any]:
    """Send a single 19-feature payload to ML microservice /predict."""
    base_url = settings.ML_SERVICE_URL.rstrip("/")
    try:
        with httpx.Client(timeout=settings.ML_SERVICE_TIMEOUT_SECONDS) as client:
            resp = client.post(f"{base_url}/predict", json=features)
    except httpx.TimeoutException:
        raise AppException(
            "ML prediction service timed out.",
            status_code=status.HTTP_504_GATEWAY_TIMEOUT,
        )
    except httpx.RequestError:
        raise AppException(
            "ML prediction service is unavailable. Ensure ml_service is running on port 8001.",
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
        )

    if resp.status_code == 422:
        err_body = resp.json() if resp.headers.get("content-type", "").startswith("application/json") else {}
        raise AppException(
            str(err_body.get("detail", "Invalid ML input features.")),
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
        )
    if resp.status_code == 503:
        raise AppException("ML model is not loaded in ml_service.", status_code=status.HTTP_503_SERVICE_UNAVAILABLE)
    if resp.status_code != 200:
        raise AppException(
            f"ML service error (HTTP {resp.status_code}).",
            status_code=status.HTTP_502_BAD_GATEWAY,
        )

    return _validate_single_result(resp.json())


def call_ml_predict_batch(records: List[Dict[str, Any]]) -> Dict[str, Any]:
    """Send batch records to ML microservice /predict/batch."""
    base_url = settings.ML_SERVICE_URL.rstrip("/")
    try:
        with httpx.Client(timeout=max(settings.ML_SERVICE_TIMEOUT_SECONDS, 15.0)) as client:
            resp = client.post(f"{base_url}/predict/batch", json={"records": records})
    except httpx.TimeoutException:
        raise AppException(
            "ML batch prediction service timed out.",
            status_code=status.HTTP_504_GATEWAY_TIMEOUT,
        )
    except httpx.RequestError:
        raise AppException(
            "ML prediction service is unavailable. Ensure ml_service is running on port 8001.",
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
        )

    if resp.status_code == 422:
        err_body = resp.json() if resp.headers.get("content-type", "").startswith("application/json") else {}
        raise AppException(
            str(err_body.get("detail", "Invalid ML batch input.")),
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
        )
    if resp.status_code == 503:
        raise AppException("ML model is not loaded in ml_service.", status_code=status.HTTP_503_SERVICE_UNAVAILABLE)
    if resp.status_code != 200:
        raise AppException(
            f"ML service batch error (HTTP {resp.status_code}).",
            status_code=status.HTTP_502_BAD_GATEWAY,
        )

    data = resp.json()
    if not isinstance(data, dict) or not isinstance(data.get("predictions"), list):
        raise AppException("Invalid batch response from ML service.", status_code=status.HTTP_502_BAD_GATEWAY)

    validated_items = [_validate_single_result(item) for item in data["predictions"]]
    return {
        "count": int(data.get("count", len(validated_items))),
        "model_name": str(data.get("model_name", "Logistic Regression")),
        "predictions": validated_items,
    }