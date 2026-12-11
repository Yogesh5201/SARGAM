from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from models.schemas import StemSeparationJob
from services.stem_provider import stem_registry

router = APIRouter(prefix="/api/v1/stems", tags=["Stem Separation"])

class SeparateRequest(BaseModel):
    inputAsset: str

@router.post("/separate", response_model=StemSeparationJob)
def separate_stems(req: SeparateRequest):
    return stem_registry.start_separation(req.inputAsset)

@router.get("/{job_id}", response_model=StemSeparationJob)
def get_job_status(job_id: str):
    job = stem_registry.get_job(job_id)
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    return job

@router.post("/{job_id}/cancel")
def cancel_job(job_id: str):
    stem_registry.cancel_job(job_id)
    return {"status": "cancelled"}
