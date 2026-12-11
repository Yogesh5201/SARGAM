from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Union
import uuid

class SongIdeaRequest(BaseModel):
    idea: str

class SongConcept(BaseModel):
    title: str
    genre: str
    mood: str
    theme: str
    language: str
    tempo: int = Field(description="BPM, e.g. 95")
    key: str = Field(description="Musical key, e.g. C")
    vocalStyle: str
    instrumentation: str

class LyricSection(BaseModel):
    type: str = Field(description="e.g. Intro, Verse 1, Chorus, Bridge")
    text: str
    order: int

class Lyrics(BaseModel):
    sections: List[LyricSection]

class SongSection(BaseModel):
    id: str
    type: str
    startTime: float
    estimatedDuration: float
    energy: str
    notes: str

class SongStructure(BaseModel):
    sections: List[SongSection]

class RefineRequest(BaseModel):
    instruction: str
    section: LyricSection
    concept: SongConcept

class GenerateMusicRequest(BaseModel):
    concept: SongConcept
    lyrics: Lyrics
    structure: SongStructure

class GenerationJob(BaseModel):
    id: str
    status: str # queued, processing, completed, failed, cancelled
    progress: int
    provider: str
    createdAt: str
    outputs: List[str] = [] # URLs to generated audio
    error: Optional[str] = None

class StemSeparationJob(BaseModel):
    id: str
    status: str # queued, processing, completed, failed, cancelled
    progress: int
    provider: str
    inputAsset: str
    outputs: Dict[str, str] = {} # e.g. "vocals": "url", "drums": "url"
    createdAt: str
    error: Optional[str] = None

class MidiNoteModel(BaseModel):
    pitch: int = Field(description="MIDI note number (0-127)")
    velocity: int = Field(description="MIDI velocity (0-127)")
    startTick: int = Field(description="Start offset in ticks")
    durationTicks: int = Field(description="Duration in ticks")

class Melody(BaseModel):
    notes: List[MidiNoteModel]
    range: str

class ChordProgression(BaseModel):
    key: str
    scale: str
    chords: List[str]

class MusicGenerationRequest(BaseModel):
    prompt: str
    key: str
    bpm: int
    ppq: int = 96

class VocalRecommendationRequest(BaseModel):
    prompt: str

class VocalRecommendation(BaseModel):
    chain: List[str] = Field(description="List of processing blocks, e.g. ['Pitch Correction', 'EQ', 'Compression']")
    eq_preset: str = Field(description="Description of EQ curve, e.g. 'High shelf boost, low cut'")
    compression_ratio: float = Field(description="Recommended compression ratio")
    reverb_amount: float = Field(description="0.0 to 1.0 reverb wet amount")

class TrackAnalysis(BaseModel):
    id: str
    name: str
    role: str
    rmsDb: float
    peakDb: float
    dynamicRangeDb: float

class SongAnalysis(BaseModel):
    tempo: int
    durationSeconds: float
    tracks: List[TrackAnalysis]
    masterPeakDb: float
    masterRmsDb: float

class ProductionSuggestion(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    targetTrackId: Optional[str] = None
    targetTrackName: Optional[str] = None
    parameter: str = Field(description="'volume', 'pan', 'eq_highpass', 'mute', etc.")
    suggestedValue: Union[float, bool, str]
    currentValue: Optional[Union[float, bool, str]] = None
    reason: str
    confidence: str = Field(description="'High', 'Medium', 'Low'")

class ProductionPlan(BaseModel):
    observations: List[str]
    suggestions: List[ProductionSuggestion]
