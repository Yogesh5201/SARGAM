from fastapi import APIRouter, HTTPException
from models.schemas import SongIdeaRequest, SongConcept, Lyrics, SongStructure, RefineRequest
from services.gemini import generate_concept, generate_lyrics, generate_structure, refine_lyrics

router = APIRouter(prefix="/api/v1/ai/song", tags=["AI Songmaker"])

@router.post("/concept", response_model=SongConcept)
def create_concept(req: SongIdeaRequest):
    try:
        return generate_concept(req.idea)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/lyrics", response_model=Lyrics)
def create_lyrics(concept: SongConcept):
    try:
        return generate_lyrics(concept)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/structure", response_model=SongStructure)
def create_structure(concept: SongConcept):
    try:
        return generate_structure(concept)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/refine")
def refine_lyric_section(req: RefineRequest):
    try:
        new_text = refine_lyrics(req.instruction, req.section.text, req.concept.theme)
        return {"text": new_text}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

from models.schemas import MusicGenerationRequest, Melody, ChordProgression
from services.gemini import generate_melody, generate_chords

@router.post("/melody", response_model=Melody)
def create_melody(req: MusicGenerationRequest):
    try:
        return generate_melody(req.prompt, req.key, req.bpm, req.ppq)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/chords", response_model=ChordProgression)
def create_chords(req: MusicGenerationRequest):
    try:
        return generate_chords(req.prompt, req.key)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

from models.schemas import VocalRecommendationRequest, VocalRecommendation
from services.gemini import generate_vocal_chain

@router.post("/vocal-chain", response_model=VocalRecommendation)
def create_vocal_chain(req: VocalRecommendationRequest):
    try:
        return generate_vocal_chain(req.prompt)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
