// Time-Domain Granular Pitch Shifter
// Uses two overlapping windowed read pointers advancing at a rate based on the pitch shift ratio.

export class PitchShifter {
  private sampleRate: number;
  private bufferSize: number;
  private circularBuffer: Float32Array;
  private writePointer: number = 0;
  
  private read1: number = 0;
  private read2: number = 0;
  private windowSize: number;
  private halfWindow: number;
  
  constructor(sampleRate: number) {
    this.sampleRate = sampleRate;
    // Buffer needs to be large enough for delays. 0.1s is plenty for pitch shifting vocals.
    this.bufferSize = Math.floor(sampleRate * 0.1); 
    this.circularBuffer = new Float32Array(this.bufferSize);
    
    // Window size determines the grain size. Lower = more robotic, Higher = more echoey.
    // 30ms is standard for vocals.
    this.windowSize = Math.floor(sampleRate * 0.03); 
    this.halfWindow = this.windowSize / 2;
    this.read2 = this.halfWindow; // offset second reader by half a window
  }
  
  public process(input: Float32Array, output: Float32Array, shiftRatio: number) {
    // shiftRatio = TargetHz / CurrentHz
    // If shiftRatio = 1, we read at 1 sample per sample (no shift).
    // If shiftRatio = 2 (octave up), we read at 2 samples per sample (reads faster than writes).
    
    // Smooth the ratio slightly if desired, or handle externally.
    
    for (let i = 0; i < input.length; i++) {
      // Write input to buffer
      this.circularBuffer[this.writePointer] = input[i];
      
      // Calculate window envelopes for crossfading
      // Triangular window for OLA
      let phase1 = this.read1 % this.windowSize;
      let env1 = phase1 < this.halfWindow ? (phase1 / this.halfWindow) : (2 - (phase1 / this.halfWindow));
      
      let phase2 = this.read2 % this.windowSize;
      let env2 = phase2 < this.halfWindow ? (phase2 / this.halfWindow) : (2 - (phase2 / this.halfWindow));
      
      // Read pointers wrap within the buffer
      let idx1 = Math.floor(this.writePointer - (this.windowSize - phase1));
      if (idx1 < 0) idx1 += this.bufferSize;
      
      let idx2 = Math.floor(this.writePointer - (this.windowSize - phase2));
      if (idx2 < 0) idx2 += this.bufferSize;
      
      // Output is the mixed windows
      output[i] = (this.circularBuffer[idx1] * env1) + (this.circularBuffer[idx2] * env2);
      
      // Advance read pointers by the shift ratio
      this.read1 += shiftRatio;
      this.read2 += shiftRatio;
      
      // Wrap read pointers around the grain window
      if (this.read1 >= this.windowSize) this.read1 -= this.windowSize;
      if (this.read2 >= this.windowSize) this.read2 -= this.windowSize;
      
      // Advance write pointer
      this.writePointer++;
      if (this.writePointer >= this.bufferSize) this.writePointer = 0;
    }
  }
}
