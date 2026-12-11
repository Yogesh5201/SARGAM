from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Optional, List
from services.gemini import client
from google.genai import types

router = APIRouter(prefix="/api/v1/generation", tags=["Generation"])

class SongBlueprintModel(BaseModel):
    genre: str
    mood: str
    theme: str
    bpm: int
    key: str
    structure: List[str]
    instrumentation: List[str]
    energyCurve: str
    productionNotes: str

class BlueprintRequest(BaseModel):
    prompt: str

@router.post("/blueprint", response_model=SongBlueprintModel)
def create_blueprint(req: BlueprintRequest):
    try:
        sys_prompt = f"""
You are the SARGAM Music Intelligence Layer. Translate the user's prompt into a strict SongBlueprint.
Prompt: '{req.prompt}'

Normalize vague prompts into concrete musical terms (e.g. "Sad song" -> Cinematic Pop, 70 BPM, Piano/Strings).
Do not output raw audio, just the blueprint JSON.
"""
        response = client.models.generate_content(
            model='gemini-2.5-flash',
            contents=sys_prompt,
            config=types.GenerateContentConfig(
                response_mime_type="application/json",
                response_schema=SongBlueprintModel,
                temperature=0.7
            ),
        )
        return SongBlueprintModel.model_validate_json(response.text)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
