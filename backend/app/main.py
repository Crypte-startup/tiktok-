from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.routers import jobs
import uvicorn

app = FastAPI(
    title="SATANIZER-WEB API",
    description="Production-ready FastAPI backend for anonymous AI anti-repost and virality processing.",
    version="1.0.0"
)

# Set CORS origins
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Load Routers
app.include_router(jobs.router, prefix="/api", tags=["Jobs"])

@app.get("/")
def read_root():
    return {
        "status": "online",
        "service": "Satanizer Web API Node",
        "anonymity_mode": "strict (zero account, zero logs)"
    }

if __name__ == "__main__":
    uvicorn.run("app.main:app", host="0.0.0.0", port=8000, reload=True)
