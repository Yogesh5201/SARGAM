from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import List, Optional
from services.gemini import client
from google.genai import types

router = APIRouter(prefix="/api/v1/song-doctor", tags=["SongDoctor"])

class ArrangementSuggestionModel(BaseModel):
    section: str
    action: str
    reason: str

class SongDoctorResponse(BaseModel):
    analysis: str
    suggestions: List[ArrangementSuggestionModel]

class SongDoctorRequest(BaseModel):
    question: str
    projectContext: str
    analysisReport: str

@router.post("/ask", response_model=SongDoctorResponse)
def ask_doctor(req: SongDoctorRequest):
    try:
        sys_prompt = f"""
You are the SARGAM AI Song Doctor (Arrangement). You receive questions about pacing, energy, and arrangement flow.
Project Context: {req.projectContext}
Song Analysis: {req.analysisReport}
Question: '{req.question}'

Output a helpful analysis string and an array of ArrangementSuggestions (action must describe a musical addition or subtraction, e.g. "Add hi-hats", "Mute bass").
"""
        response = client.models.generate_content(
            model='gemini-2.5-flash',
            contents=sys_prompt,
            config=types.GenerateContentConfig(
                response_mime_type="application/json",
                response_schema=SongDoctorResponse,
                temperature=0.4
            ),
        )
        return SongDoctorResponse.model_validate_json(response.text)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
