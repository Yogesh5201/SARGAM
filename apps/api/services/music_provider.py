import time
import uuid
import asyncio
from typing import Dict
from models.schemas import GenerationJob, GenerateMusicRequest
from datetime import datetime

class MusicProviderRegistry:
    def __init__(self):
        self.jobs: Dict[str, GenerationJob] = {}

    async def generate_mock(self, job_id: str):
        # Simulate queuing
        await asyncio.sleep(2)
        if job_id in self.jobs and self.jobs[job_id].status == "cancelled": return
        
        self.jobs[job_id].status = "processing"
        
        # Simulate progress
        for i in range(1, 11):
            if job_id in self.jobs and self.jobs[job_id].status == "cancelled": return
            self.jobs[job_id].progress = i * 10
            await asyncio.sleep(1)
            
        # Simulate completion
        if job_id in self.jobs and self.jobs[job_id].status != "cancelled":
            self.jobs[job_id].status = "completed"
            self.jobs[job_id].outputs = ["https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3"]

    def start_generation(self, req: GenerateMusicRequest) -> GenerationJob:
        job_id = str(uuid.uuid4())
        job = GenerationJob(
            id=job_id,
            status="queued",
            progress=0,
            provider="mock-provider",
            createdAt=datetime.utcnow().isoformat()
        )
        self.jobs[job_id] = job
        # Fire background task
        asyncio.create_task(self.generate_mock(job_id))
        return job

    def get_job(self, job_id: str) -> GenerationJob:
        return self.jobs.get(job_id)

    def cancel_job(self, job_id: str):
        if job_id in self.jobs:
            self.jobs[job_id].status = "cancelled"

registry = MusicProviderRegistry()
