FROM nvidia/cuda:11.8.0-runtime-ubuntu22.04

# Avoid prompt questions
ENV DEBIAN_FRONTEND=noninteractive

WORKDIR /app

# Install python and ffmpeg cuda drivers
RUN apt-get update && apt-get install -y \
    python3-pip \
    python3-dev \
    ffmpeg \
    git \
    curl \
    && rm -rf /var/lib/apt/lists/*

RUN ln -s /usr/bin/python3 /usr/bin/python

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Download base whisper models / cache weights
RUN python -c "import whisper; whisper.load_model('base')"

COPY . .

CMD ["celery", "-A", "tasks.celery_app", "worker", "--loglevel=info", "-c", "1"]
