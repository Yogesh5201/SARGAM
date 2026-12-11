// src/yin.ts
var YinPitchDetector = class {
  constructor(sampleRate2, bufferSize, threshold = 0.15) {
    this.sampleRate = sampleRate2;
    this.threshold = threshold;
    this.yinBuffer = new Float32Array(bufferSize / 2);
  }
  detect(inputBuffer) {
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
    if (pitch < 50 || pitch > 1e3) {
      return { pitch: 0, probability: 0 };
    }
    const probability = 1 - this.yinBuffer[tauEstimate];
    return { pitch, probability: Math.max(0, probability) };
  }
};

// src/scale.ts
var A4_HZ = 440;
var A4_MIDI = 69;
function hzToMidi(hz) {
  if (hz <= 0)
    return 0;
  return 12 * Math.log2(hz / A4_HZ) + A4_MIDI;
}
function midiToHz(midi) {
  return A4_HZ * Math.pow(2, (midi - A4_MIDI) / 12);
}
var SCALES = {
  "Major": [0, 2, 4, 5, 7, 9, 11],
  "Minor": [0, 2, 3, 5, 7, 8, 10],
  "Chromatic": [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]
};
var NOTE_NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
var ScaleMapper = class {
  constructor() {
    this.allowedNotes = /* @__PURE__ */ new Set();
    this.currentKey = "C";
    this.currentScale = "Chromatic";
    this.updateScale("C", "Chromatic");
  }
  updateScale(key, scaleName) {
    this.currentKey = key;
    this.currentScale = scaleName;
    this.allowedNotes.clear();
    const rootIndex = NOTE_NAMES.indexOf(key);
    if (rootIndex === -1)
      return;
    const pattern = SCALES[scaleName] || SCALES["Chromatic"];
    for (let octave = 0; octave <= 10; octave++) {
      const baseMidi = octave * 12 + rootIndex;
      pattern.forEach((interval) => {
        const note = baseMidi + interval;
        if (note >= 0 && note <= 127) {
          this.allowedNotes.add(note);
        }
      });
    }
  }
  getTargetMidi(currentMidi) {
    if (this.currentScale === "Chromatic" || this.allowedNotes.size === 0) {
      return Math.round(currentMidi);
    }
    let closestNote = -1;
    let minDistance = Infinity;
    for (const note of this.allowedNotes) {
      const dist = Math.abs(currentMidi - note);
      if (dist < minDistance) {
        minDistance = dist;
        closestNote = note;
      }
    }
    return closestNote;
  }
};

// src/pitch-shifter.ts
var PitchShifter = class {
  constructor(sampleRate2) {
    this.writePointer = 0;
    this.read1 = 0;
    this.read2 = 0;
    this.sampleRate = sampleRate2;
    this.bufferSize = Math.floor(sampleRate2 * 0.1);
    this.circularBuffer = new Float32Array(this.bufferSize);
    this.windowSize = Math.floor(sampleRate2 * 0.03);
    this.halfWindow = this.windowSize / 2;
    this.read2 = this.halfWindow;
  }
  process(input, output, shiftRatio) {
    for (let i = 0; i < input.length; i++) {
      this.circularBuffer[this.writePointer] = input[i];
      let phase1 = this.read1 % this.windowSize;
      let env1 = phase1 < this.halfWindow ? phase1 / this.halfWindow : 2 - phase1 / this.halfWindow;
      let phase2 = this.read2 % this.windowSize;
      let env2 = phase2 < this.halfWindow ? phase2 / this.halfWindow : 2 - phase2 / this.halfWindow;
      let idx1 = Math.floor(this.writePointer - (this.windowSize - phase1));
      if (idx1 < 0)
        idx1 += this.bufferSize;
      let idx2 = Math.floor(this.writePointer - (this.windowSize - phase2));
      if (idx2 < 0)
        idx2 += this.bufferSize;
      output[i] = this.circularBuffer[idx1] * env1 + this.circularBuffer[idx2] * env2;
      this.read1 += shiftRatio;
      this.read2 += shiftRatio;
      if (this.read1 >= this.windowSize)
        this.read1 -= this.windowSize;
      if (this.read2 >= this.windowSize)
        this.read2 -= this.windowSize;
      this.writePointer++;
      if (this.writePointer >= this.bufferSize)
        this.writePointer = 0;
    }
  }
};

// src/worklets/autotune-worklet.ts
var AutoTuneProcessor = class extends AudioWorkletProcessor {
  // 0-100
  constructor() {
    super();
    this.analysisIndex = 0;
    // State
    this.currentDetectedHz = 0;
    this.targetHz = 0;
    this.currentShiftRatio = 1;
    // Params
    this.enabled = false;
    this.retuneSpeed = 50;
    // 0-100
    this.correctionStrength = 100;
    this.yin = new YinPitchDetector(sampleRate, 1024, 0.15);
    this.scaleMapper = new ScaleMapper();
    this.shifter = new PitchShifter(sampleRate);
    this.analysisBuffer = new Float32Array(1024);
    this.port.onmessage = (event) => {
      const msg = event.data;
      if (msg.type === "config") {
        this.enabled = msg.enabled;
        this.scaleMapper.updateScale(msg.key, msg.scale);
        this.retuneSpeed = msg.retuneSpeed;
        this.correctionStrength = msg.correctionStrength;
      }
    };
  }
  process(inputs, outputs, parameters) {
    const input = inputs[0];
    const output = outputs[0];
    if (!input || input.length === 0 || !input[0]) {
      return true;
    }
    const channelData = input[0];
    const outChannelData = output[0];
    for (let i = 0; i < channelData.length; i++) {
      this.analysisBuffer[this.analysisIndex++] = channelData[i];
      if (this.analysisIndex >= this.analysisBuffer.length) {
        const { pitch, probability } = this.yin.detect(this.analysisBuffer);
        if (probability > 0.6 && pitch > 50) {
          this.currentDetectedHz = pitch;
          const currentMidi = hzToMidi(pitch);
          const targetMidi = this.scaleMapper.getTargetMidi(currentMidi);
          const diff = targetMidi - currentMidi;
          const effectiveMidi = currentMidi + diff * (this.correctionStrength / 100);
          this.targetHz = midiToHz(effectiveMidi);
        } else {
          this.targetHz = this.currentDetectedHz;
        }
        this.port.postMessage({
          type: "pitch",
          detectedHz: pitch,
          targetHz: this.targetHz,
          probability
        });
        this.analysisIndex = 0;
      }
    }
    if (this.enabled && this.targetHz > 0 && this.currentDetectedHz > 0) {
      const targetRatio = this.targetHz / this.currentDetectedHz;
      const smoothing = Math.pow(this.retuneSpeed / 100, 3) * 0.999 + 1e-3;
      this.currentShiftRatio += (targetRatio - this.currentShiftRatio) * smoothing;
    } else {
      this.currentShiftRatio += (1 - this.currentShiftRatio) * 0.1;
    }
    this.shifter.process(channelData, outChannelData, this.currentShiftRatio);
    for (let c = 1; c < output.length; c++) {
      output[c].set(outChannelData);
    }
    return true;
  }
};
registerProcessor("autotune-processor", AutoTuneProcessor);
