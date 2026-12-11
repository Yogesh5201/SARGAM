import { YinPitchDetector } from '../yin';
import { ScaleMapper, hzToMidi, midiToHz } from '../scale';
import { PitchShifter } from '../pitch-shifter';

// The processor runs in the AudioWorkletGlobalScope
class AutoTuneProcessor extends AudioWorkletProcessor {
  private yin: YinPitchDetector;
  private scaleMapper: ScaleMapper;
  private shifter: PitchShifter;
  
  // Buffering for pitch detection (YIN needs larger windows than 128 samples)
  private analysisBuffer: Float32Array;
  private analysisIndex: number = 0;
  
  // State
  private currentDetectedHz: number = 0;
  private targetHz: number = 0;
  private currentShiftRatio: number = 1.0;
  
  // Params
  private enabled: boolean = false;
  private retuneSpeed: number = 50; // 0-100
  private correctionStrength: number = 100; // 0-100
  
  constructor() {
    super();
    // Use sampleRate injected by the environment
    this.yin = new YinPitchDetector(sampleRate, 1024, 0.15);
    this.scaleMapper = new ScaleMapper();
    this.shifter = new PitchShifter(sampleRate);
    
    this.analysisBuffer = new Float32Array(1024);
    
    this.port.onmessage = (event) => {
      const msg = event.data;
      if (msg.type === 'config') {
        this.enabled = msg.enabled;
        this.scaleMapper.updateScale(msg.key, msg.scale);
        this.retuneSpeed = msg.retuneSpeed;
        this.correctionStrength = msg.correctionStrength;
      }
    };
  }

  process(inputs: Float32Array[][], outputs: Float32Array[][], parameters: Record<string, Float32Array>) {
    const input = inputs[0];
    const output = outputs[0];
    
    if (!input || input.length === 0 || !input[0]) {
      return true;
    }

    const channelData = input[0];
    const outChannelData = output[0];
    
    // 1. Fill analysis buffer
    for (let i = 0; i < channelData.length; i++) {
      this.analysisBuffer[this.analysisIndex++] = channelData[i];
      
      // When analysis buffer is full, detect pitch
      if (this.analysisIndex >= this.analysisBuffer.length) {
        const { pitch, probability } = this.yin.detect(this.analysisBuffer);
        
        if (probability > 0.6 && pitch > 50) {
          this.currentDetectedHz = pitch;
          const currentMidi = hzToMidi(pitch);
          const targetMidi = this.scaleMapper.getTargetMidi(currentMidi);
          
          // Apply correction strength
          const diff = targetMidi - currentMidi;
          const effectiveMidi = currentMidi + (diff * (this.correctionStrength / 100));
          this.targetHz = midiToHz(effectiveMidi);
        } else {
          // Unvoiced - do not shift
          this.targetHz = this.currentDetectedHz;
        }
        
        // Send analysis back to main thread for UI
        this.port.postMessage({
          type: 'pitch',
          detectedHz: pitch,
          targetHz: this.targetHz,
          probability
        });
        
        this.analysisIndex = 0; // reset
      }
    }
    
    // 2. Smoothly update shift ratio
    if (this.enabled && this.targetHz > 0 && this.currentDetectedHz > 0) {
      const targetRatio = this.targetHz / this.currentDetectedHz;
      // Map retuneSpeed (0-100) to a smoothing coefficient (0.001 to 1.0)
      const smoothing = Math.pow(this.retuneSpeed / 100, 3) * 0.999 + 0.001; 
      this.currentShiftRatio += (targetRatio - this.currentShiftRatio) * smoothing;
    } else {
      // Rapidly return to 1 if disabled or unvoiced
      this.currentShiftRatio += (1.0 - this.currentShiftRatio) * 0.1;
    }

    // 3. Process Pitch Shifter
    this.shifter.process(channelData, outChannelData, this.currentShiftRatio);

    // Copy to other channels if stereo
    for (let c = 1; c < output.length; c++) {
      output[c].set(outChannelData);
    }

    return true;
  }
}

registerProcessor('autotune-processor', AutoTuneProcessor);
