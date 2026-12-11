import { DetectedNote, MidiNote } from '@sargam/shared-types';

// Utility to align detected audio notes with MIDI target notes
export class VocalAligner {
  
  static hzToMidi(hz: number): number {
    if (hz <= 0) return 0;
    return 12 * Math.log2(hz / 440) + 69;
  }

  static alignNotes(detected: DetectedNote[], targetMelody: MidiNote[], bpm: number, ppq: number): DetectedNote[] {
    const aligned: DetectedNote[] = [];
    
    // Convert target Melody ticks to seconds for easy comparison
    const targetsSec = targetMelody.map(n => {
       const startSec = (n.startTick / ppq) * (60 / bpm);
       const durSec = (n.durationTicks / ppq) * (60 / bpm);
       return {
          start: startSec,
          end: startSec + durSec,
          pitch: n.pitch
       };
    });

    for (const dNote of detected) {
       const dMidPoint = (dNote.start + dNote.end) / 2;
       
       // Find overlapping target note
       let target = targetsSec.find(t => dMidPoint >= t.start && dMidPoint <= t.end);
       
       // If no overlap, find the closest note by time
       if (!target && targetsSec.length > 0) {
          target = targetsSec.reduce((prev, curr) => {
             const distPrev = Math.min(Math.abs(dMidPoint - prev.start), Math.abs(dMidPoint - prev.end));
             const distCurr = Math.min(Math.abs(dMidPoint - curr.start), Math.abs(dMidPoint - curr.end));
             return distCurr < distPrev ? curr : prev;
          });
       }

       const dMidi = this.hzToMidi(dNote.pitch);
       
       aligned.push({
          ...dNote,
          targetPitch: target ? target.pitch : Math.round(dMidi),
          deviation: target ? (dMidi - target.pitch) * 100 : (dMidi - Math.round(dMidi)) * 100
       });
    }

    return aligned;
  }
}
