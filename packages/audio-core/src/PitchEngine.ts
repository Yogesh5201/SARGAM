import { PitchDataPoint } from '@sargam/shared-types';

export class PitchEngine {
  /**
   * Mocks extracting pitch from a vocal buffer using an autocorrelation/YIN algorithm.
   */
  static extractPitch(duration: number): PitchDataPoint[] {
    const data: PitchDataPoint[] = [];
    const baseFreq = 220; // A3
    
    for (let t = 0; t < duration; t += 0.1) {
       // Simulate natural vibrato and slight drifting
       const drift = Math.sin(t * 0.5) * 5;
       const vibrato = Math.sin(t * 10) * 3;
       data.push({
          time: t,
          frequency: baseFreq + drift + vibrato,
          correctedFrequency: baseFreq // Snapped to A3
       });
    }
    return data;
  }

  /**
   * Mocks applying phase-vocoder pitch shifting
   */
  static applyTuning(data: PitchDataPoint[], amount: number, speed: number): PitchDataPoint[] {
    return data.map(d => {
       const correctionRatio = amount / 100;
       // Interpolate between original and perfect pitch based on tune amount
       const diff = d.correctedFrequency - d.frequency;
       return {
          ...d,
          correctedFrequency: d.frequency + (diff * correctionRatio)
       };
    });
  }
}
