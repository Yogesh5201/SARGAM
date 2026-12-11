from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import List, Optional
from services.gemini import client
from google.genai import types

router = APIRouter(prefix="/api/v1/songmaker", tags=["Songmaker"])

class SongBrief(BaseModel):
    genre: str
    mood: str
    tempo: int
    key: str
    language: str
    vocalDirection: str

class LyricSection(BaseModel):
    id: str
    type: str
    text: str
    isLocked: bool = False

class SongmakerRequest(BaseModel):
    prompt: str
    existingBrief: Optional[SongBrief] = None
    existingLyrics: Optional[List[LyricSection]] = None

@router.post("/brief", response_model=SongBrief)
def generate_brief(req: SongmakerRequest):
    try:
        sys_prompt = f"""
You are the SARGAM Songmaker AI. Convert this user prompt into a structured SongBrief.
Prompt: '{req.prompt}'
"""
        response = client.models.generate_content(
            model='gemini-2.5-flash',
            contents=sys_prompt,
            config=types.GenerateContentConfig(
                response_mime_type="application/json",
                response_schema=SongBrief,
                temperature=0.3
            ),
        )
        return SongBrief.model_validate_json(response.text)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

class LyricsResponse(BaseModel):
    sections: List[LyricSection]

@router.post("/lyrics", response_model=LyricsResponse)
def generate_lyrics(req: SongmakerRequest):
    try:
        locked_text = ""
        if req.existingLyrics:
            for sec in req.existingLyrics:
                if sec.isLocked:
                    locked_text += f"\nLOCKED [{sec.type}]: {sec.text}\n"

        sys_prompt = f"""
Write song lyrics based on the prompt: '{req.prompt}'.
You MUST strictly preserve any locked sections below. DO NOT alter their text.
{locked_text}
Return a structured array of LyricSection.
"""
        response = client.models.generate_content(
            model='gemini-2.5-flash',
            contents=sys_prompt,
            config=types.GenerateContentConfig(
                response_mime_type="application/json",
                response_schema=LyricsResponse,
                temperature=0.7
            ),
        )
        return LyricsResponse.model_validate_json(response.text)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
