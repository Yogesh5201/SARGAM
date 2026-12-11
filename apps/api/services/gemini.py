import os
from google import genai
from google.genai import types
from models.schemas import SongConcept, Lyrics, SongStructure

# Ensure GEMINI_API_KEY is in the environment
client = genai.Client()

def generate_concept(idea: str) -> SongConcept:
    prompt = f"Create a structured song concept based on this idea: {idea}. Ensure it is suitable for a professional music production workflow."
    response = client.models.generate_content(
        model='gemini-2.5-flash',
        contents=prompt,
        config=types.GenerateContentConfig(
            response_mime_type="application/json",
            response_schema=SongConcept,
        ),
    )
    return SongConcept.model_validate_json(response.text)

def generate_lyrics(concept: SongConcept) -> Lyrics:
    prompt = f"""Write lyrics for a song with the following concept:
Title: {concept.title}
Genre: {concept.genre}
Theme: {concept.theme}
Language: {concept.language}
Mood: {concept.mood}
Make the lyrics professional, emotional, and well-structured.
"""
    response = client.models.generate_content(
        model='gemini-2.5-flash',
        contents=prompt,
        config=types.GenerateContentConfig(
            response_mime_type="application/json",
            response_schema=Lyrics,
        ),
    )
    return Lyrics.model_validate_json(response.text)

def generate_structure(concept: SongConcept) -> SongStructure:
    prompt = f"""Generate a timeline structure for this {concept.genre} song ({concept.tempo} BPM). 
Assign start times and durations for typical sections (Intro, Verse, Chorus, etc).
"""
    response = client.models.generate_content(
        model='gemini-2.5-flash',
        contents=prompt,
        config=types.GenerateContentConfig(
            response_mime_type="application/json",
            response_schema=SongStructure,
        ),
    )
    return SongStructure.model_validate_json(response.text)

def refine_lyrics(instruction: str, section_text: str, concept_theme: str) -> str:
    prompt = f"""You are a professional songwriter. The song theme is: {concept_theme}.
Here is a specific lyric section:
"{section_text}"

Instruction for rewriting this section: {instruction}
Return ONLY the rewritten text for this section, nothing else.
"""
    response = client.models.generate_content(
        model='gemini-2.5-flash',
        contents=prompt
    )
    return response.text.strip()

from models.schemas import Melody, ChordProgression

def generate_melody(prompt_text: str, key: str, bpm: int, ppq: int) -> Melody:
    prompt = f"""Generate a MIDI melody for this prompt: "{prompt_text}".
Key: {key}
BPM: {bpm}
PPQ (Pulses per quarter note): {ppq}. (1 bar in 4/4 is {ppq * 4} ticks).
Output MUST be a structured JSON of MIDI notes, keeping within the key.
Ensure note durations are musical (e.g. 1/4 note is {ppq} ticks).
"""
    response = client.models.generate_content(
        model='gemini-2.5-flash',
        contents=prompt,
        config=types.GenerateContentConfig(
            response_mime_type="application/json",
            response_schema=Melody,
        ),
    )
    return Melody.model_validate_json(response.text)

def generate_chords(prompt_text: str, key: str) -> ChordProgression:
    prompt = f"""Generate a chord progression for this prompt: "{prompt_text}".
Key: {key}
Output MUST be structured JSON containing the key, scale, and a list of chords (e.g., ["C", "Am", "F", "G"]).
"""
    response = client.models.generate_content(
        model='gemini-2.5-flash',
        contents=prompt,
        config=types.GenerateContentConfig(
            response_mime_type="application/json",
            response_schema=ChordProgression,
        ),
    )
    return ChordProgression.model_validate_json(response.text)

from models.schemas import VocalRecommendation

def generate_vocal_chain(prompt_text: str) -> VocalRecommendation:
    prompt = f"""You are a professional mixing engineer. The user asks: "{prompt_text}".
Provide a structured recommendation for a vocal processing chain.
Keep parameters safe and realistic. Reverb amount should be 0.0 to 1.0.
"""
    response = client.models.generate_content(
        model='gemini-2.5-flash',
        contents=prompt,
        config=types.GenerateContentConfig(
            response_mime_type="application/json",
            response_schema=VocalRecommendation,
        ),
    )
    return VocalRecommendation.model_validate_json(response.text)
