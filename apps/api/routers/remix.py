from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Optional, List
from services.gemini import client
from google.genai import types

router = APIRouter(prefix="/api/v1/remix", tags=["Remix"])

class GenerationRegionModel(BaseModel):
    scope: str
    startTime: float
    endTime: float
    trackIds: Optional[List[str]] = None

class PreservationMaskModel(BaseModel):
    vocals: str
    drums: str
    bass: str
    chords: str
    melody: str
    lyrics: str

class RemixCommandResponse(BaseModel):
    region: GenerationRegionModel
    mask: PreservationMaskModel
    prompt: str
    styleStrength: int

class RemixRequest(BaseModel):
    command: str
    contextDuration: float

@router.post("/parse", response_model=RemixCommandResponse)
def parse_command(req: RemixRequest):
    try:
        sys_prompt = f"""
You are the SARGAM Remix AI. Parse the user's natural language command into a structured InpaintingRequest.
The song duration is {req.contextDuration}s.
Command: '{req.command}'

Map the intent to a PreservationMask (LOCKED or REGENERATE).
If they say "change the drums", drums=REGENERATE, everything else=LOCKED.
Return the structured JSON.
"""
        response = client.models.generate_content(
            model='gemini-2.5-flash',
            contents=sys_prompt,
            config=types.GenerateContentConfig(
                response_mime_type="application/json",
                response_schema=RemixCommandResponse,
                temperature=0.1
            ),
        )
        return RemixCommandResponse.model_validate_json(response.text)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
