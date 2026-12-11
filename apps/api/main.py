from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from routers import ai, music, stems

app = FastAPI(title="SARGAM API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(ai.router)
app.include_router(music.router)
app.include_router(stems.router)
from routers import vocals, producer, songmaker
app.include_router(vocals.router)
app.include_router(producer.router)
app.include_router(songmaker.router)\napp.include_router(remix.router)\napp.include_router(arranger.router)\napp.include_router(generation.router)\napp.include_router(mix_doctor.router)\napp.include_router(song_doctor.router)

@app.get("/health")
def health_check():
    return {"status": "ok", "service": "sargam-api"}
