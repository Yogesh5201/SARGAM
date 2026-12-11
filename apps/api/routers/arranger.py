from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Optional, List
from services.gemini import client
from google.genai import types

router = APIRouter(prefix="/api/v1/arranger", tags=["Arranger"])

class ArrangementActionModel(BaseModel):
    type: str
    sectionId: str
    role: Optional[str] = None
    description: str

class ArrangementPlanModel(BaseModel):
    summary: str
    actions: List[ArrangementActionModel]
    warnings: List[str]

class ArrangeRequest(BaseModel):
    command: str
    projectContext: str

@router.post("/plan", response_model=ArrangementPlanModel)
def create_plan(req: ArrangeRequest):
    try:
        sys_prompt = f"""
You are the SARGAM AI Arranger. Analyze the user's command and current project context.
Project Context: {req.projectContext}
Command: '{req.command}'

Output a structured ArrangementPlan containing actions ('add_track', 'remove_clips', 'add_transition') to accomplish the goal.
Include arrangement warnings if necessary.
"""
        response = client.models.generate_content(
            model='gemini-2.5-flash',
            contents=sys_prompt,
            config=types.GenerateContentConfig(
                response_mime_type="application/json",
                response_schema=ArrangementPlanModel,
                temperature=0.2
            ),
        )
        return ArrangementPlanModel.model_validate_json(response.text)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
