import { DetectedNote } from '@sargam/shared-types';

export class PitchAnalyzer {
  private sampleRate: number;
  private bufferSize: number;
  private threshold: number;
  private yinBuffer: Float32Array;

  constructor(sampleRate: number, bufferSize: number = 1024, threshold: number = 0.15) {
    this.sampleRate = sampleRate;
    this.bufferSize = bufferSize;
    this.threshold = threshold;
    this.yinBuffer = new Float32Array(bufferSize / 2);
  }

  private detect(inputBuffer: Float32Array): { pitch: number, probability: number } {
    const halfBufferSize = this.yinBuffer.length;
    for (let t = 0; t < halfBufferSize; t++) {
      this.yinBuffer[t] = 0;
    }
    for (let tau = 1; tau < halfBufferSize; tau++) {
      for (let i = 0; i < halfBufferSize; i++) {
        const delta = inputBuffer[i] - inputBuffer[i + tau];
        this.yinBuffer[tau] += delta * delta;
      }
    }
    this.yinBuffer[0] = 1;
    let runningSum = 0;
    for (let tau = 1; tau < halfBufferSize; tau++) {
      runningSum += this.yinBuffer[tau];
      this.yinBuffer[tau] *= tau / runningSum;
    }
    let tauEstimate = -1;
    for (let tau = 2; tau < halfBufferSize; tau++) {
      if (this.yinBuffer[tau] < this.threshold) {
        while (tau + 1 < halfBufferSize && this.yinBuffer[tau + 1] < this.yinBuffer[tau]) {
          tau++;
        }
        tauEstimate = tau;
        break;
      }
    }
    if (tauEstimate === -1) {
      tauEstimate = 2;
      let minVal = this.yinBuffer[tauEstimate];
      for (let tau = 3; tau < halfBufferSize; tau++) {
        if (this.yinBuffer[tau] < minVal) {
          minVal = this.yinBuffer[tau];
          tauEstimate = tau;
        }
      }
      if (minVal > 0.5) {
        return { pitch: 0, probability: 0 };
      }
    }
    let betterTau = tauEstimate;
    if (tauEstimate > 0 && tauEstimate < halfBufferSize - 1) {
      const s0 = this.yinBuffer[tauEstimate - 1];
      const s1 = this.yinBuffer[tauEstimate];
      const s2 = this.yinBuffer[tauEstimate + 1];
      const denominator = s0 + s2 - 2 * s1;
      if (denominator !== 0) {
        betterTau += (s0 - s2) / (2 * denominator);
      }
    }
    const pitch = this.sampleRate / betterTau;
    if (pitch < 50 || pitch > 1000) {
      return { pitch: 0, probability: 0 };
    }
    const probability = 1 - this.yinBuffer[tauEstimate];
    return { pitch, probability: Math.max(0, probability) };
  }

  public analyzeBuffer(audioBuffer: AudioBuffer, minConfidence: number = 0.6): DetectedNote[] {
    const channelData = audioBuffer.getChannelData(0);
    const hopSize = 512;
    const windowBuffer = new Float32Array(this.bufferSize);
    
    let currentNote: Partial<DetectedNote> | null = null;
    const notes: DetectedNote[] = [];
    
    for (let i = 0; i < channelData.length - this.bufferSize; i += hopSize) {
      for (let j = 0; j < this.bufferSize; j++) {
        windowBuffer[j] = channelData[i + j];
      }
      
      const { pitch, probability } = this.detect(windowBuffer);
      const time = i / audioBuffer.sampleRate;
      
      if (probability >= minConfidence && pitch > 0) {
         if (!currentNote) {
            currentNote = { start: time, end: time + (hopSize/audioBuffer.sampleRate), pitch, confidence: probability };
         } else {
            const ratio = pitch / currentNote.pitch!;
            if (ratio > 1.06 || ratio < 0.94) {
               notes.push(currentNote as DetectedNote);
               currentNote = { start: time, end: time + (hopSize/audioBuffer.sampleRate), pitch, confidence: probability };
            } else {
               currentNote.end = time + (hopSize/audioBuffer.sampleRate);
               currentNote.pitch = (currentNote.pitch! + pitch) / 2;
               currentNote.confidence = (currentNote.confidence! + probability) / 2;
            }
         }
      } else {
         if (currentNote) {
            if (currentNote.end! - currentNote.start! > 0.05) {
               notes.push(currentNote as DetectedNote);
            }
            currentNote = null;
         }
      }
    }
    
    if (currentNote && currentNote.end! - currentNote.start! > 0.05) {
      notes.push(currentNote as DetectedNote);
    }
    
    return notes;
  }
}
