from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from services.gemini import client
from google.genai import types

router = APIRouter(prefix="/api/v1/vocals", tags=["Vocals"])

class DirectionRequest(BaseModel):
    prompt: str

class VocalDirection(BaseModel):
    emotion: str
    intensity: int
    delivery: str

@router.post("/direction", response_model=VocalDirection)
def get_vocal_direction(req: DirectionRequest):
    try:
        prompt = f"""
Convert this free-text vocal direction into a structured parameter set for a singing generation model.
Prompt: '{req.prompt}'

Valid emotions: calm, sad, happy, romantic, angry, powerful, intimate, dramatic, hopeful.
Intensity: 0 to 100.
Delivery: soft, breathy, clean, powerful, conversational, dramatic, airy.
"""
        response = client.models.generate_content(
            model='gemini-2.5-flash',
            contents=prompt,
            config=types.GenerateContentConfig(
                response_mime_type="application/json",
                response_schema=VocalDirection,
                temperature=0.3
            ),
        )
        return VocalDirection.model_validate_json(response.text)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
