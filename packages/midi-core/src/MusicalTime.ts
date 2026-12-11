export class MusicalTime {
  static ticksToSeconds(ticks: number, bpm: number, ppq: number = 96): number {
    const beats = ticks / ppq;
    const secondsPerBeat = 60.0 / bpm;
    return beats * secondsPerBeat;
  }

  static secondsToTicks(seconds: number, bpm: number, ppq: number = 96): number {
    const secondsPerBeat = 60.0 / bpm;
    const beats = seconds / secondsPerBeat;
    return Math.round(beats * ppq);
  }

  static getBarsBeatsTicks(ticks: number, ppq: number = 96, timeSignature: [number, number] = [4, 4]): { bar: number, beat: number, tick: number } {
    const ticksPerBeat = ppq;
    const ticksPerBar = ppq * timeSignature[0];
    
    const bar = Math.floor(ticks / ticksPerBar) + 1;
    const remainingTicksAfterBar = ticks % ticksPerBar;
    
    const beat = Math.floor(remainingTicksAfterBar / ticksPerBeat) + 1;
    const tick = Math.round(remainingTicksAfterBar % ticksPerBeat);
    
    return { bar, beat, tick };
  }
}
