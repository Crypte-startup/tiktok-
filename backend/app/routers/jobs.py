from fastapi import APIRouter, HTTPException, Depends, Request
from pydantic import BaseModel
from typing import Optional, List, Dict, Any
from sse_starlette.sse import EventSourceResponse
import uuid
import json
import time

router = APIRouter()

# Schema for creating jobs anonymement
class JobCreateReq(BaseModel):
    filename: str
    file_size: str
    duration: float
    format: str = "9:16"
    quality: str = "1080p"
    anti_repost_level: str = "V3"
    style_transfer: str = "None"
    subtitles_style: str = "TikTok Bold"
    subtitles_translate: str = "None"
    auto_cuts: bool = True
    audio_enhance: bool = True
    voice_over_text: Optional[str] = None

# Simulated DB + Rate limiting state for production backend reference
GLOBAL_RATE_LIMITS: Dict[str, List[float]] = {}

def check_rate_limit(ip: str):
    """Simple sliding window rate limiter: max 10 creations/hour per IP"""
    now = time.time()
    one_hour_ago = now - 3600
    if ip not in GLOBAL_RATE_LIMITS:
        GLOBAL_RATE_LIMITS[ip] = []
    
    # filter older than 1 hour
    GLOBAL_RATE_LIMITS[ip] = [t for t in GLOBAL_RATE_LIMITS[ip] if t > one_hour_ago]
    
    if len(GLOBAL_RATE_LIMITS[ip]) >= 10:
        return False
    GLOBAL_RATE_LIMITS[ip].append(now)
    return True

@router.post("/jobs/create")
async def create_job(req: JobCreateReq, request: Request):
    client_ip = request.client.host if request.client else "unknown"
    
    if not check_rate_limit(client_ip):
        raise HTTPException(status_code=429, detail="Limite de taux dépassée (Max 10 lancements d'IA par heure).")
        
    job_id = f"sat_{uuid.uuid4().hex[:12]}"
    # In full production context, you would write this to RDS and push to Celery:
    # celery_app.send_task("worker.pipeline", args=[job_id, req.dict()])
    
    return {
        "success": True,
        "jobId": job_id,
        "message": "Enregistré anonymement. Pipeline poussé au worker Celery."
    }

@router.get("/jobs/status/{job_id}")
async def get_job_status(job_id: str):
    # Simulated fetch or real database query:
    # db.query(Job).filter(Job.id == job_id).first()
    return {
        "id": job_id,
        "status": "completed",
        "progress": 100,
        "viral_score": 94,
        "captions": [
            "Cette astuce anti-repost va sauver ton compte !",
            "Voici comment déjouer le hachage de TikTok."
        ],
        "subtitles": [
            {"id": 1, "start": 0.0, "end": 2.5, "text": "Bienvenue sur Satanizer Web"}
        ]
    }

# Sever-Sent Events (SSE) router for live tracking without polling
@router.get("/jobs/stream/{job_id}")
async def stream_job_updates(job_id: str):
    async def event_generator():
        steps = [
            "extracting_audio",
            "whisper_transcription",
            "anti_repost_v1",
            "anti_repost_v2",
            "anti_repost_v3",
            "style_rendering",
            "audio_mixing",
            "rendering",
            "completed"
        ]
        
        for index, status in enumerate(steps):
            yield {
                "event": "update",
                "id": str(index),
                "data": json.dumps({
                    "jobId": job_id,
                    "status": status,
                    "progress": int((index + 1) / len(steps) * 100)
                })
            }
            time.sleep(1.5) # Simulate time spent
            
    return EventSourceResponse(event_generator())
