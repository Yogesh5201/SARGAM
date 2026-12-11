from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import List, Optional
from services.gemini import client
from google.genai import types

router = APIRouter(prefix="/api/v1/producer", tags=["Producer"])

class ProducerAction(BaseModel):
    type: str
    trackId: str
    value: Optional[float] = None
    reason: str

class ProducerPlan(BaseModel):
    actions: List[ProducerAction]
    confidence: float
    explanation: str

class ProducerChatRequest(BaseModel):
    prompt: str
    context: dict

@router.post("/chat", response_model=ProducerPlan)
def chat_with_producer(req: ProducerChatRequest):
    try:
        sys_prompt = f"""
You are the SARGAM AI Music Producer.
Analyze the user's request and the project context to suggest structural, mixing, or arrangement changes.
Return a STRICT structured JSON object representing the ProducerPlan.

Valid Action Types: 'change_gain', 'change_pan', 'mute_track', 'add_harmony', 'add_double'.

Project Context:
{req.context}

User Prompt: {req.prompt}
"""
        response = client.models.generate_content(
            model='gemini-2.5-flash',
            contents=sys_prompt,
            config=types.GenerateContentConfig(
                response_mime_type="application/json",
                response_schema=ProducerPlan,
                temperature=0.4
            ),
        )
        return ProducerPlan.model_validate_json(response.text)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
