// Scale and Note Engine

export const A4_HZ = 440;
export const A4_MIDI = 69;

export function hzToMidi(hz: number): number {
  if (hz <= 0) return 0;
  return 12 * Math.log2(hz / A4_HZ) + A4_MIDI;
}

export function midiToHz(midi: number): number {
  return A4_HZ * Math.pow(2, (midi - A4_MIDI) / 12);
}

export const SCALES: Record<string, number[]> = {
  'Major': [0, 2, 4, 5, 7, 9, 11],
  'Minor': [0, 2, 3, 5, 7, 8, 10],
  'Chromatic': [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]
};

export const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

export function getNoteName(midi: number): string {
  const rounded = Math.round(midi);
  return NOTE_NAMES[rounded % 12] + Math.floor(rounded / 12 - 1).toString();
}

export class ScaleMapper {
  private allowedNotes: Set<number> = new Set();
  private currentKey: string = 'C';
  private currentScale: string = 'Chromatic';

  constructor() {
    this.updateScale('C', 'Chromatic');
  }

  public updateScale(key: string, scaleName: string) {
    this.currentKey = key;
    this.currentScale = scaleName;
    this.allowedNotes.clear();
    
    const rootIndex = NOTE_NAMES.indexOf(key);
    if (rootIndex === -1) return;
    
    const pattern = SCALES[scaleName] || SCALES['Chromatic'];
    
    // Generate all allowed MIDI notes (0-127)
    for (let octave = 0; octave <= 10; octave++) {
      const baseMidi = octave * 12 + rootIndex;
      pattern.forEach(interval => {
        const note = baseMidi + interval;
        if (note >= 0 && note <= 127) {
          this.allowedNotes.add(note);
        }
      });
    }
  }

  public getTargetMidi(currentMidi: number): number {
    if (this.currentScale === 'Chromatic' || this.allowedNotes.size === 0) {
      return Math.round(currentMidi);
    }
    
    let closestNote = -1;
    let minDistance = Infinity;
    
    // Could optimize this, but iterating 128 items per block is very cheap
    for (const note of this.allowedNotes) {
      const dist = Math.abs(currentMidi - note);
      if (dist < minDistance) {
        minDistance = dist;
        closestNote = note;
      }
    }
    
    return closestNote;
  }
}
