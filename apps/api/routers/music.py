from fastapi import APIRouter, HTTPException
from models.schemas import GenerateMusicRequest, GenerationJob
from services.music_provider import registry

router = APIRouter(prefix="/api/v1/music", tags=["Music Generation"])

@router.post("/generate", response_model=GenerationJob)
def generate_music(req: GenerateMusicRequest):
    return registry.start_generation(req)

@router.get("/generate/{job_id}", response_model=GenerationJob)
def get_job_status(job_id: str):
    job = registry.get_job(job_id)
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    return job

@router.post("/generate/{job_id}/cancel")
def cancel_job(job_id: str):
    registry.cancel_job(job_id)
    return {"status": "cancelled"}
