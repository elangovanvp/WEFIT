# WEFIT in one small image. Build it from this folder:
#   docker build -t wefit .
#   docker run --rm -p 8080:8080 --env-file .env wefit     (then open http://localhost:8080)
FROM python:3.13-slim

# The daily limits and the daily new lines start again at midnight in India.
ENV TZ=Asia/Kolkata PYTHONUNBUFFERED=1 PYTHONDONTWRITEBYTECODE=1
WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# .dockerignore lets only these three folders in. The key never comes in here, it is given when the server starts.
COPY server server
COPY web web
COPY --chown=10001:10001 clips clips

# A normal user. It can save new voice clips and nothing else.
USER 10001:10001

EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s \
  CMD ["python", "-c", "import os, urllib.request as u; u.urlopen(f\"http://127.0.0.1:{os.environ.get('PORT') or 8080}/api/health\", timeout=4)"]

# Listens on $PORT when the host sets one, else on 8080.
CMD ["python", "-m", "server.main"]
