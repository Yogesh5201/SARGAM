import time
import uuid
import asyncio
from typing import Dict
from models.schemas import StemSeparationJob
from datetime import datetime

class StemProviderRegistry:
    def __init__(self):
        self.jobs: Dict[str, StemSeparationJob] = {}

    async def separate_mock(self, job_id: str):
        # Simulate queuing
        await asyncio.sleep(1)
        if job_id in self.jobs and self.jobs[job_id].status == "cancelled": return
        
        self.jobs[job_id].status = "processing"
        
        # Simulate progress
        for i in range(1, 6):
            if job_id in self.jobs and self.jobs[job_id].status == "cancelled": return
            self.jobs[job_id].progress = i * 20
            await asyncio.sleep(1)
            
        # Simulate completion
        if job_id in self.jobs and self.jobs[job_id].status != "cancelled":
            self.jobs[job_id].status = "completed"
            # Return same audio file for all 4 stems as a mock
            url = "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3"
            self.jobs[job_id].outputs = {
                "vocals": url,
                "drums": url,
                "bass": url,
                "other": url
            }

    def start_separation(self, input_asset: str) -> StemSeparationJob:
        job_id = str(uuid.uuid4())
        job = StemSeparationJob(
            id=job_id,
            status="queued",
            progress=0,
            provider="mock-spleeter",
            inputAsset=input_asset,
            createdAt=datetime.utcnow().isoformat()
        )
        self.jobs[job_id] = job
        asyncio.create_task(self.separate_mock(job_id))
        return job

    def get_job(self, job_id: str) -> StemSeparationJob:
        return self.jobs.get(job_id)

    def cancel_job(self, job_id: str):
        if job_id in self.jobs:
            self.jobs[job_id].status = "cancelled"

stem_registry = StemProviderRegistry()
