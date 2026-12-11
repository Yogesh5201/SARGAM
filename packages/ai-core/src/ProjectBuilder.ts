import { Project, SongSpecification, Lyrics, Track, GenerationResult } from '@sargam/shared-types';

export class ProjectBuilder {
  static async assembleProject(
    spec: SongSpecification, 
    lyrics: Lyrics | null, 
    chordsData: any, 
    melodyData: any,
    generationResult?: GenerationResult
  ): Promise<Project> {
    
    const projectId = crypto.randomUUID();
    const tracks: Track[] = [];

    // If we have stem assets from a real provider (or MockProvider Phase 10)
    if (generationResult && generationResult.stemAssets && generationResult.stemAssets.length > 0) {
       for (const stem of generationResult.stemAssets) {
          const trackType = stem.source.includes('vocal') ? 'Vocal' : stem.source.includes('drum') ? 'Drums' : stem.source.includes('bass') ? 'Bass' : 'Other';
          const t: Track = {
             id: crypto.randomUUID(),
             name: trackType + ' Stem',
             type: 'audio',
             volume: 0.9,
             pan: 0,
             muted: false,
             solo: false,
             armed: false,
             effects: [],
             clips: [{
                id: crypto.randomUUID(),
                trackId: '',
                source: stem.source,
                name: 'Generated ' + trackType,
                startTime: 0,
                duration: stem.duration,
                offset: 0,
                volume: 1,
                fadeIn: 0,
                fadeOut: 0,
                isMidi: false
             }]
          };
          t.clips[0].trackId = t.id;
          tracks.push(t);
       }
    } else {
       // Phase 9 MIDI Fallback
       const vocalTrack: Track = {
          id: crypto.randomUUID(), name: 'Lead Vocal (Record Here)', type: 'audio', volume: 1.0, pan: 0, muted: false, solo: false, armed: true, effects: [], clips: []
       };
       tracks.push(vocalTrack);

       if (chordsData && melodyData) {
          // Melody
          const melodyTrack: Track = {
             id: crypto.randomUUID(), name: 'Melody Guide', type: 'midi', instrument: 'synth', volume: 0.7, pan: 0, muted: false, solo: false, armed: false, effects: [],
             clips: [{ id: crypto.randomUUID(), trackId: '', source: '', name: 'Generated Melody', startTime: 0, duration: spec.duration, offset: 0, volume: 1, fadeIn: 0, fadeOut: 0, isMidi: true, notes: melodyData.notes }]
          };
          melodyTrack.clips[0].trackId = melodyTrack.id;
          tracks.push(melodyTrack);
          vocalTrack.melodyTrackId = melodyTrack.id;

          // Pad
          const padTrack: Track = {
             id: crypto.randomUUID(), name: 'Synth Pad', type: 'midi', instrument: 'pad', volume: 0.6, pan: 0, muted: false, solo: false, armed: false, effects: [],
             clips: [{ id: crypto.randomUUID(), trackId: '', source: '', name: 'Generated Chords', startTime: 0, duration: spec.duration, offset: 0, volume: 1, fadeIn: 0, fadeOut: 0, isMidi: true, notes: chordsData.notes }]
          };
          padTrack.clips[0].trackId = padTrack.id;
          tracks.push(padTrack);
          
          // Bass
          const bassNotes = chordsData.notes.map((n: any) => ({ ...n, pitch: n.pitch - 24, velocity: 100 }));
          const bassTrack: Track = {
             id: crypto.randomUUID(), name: 'Sub Bass', type: 'midi', instrument: 'bass', volume: 0.8, pan: 0, muted: false, solo: false, armed: false, effects: [],
             clips: [{ id: crypto.randomUUID(), trackId: '', source: '', name: 'Generated Bass', startTime: 0, duration: spec.duration, offset: 0, volume: 1, fadeIn: 0, fadeOut: 0, isMidi: true, notes: bassNotes }]
          };
          bassTrack.clips[0].trackId = bassTrack.id;
          tracks.push(bassTrack);
          
          // Drums
          const drumNotes: any[] = [];
          const beatDuration = 60 / spec.tempo;
          for (let t = 0; t < spec.duration; t += beatDuration) {
             drumNotes.push({ pitch: 36, velocity: 110, startTick: t * 96, durationTicks: 24 });
             if (t % (beatDuration * 2) >= beatDuration) {
                drumNotes.push({ pitch: 38, velocity: 100, startTick: t * 96, durationTicks: 24 });
             }
          }
          const drumTrack: Track = {
             id: crypto.randomUUID(), name: 'Drum Machine', type: 'midi', instrument: 'piano', volume: 0.9, pan: 0, muted: false, solo: false, armed: false, effects: [],
             clips: [{ id: crypto.randomUUID(), trackId: '', source: '', name: 'Generated Drums', startTime: 0, duration: spec.duration, offset: 0, volume: 1, fadeIn: 0, fadeOut: 0, isMidi: true, notes: drumNotes }]
          };
          drumTrack.clips[0].trackId = drumTrack.id;
          tracks.push(drumTrack);
       }
    }

    return {
       id: projectId,
       name: spec.title,
       createdAt: Date.now(),
       updatedAt: Date.now(),
       bpm: spec.tempo,
       timeSignature: [4, 4],
       ppq: 96,
       tracks,
       lyrics: lyrics || undefined,
       metadata: {
          tempo: spec.tempo,
          key: spec.key,
          scale: spec.scale
       }
    };
  }
}
