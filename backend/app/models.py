from sqlalchemy import Column, String, Integer, Boolean, Float, DateTime, JSON
from sqlalchemy.ext.declarative import declarative_base
from datetime import datetime
import uuid

Base = declarative_base()

class Job(Base):
    __tablename__ = "jobs"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    filename = Column(String(255), nullable=False)
    file_size = Column(String(50), nullable=False)
    duration = Column(Float, nullable=False)
    format = Column(String(10), default="9:16")
    quality = Column(String(10), default="1080p")
    anti_repost_level = Column(String(5), default="V3")
    style_transfer = Column(String(50), default="None")
    subtitles_style = Column(String(50), default="TikTok Bold")
    subtitles_translate = Column(String(50), default="None")
    auto_cuts = Column(Boolean, default=True)
    audio_enhance = Column(Boolean, default=True)
    voice_over_text = Column(String, nullable=True)
    
    status = Column(String(50), default="pending")  # pending, rendering, completed, failed etc.
    progress = Column(Integer, default=0)
    
    created_at = Column(DateTime, default=datetime.utcnow)
    completed_at = Column(DateTime, nullable=True)
    
    # Store processed subtitle arrays, caption variations, and predicted scores as JSON blobs
    subtitles = Column(JSON, nullable=True)
    captions = Column(JSON, nullable=True)
    viral_score = Column(Integer, nullable=True)
    heatmap = Column(JSON, nullable=True)
    result_url = Column(String(1024), nullable=True)
    
    ip_address = Column(String(45), nullable=True)  # Used internally for anonymized rate limiting (10/h)
