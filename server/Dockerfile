# syntax=docker/dockerfile:1

# A single-stage Python image. FastAPI is just Python, so there's no separate
# "build" output to copy around like the frontend's nginx image — we install
# deps and run uvicorn directly.
FROM python:3.12-slim

# Don't buffer stdout/stderr (so logs show up immediately in `kubectl logs`),
# and don't write .pyc files into the image.
ENV PYTHONUNBUFFERED=1 \
    PYTHONDONTWRITEBYTECODE=1

WORKDIR /app

# Copy only requirements first so Docker caches the pip install layer as long as
# dependencies don't change (faster rebuilds).
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Now the app code (main.py, auth.py). .dockerignore keeps .env/.venv out.
COPY . .

# uvicorn listens on 8000 inside the container.
EXPOSE 8000

# main:app  → the `app` object in main.py. --host 0.0.0.0 so it's reachable from
# outside the container (localhost-only would be invisible to k8s).
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]
