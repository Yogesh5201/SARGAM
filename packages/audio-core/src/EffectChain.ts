import { Effect, EQEffect, CompressorEffect, ReverbEffect, DelayEffect } from '@sargam/shared-types';

export class EffectChain {
  private context: BaseAudioContext;
  public inputNode: GainNode;
  public outputNode: GainNode;
  private effectNodes: { id: string, inNode: AudioNode, outNode: AudioNode }[] = [];
  
  // Reverb buffer cache
  private static impulseBuffer: AudioBuffer | null = null;

  constructor(context: BaseAudioContext) {
    this.context = context;
    this.inputNode = context.createGain();
    this.outputNode = context.createGain();
    // Default passthrough
    this.inputNode.connect(this.outputNode);
  }

  // Load a generic impulse response for the reverb
  static async loadImpulseResponse(ctx: AudioContext, url: string) {
    if (this.impulseBuffer) return;
    try {
      const res = await fetch(url);
      const arrayBuffer = await res.arrayBuffer();
      this.impulseBuffer = await ctx.decodeAudioData(arrayBuffer);
    } catch(e) {
      console.warn("Could not load reverb impulse response, generating noise impulse");
      this.impulseBuffer = this.generateNoiseImpulse(ctx, 2.0); // 2 seconds tail
    }
  }

  private static generateNoiseImpulse(ctx: BaseAudioContext, duration: number) {
    const length = ctx.sampleRate * duration;
    const impulse = ctx.createBuffer(2, length, ctx.sampleRate);
    for (let i = 0; i < 2; i++) {
      const channelData = impulse.getChannelData(i);
      for (let j = 0; j < length; j++) {
        channelData[j] = (Math.random() * 2 - 1) * Math.pow(1 - j / length, 2); // Exponential decay
      }
    }
    return impulse;
  }

  rebuildChain(effects: Effect[]) {
    // 1. Disconnect everything
    this.inputNode.disconnect();
    this.effectNodes.forEach(node => {
      node.outNode.disconnect();
    });
    this.effectNodes = [];

    const enabledEffects = effects.filter(e => e.enabled);

    if (enabledEffects.length === 0) {
      this.inputNode.connect(this.outputNode);
      return;
    }

    // 2. Build new nodes
    enabledEffects.forEach(effect => {
      let inNode: AudioNode, outNode: AudioNode;

      if (effect.type === 'eq') {
        const eq = effect as EQEffect;
        const filters = eq.bands.map(band => {
          const filter = this.context.createBiquadFilter();
          filter.type = band.type;
          filter.frequency.value = band.frequency;
          filter.gain.value = band.gain;
          filter.Q.value = band.Q;
          return filter;
        });
        
        if (filters.length > 0) {
          for (let i = 0; i < filters.length - 1; i++) {
            filters[i].connect(filters[i + 1]);
          }
          inNode = filters[0];
          outNode = filters[filters.length - 1];
        } else {
          // Dummy passthrough
          inNode = outNode = this.context.createGain();
        }

      } else if (effect.type === 'compressor') {
        const comp = effect as CompressorEffect;
        const compressor = this.context.createDynamicsCompressor();
        compressor.threshold.value = comp.threshold;
        compressor.ratio.value = comp.ratio;
        compressor.attack.value = comp.attack;
        compressor.release.value = comp.release;
        
        const makeup = this.context.createGain();
        makeup.gain.value = Math.pow(10, comp.makeupGain / 20); // dB to linear
        
        compressor.connect(makeup);
        inNode = compressor;
        outNode = makeup;

      } else if (effect.type === 'reverb') {
        const rev = effect as ReverbEffect;
        const convolver = this.context.createConvolver();
        if (EffectChain.impulseBuffer) convolver.buffer = EffectChain.impulseBuffer;
        
        const dryGain = this.context.createGain();
        const wetGain = this.context.createGain();
        const inputSplit = this.context.createGain();
        const outputMix = this.context.createGain();

        dryGain.gain.value = rev.dry;
        wetGain.gain.value = rev.wet;

        inputSplit.connect(dryGain);
        inputSplit.connect(convolver);
        
        convolver.connect(wetGain);
        
        dryGain.connect(outputMix);
        wetGain.connect(outputMix);

        inNode = inputSplit;
        outNode = outputMix;

      } else if (effect.type === 'delay') {
        const del = effect as DelayEffect;
        
        const inputSplit = this.context.createGain();
        const outputMix = this.context.createGain();
        
        const dryGain = this.context.createGain();
        dryGain.gain.value = del.dry;
        
        const wetGain = this.context.createGain();
        wetGain.gain.value = del.wet;
        
        const delayNode = this.context.createDelay(5.0);
        delayNode.delayTime.value = del.time;
        
        const feedbackNode = this.context.createGain();
        feedbackNode.gain.value = del.feedback;

        // Routing
        inputSplit.connect(dryGain);
        inputSplit.connect(delayNode);
        
        delayNode.connect(wetGain);
        delayNode.connect(feedbackNode);
        feedbackNode.connect(delayNode); // feedback loop
        
        dryGain.connect(outputMix);
        wetGain.connect(outputMix);

        inNode = inputSplit;
        outNode = outputMix;
      } else {
         // Fallback
         inNode = outNode = this.context.createGain();
      }

      this.effectNodes.push({ id: effect.id, inNode, outNode });
    });

    // 3. Connect the chain
    this.inputNode.connect(this.effectNodes[0].inNode);
    for (let i = 0; i < this.effectNodes.length - 1; i++) {
      this.effectNodes[i].outNode.connect(this.effectNodes[i + 1].inNode);
    }
    this.effectNodes[this.effectNodes.length - 1].outNode.connect(this.outputNode);
  }

  dispose() {
    this.inputNode.disconnect();
    this.effectNodes.forEach(node => node.outNode.disconnect());
    this.outputNode.disconnect();
  }
}
