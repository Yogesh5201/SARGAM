import { MidiNote } from '@sargam/shared-types';

export class HarmonyGenerator {
  // Simple diatonic transposition logic (Major scale abstraction for now)
  // Given a melody and a scale, shift notes diatonically by an interval (e.g. +2 for a third up)
  static generateDiatonicHarmony(melody: MidiNote[], rootNote: number, scaleType: 'major' | 'minor', intervalDegrees: number): MidiNote[] {
     // A very naive diatonic mapping for a Major scale
     const majorScaleIntervals = [0, 2, 4, 5, 7, 9, 11];
     const minorScaleIntervals = [0, 2, 3, 5, 7, 8, 10];
     
     const scale = scaleType === 'major' ? majorScaleIntervals : minorScaleIntervals;
     
     return melody.map(note => {
        // Find scale degree of the current note (approximate if not perfectly in scale)
        let degree = -1;
        let bestDiff = 999;
        const normalizedPitch = (note.pitch - rootNote) % 12;
        
        for (let i = 0; i < scale.length; i++) {
           const diff = Math.abs(normalizedPitch - scale[i]);
           if (diff < bestDiff) {
              bestDiff = diff;
              degree = i;
           }
        }
        
        // Target degree
        const targetDegree = (degree + intervalDegrees) % 7;
        const octaveShift = Math.floor((degree + intervalDegrees) / 7);
        
        const targetPitch = rootNote + scale[targetDegree] + (octaveShift * 12) + (Math.floor(note.pitch / 12) * 12) - (Math.floor(rootNote / 12) * 12);
        
        return {
           ...note,
           pitch: targetPitch
        };
     });
  }
}
