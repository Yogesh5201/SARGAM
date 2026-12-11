from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import List, Optional
from services.gemini import client
from google.genai import types

router = APIRouter(prefix="/api/v1/mix-doctor", tags=["MixDoctor"])

class MixSuggestionModel(BaseModel):
    trackId: str
    parameter: str
    adjustmentValue: float
    reason: str

class MixDoctorResponse(BaseModel):
    analysis: str
    suggestions: List[MixSuggestionModel]

class MixDoctorRequest(BaseModel):
    question: str
    projectContext: str
    mixReport: str

@router.post("/ask", response_model=MixDoctorResponse)
def ask_doctor(req: MixDoctorRequest):
    try:
        sys_prompt = f"""
You are the SARGAM AI Mix Doctor. You receive questions about a mix, and use the project context and analysis report to suggest structured DSP parameter changes.
Project Context: {req.projectContext}
Mix Report: {req.mixReport}
Question: '{req.question}'

Output a helpful analysis string and an array of MixSuggestions (parameter must be one of 'volume', 'pan', 'eq_high', 'eq_mid', 'eq_low', 'compression').
"""
        response = client.models.generate_content(
            model='gemini-2.5-flash',
            contents=sys_prompt,
            config=types.GenerateContentConfig(
                response_mime_type="application/json",
                response_schema=MixDoctorResponse,
                temperature=0.2
            ),
        )
        return MixDoctorResponse.model_validate_json(response.text)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
