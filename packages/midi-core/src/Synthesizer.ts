export type InstrumentType = 'piano' | 'synth' | 'bass' | 'pad';

export interface BaseAudioContext {
  createOscillator(): OscillatorNode;
  createGain(): GainNode;
  createBiquadFilter(): BiquadFilterNode;
  currentTime: number;
}

export class Synthesizer {
  private activeNotes = new Map<string, { osc: OscillatorNode, gain: GainNode, timeout?: any }>();
  
  constructor(private context: AudioContext | OfflineAudioContext, private outputNode: AudioNode) {}

  static midiToFreq(midiNote: number): number {
    return 440 * Math.pow(2, (midiNote - 69) / 12);
  }

  noteOn(noteId: string, pitch: number, velocity: number, type: InstrumentType, startTime: number) {
    const osc = this.context.createOscillator();
    const gain = this.context.createGain();
    
    // Instrument patches
    if (type === 'bass') {
      osc.type = 'sawtooth';
      gain.gain.setValueAtTime(0, startTime);
      gain.gain.linearRampToValueAtTime((velocity / 127) * 0.8, startTime + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.01, startTime + 1.0); // decay
    } else if (type === 'synth') {
      osc.type = 'square';
      gain.gain.setValueAtTime(0, startTime);
      gain.gain.linearRampToValueAtTime((velocity / 127) * 0.6, startTime + 0.01);
    } else if (type === 'pad') {
      osc.type = 'sine';
      gain.gain.setValueAtTime(0, startTime);
      gain.gain.linearRampToValueAtTime((velocity / 127) * 0.5, startTime + 0.5);
    } else {
      // piano (default)
      osc.type = 'triangle';
      gain.gain.setValueAtTime(0, startTime);
      gain.gain.linearRampToValueAtTime((velocity / 127) * 0.8, startTime + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.1, startTime + 0.5);
    }
    
    osc.frequency.value = Synthesizer.midiToFreq(pitch);
    
    osc.connect(gain);
    gain.connect(this.outputNode);
    
    osc.start(startTime);
    
    this.activeNotes.set(noteId, { osc, gain });
  }

  noteOff(noteId: string, stopTime: number, type: InstrumentType) {
    const note = this.activeNotes.get(noteId);
    if (!note) return;
    
    // Release
    let releaseTime = 0.1;
    if (type === 'pad') releaseTime = 0.8;
    if (type === 'piano') releaseTime = 0.3;
    
    // We cannot use setTargetAtTime robustly without tracking current value if it's changing, 
    // so we just ramp down.
    note.gain.gain.cancelScheduledValues(stopTime);
    note.gain.gain.setValueAtTime(note.gain.gain.value, stopTime);
    note.gain.gain.linearRampToValueAtTime(0.001, stopTime + releaseTime);
    
    note.osc.stop(stopTime + releaseTime + 0.1);
    
    this.activeNotes.delete(noteId);
  }

  stopAll() {
    for (const [id, note] of this.activeNotes.entries()) {
      try {
        note.osc.stop();
        note.osc.disconnect();
        note.gain.disconnect();
      } catch (e) {}
    }
    this.activeNotes.clear();
  }
}
