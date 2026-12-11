// YIN Pitch Detection Algorithm

export class YinPitchDetector {
  private threshold: number;
  private sampleRate: number;
  private yinBuffer: Float32Array;

  constructor(sampleRate: number, bufferSize: number, threshold: number = 0.15) {
    this.sampleRate = sampleRate;
    this.threshold = threshold;
    this.yinBuffer = new Float32Array(bufferSize / 2);
  }

  public detect(inputBuffer: Float32Array): { pitch: number; probability: number } {
    const halfBufferSize = this.yinBuffer.length;
    
    // Step 1: Difference Function
    for (let t = 0; t < halfBufferSize; t++) {
      this.yinBuffer[t] = 0;
    }
    
    for (let tau = 1; tau < halfBufferSize; tau++) {
      for (let i = 0; i < halfBufferSize; i++) {
        const delta = inputBuffer[i] - inputBuffer[i + tau];
        this.yinBuffer[tau] += delta * delta;
      }
    }

    // Step 2: Cumulative Mean Normalized Difference Function
    this.yinBuffer[0] = 1;
    let runningSum = 0;
    for (let tau = 1; tau < halfBufferSize; tau++) {
      runningSum += this.yinBuffer[tau];
      this.yinBuffer[tau] *= tau / runningSum;
    }

    // Step 3: Absolute Threshold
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
      // Find global minimum if threshold not met
      tauEstimate = 2;
      let minVal = this.yinBuffer[tauEstimate];
      for (let tau = 3; tau < halfBufferSize; tau++) {
        if (this.yinBuffer[tau] < minVal) {
          minVal = this.yinBuffer[tau];
          tauEstimate = tau;
        }
      }
      if (minVal > 0.5) {
        // High uncertainty, unvoiced
        return { pitch: 0, probability: 0 };
      }
    }

    // Step 4: Parabolic Interpolation for sub-sample accuracy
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
    
    // Bounds check for human voice
    if (pitch < 50 || pitch > 1000) {
       return { pitch: 0, probability: 0 };
    }
    
    const probability = 1 - this.yinBuffer[tauEstimate];
    return { pitch, probability: Math.max(0, probability) };
  }
}
