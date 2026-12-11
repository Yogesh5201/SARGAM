import { VocalProcessingState } from '@sargam/shared-types';

export class VocalChain {
  private ctx: AudioContext;
  private inputNode: GainNode;
  private compressor: DynamicsCompressorNode;
  private eq: BiquadFilterNode;
  private reverbSend: GainNode;
  private delaySend: GainNode;
  private outputNode: GainNode;

  constructor(ctx: AudioContext) {
     this.ctx = ctx;
     this.inputNode = ctx.createGain();
     
     // Basic EQ (High pass for rumble, high shelf for air)
     this.eq = ctx.createBiquadFilter();
     this.eq.type = 'highpass';
     this.eq.frequency.value = 80;

     // Compression
     this.compressor = ctx.createDynamicsCompressor();
     
     // Sends
     this.reverbSend = ctx.createGain();
     this.delaySend = ctx.createGain();
     
     this.outputNode = ctx.createGain();

     // Routing
     this.inputNode.connect(this.eq);
     this.eq.connect(this.compressor);
     this.compressor.connect(this.outputNode);
     
     this.compressor.connect(this.reverbSend);
     this.compressor.connect(this.delaySend);
     
     // Assuming Master FX bus exists somewhere, otherwise just connect sends to output for POC
     this.reverbSend.connect(this.outputNode);
     this.delaySend.connect(this.outputNode);
  }

  applyState(state: VocalProcessingState) {
     // Compression preset
     if (state.compression === 'Aggressive') {
        this.compressor.threshold.value = -30;
        this.compressor.ratio.value = 8;
     } else {
        this.compressor.threshold.value = -15;
        this.compressor.ratio.value = 3;
     }

     this.reverbSend.gain.value = state.reverb / 100;
     this.delaySend.gain.value = state.delay / 100;
  }
  
  getInputNode() { return this.inputNode; }
  getOutputNode() { return this.outputNode; }
}
