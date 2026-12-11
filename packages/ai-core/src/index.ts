import { SongConcept, Lyrics, SongStructure, LyricSection, GenerationJob, SongSpecification } from '@sargam/shared-types';
import { StemSeparationJob } from './types';
export * from './providers/AudioGenerationProvider';
export * from './providers/GenerativeAudioProviderRegistry';
export * from './providers/MockProvider';

import { providerRegistry } from './providers/GenerativeAudioProviderRegistry';
import { MockProvider } from './providers/MockProvider';

// Register Mock Provider by default
providerRegistry.register(new MockProvider());

const API_BASE = 'http://localhost:8000/api/v1';

export class SargamAIClient {
  static async enhancePrompt(prompt: string): Promise<{enhanced: string}> {
    const res = await fetch(API_BASE + '/ai/songmaker/enhance', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ prompt }) });
    if (!res.ok) throw new Error(await res.text()); return res.json();
  }
  static async planSong(prompt: string): Promise<SongSpecification> {
    const res = await fetch(API_BASE + '/ai/songmaker/plan', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ prompt }) });
    if (!res.ok) throw new Error(await res.text()); return res.json();
  }
  static async remixPlan(prompt: string, currentPlan: SongSpecification): Promise<SongSpecification> {
    const res = await fetch(API_BASE + '/ai/songmaker/remix', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ prompt, currentPlan }) });
    if (!res.ok) throw new Error(await res.text()); return res.json();
  }

  static async generateConcept(idea: string): Promise<SongConcept> {
    const res = await fetch(API_BASE + '/ai/song/concept', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ idea }) });
    if (!res.ok) throw new Error(await res.text()); return res.json();
  }
  static async generateLyrics(concept: SongConcept): Promise<Lyrics> {
    const res = await fetch(API_BASE + '/ai/song/lyrics', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(concept) });
    if (!res.ok) throw new Error(await res.text()); return res.json();
  }
  static async generateStructure(concept: SongConcept): Promise<SongStructure> {
    const res = await fetch(API_BASE + '/ai/song/structure', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(concept) });
    if (!res.ok) throw new Error(await res.text()); return res.json();
  }
  static async generateMelody(prompt: string, key: string, bpm: number, ppq: number = 96): Promise<any> {
    const res = await fetch(API_BASE + '/ai/song/melody', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ prompt, key, bpm, ppq }) });
    if (!res.ok) throw new Error(await res.text()); return res.json();
  }
  static async generateChords(prompt: string, key: string, bpm: number, ppq: number = 96): Promise<any> {
    const res = await fetch(API_BASE + '/ai/song/chords', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ prompt, key, bpm, ppq }) });
    if (!res.ok) throw new Error(await res.text()); return res.json();
  }
}

export * from './providers/SingingGenerationProvider';
export * from './providers/SingingProviderRegistry';
export * from './providers/MockSingingProvider';

import { singingProviderRegistry } from './providers/SingingProviderRegistry';
import { MockSingingProvider } from './providers/MockSingingProvider';
singingProviderRegistry.register(new MockSingingProvider());

export class VocalDirectionClient {
  static async getVocalDirection(prompt: string): Promise<any> {
    const res = await fetch('http://localhost:8000/api/v1/vocals/direction', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ prompt }) });
    if (!res.ok) throw new Error(await res.text()); return res.json();
  }
}

export class ProducerClient {
  static async chatWithProducer(prompt: string, context: any): Promise<any> {
    const res = await fetch('http://localhost:8000/api/v1/producer/chat', { 
       method: 'POST', 
       headers: { 'Content-Type': 'application/json' }, 
       body: JSON.stringify({ prompt, context }) 
    });
    if (!res.ok) throw new Error(await res.text()); return res.json();
  }
}
export * from './SongGenerationOrchestrator';
export * from './ProjectBuilder';
export * from './RemixEngine';
export * from './ArrangementEngine';
export * from './MusicGenerationEngine';
