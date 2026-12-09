# Lightweight official Python image for Google Cloud Run
FROM python:3.11-slim

# Keep Python output unbuffered for Cloud Run logs and avoid .pyc files
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PORT=8080 \
    HOST=0.0.0.0

WORKDIR /app

# Copy only the required runtime files (never .env)
COPY server.py index.html styles.css script.js ./

# Run as a non-root user for security
RUN adduser --disabled-password --gecos "" appuser && chown -R appuser:appuser /app
USER appuser

EXPOSE 8080

CMD ["python", "server.py"]
