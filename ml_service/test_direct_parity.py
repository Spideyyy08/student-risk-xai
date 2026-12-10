"""
Offline + HTTP Parity Test for ml_service.
Compares direct joblib model predictions against ml_service API responses.
"""

import json
import urllib.request
from pathlib import Path

import joblib
import pandas as pd

PROJECT_ROOT = Path(__file__).resolve().parents[1]
MODEL_PATH = PROJECT_ROOT / "ml_pipeline" / "artifacts" / "models" / "student_academic_risk_model.joblib"
DATA_PATH = PROJECT_ROOT / "data" / "synthetic" / "student_academic_risk_dataset_v2.csv"
ML_URL = "http://127.0.0.1:8001"


def post_json(url: str, body: dict) -> dict:
    data = json.dumps(body).encode("utf-8")
    req = urllib.request.Request(
        url,
        data=data,
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=5) as resp:
        return json.loads(resp.read().decode("utf-8"))


def main():
    bundle = joblib.load(MODEL_PATH)
    pipeline = bundle["model"]
    features = list(bundle["feature_names"])
    clf = pipeline.named_steps["model"]
    print("Direct clf.classes_:", list(clf.classes_))

    df = pd.read_csv(DATA_PATH).head(5)
    X = df[features]

    direct_preds = pipeline.predict(X)
    direct_probs = pipeline.predict_proba(X)

    # 1. Test /health
    with urllib.request.urlopen(f"{ML_URL}/health", timeout=5) as resp:
        health = json.loads(resp.read().decode("utf-8"))
    assert health["model_loaded"] is True, f"Health check failed: {health}"
    print("[PASS] GET /health:", health["status"], "|", health["model_name"])

    # 2. Test /predict row-by-row parity
    for idx in range(len(X)):
        row_dict = X.iloc[idx].to_dict()
        api_res = post_json(f"{ML_URL}/predict", row_dict)

        assert api_res["risk_level"] == str(direct_preds[idx]), (
            f"Row {idx} mismatch: API={api_res['risk_level']} vs Direct={direct_preds[idx]}"
        )
        for cls_name, direct_p in zip(clf.classes_, direct_probs[idx]):
            api_p = api_res["probabilities"][str(cls_name)]
            assert abs(api_p - float(direct_p)) < 1e-5, (
                f"Row {idx} prob mismatch for {cls_name}: API={api_p} vs Direct={direct_p}"
            )
        print(
            f"[PASS] Row {idx} ({df.iloc[idx]['student_id']}): "
            f"True={df.iloc[idx]['risk_level']} | Predicted={api_res['risk_level']} "
            f"(conf={api_res['confidence']:.4f})"
        )

    # 3. Test /predict/batch parity
    batch_res = post_json(f"{ML_URL}/predict/batch", {"records": X.to_dict(orient="records")})
    assert batch_res["count"] == len(X)
    for idx, item in enumerate(batch_res["predictions"]):
        assert item["risk_level"] == str(direct_preds[idx])
    print(f"[PASS] POST /predict/batch: {batch_res['count']}/{len(X)} matched direct model.")


if __name__ == "__main__":
    main()