FROM python:3.11-slim

WORKDIR /app

COPY ml_service/requirements.txt ./ml_service/requirements.txt
RUN pip install --no-cache-dir -r ml_service/requirements.txt

COPY ml_service/app.py ./ml_service/app.py

ENV ML_MODEL_PATH=/app/artifacts/models/student_academic_risk_model.joblib
EXPOSE 8001

HEALTHCHECK --interval=10s --timeout=5s --retries=5 \
  CMD python -c "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8001/health', timeout=3)"

CMD ["uvicorn", "ml_service.app:app", "--host", "0.0.0.0", "--port", "8001"]