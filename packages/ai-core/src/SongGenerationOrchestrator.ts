import { SongBrief, LyricSection, GenerationOrchestratorState, Project } from '@sargam/shared-types';
import { ProjectBuilder } from './ProjectBuilder';
import { providerRegistry } from './providers/GenerativeAudioProviderRegistry';

export class SongGenerationOrchestrator {
  private apiBase = 'http://localhost:8000/api/v1/songmaker';
  
  async generateBrief(prompt: string): Promise<SongBrief> {
     const res = await fetch(this.apiBase + '/brief', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt })
     });
     if (!res.ok) throw new Error("Failed to generate brief");
     return res.json();
  }

  async generateLyrics(prompt: string, existingLyrics?: LyricSection[]): Promise<LyricSection[]> {
     const res = await fetch(this.apiBase + '/lyrics', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt, existingLyrics })
     });
     if (!res.ok) throw new Error("Failed to generate lyrics");
     const data = await res.json();
     return data.sections;
  }

  async generateAudio(brief: SongBrief, lyrics: LyricSection[]): Promise<Project> {
     const provider = providerRegistry.get('mock-audio-1');
     if (!provider) throw new Error("No provider available");

     const fullLyrics = lyrics.map(l => '[' + l.type + ']\n' + l.text).join('\n\n');
     
     const req = {
        prompt: brief.genre + ', ' + brief.mood + ', ' + brief.vocalDirection,
        lyrics: fullLyrics
     };
     
     const jobId = await provider.generateSong(req);
     
     return new Promise((resolve, reject) => {
        const iv = setInterval(async () => {
           const status = await provider.getStatus(jobId);
           if (status === 'completed') {
              clearInterval(iv);
              const result = await provider.getResult(jobId);
              
              const builder = new ProjectBuilder();
              const project = builder.buildFromAudioProvider(result, { bpm: brief.tempo, key: brief.key, scale: 'major' });
              
              project.lyrics = { sections: lyrics.map(l => ({ id: l.id, type: l.type, text: l.text, startTime: 0, endTime: 0 })) };
              resolve(project);
           } else if (status === 'failed') {
              clearInterval(iv);
              reject("Audio generation failed");
           }
        }, 1000);
     });
  }
}
