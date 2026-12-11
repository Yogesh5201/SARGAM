import { Track, Clip } from '@sargam/shared-types';
export * from './EffectChain';
export * from './PitchAnalyzer';
export * from './VocalAligner';
export * from './IntelligenceEngine';
import { EffectChain, BaseAudioContext } from './EffectChain';
import { Synthesizer, MusicalTime } from '@sargam/midi-core';

export class AudioEngine {
  public ctx: AudioContext;
  private masterGain: GainNode;
  public buffers: Map<string, AudioBuffer> = new Map();
  
  // Track routing
  private trackGains: Map<string, GainNode> = new Map();
  private trackPanners: Map<string, StereoPannerNode> = new Map();
  private trackAutoTunes: Map<string, AudioWorkletNode> = new Map();
  private trackEffects: Map<string, EffectChain> = new Map();
  private trackSynths: Map<string, Synthesizer> = new Map(); // MIDI Synthesizers

  // Playback state
  private sourceNodes: Map<string, AudioBufferSourceNode[]> = new Map();
  private isPlaying: boolean = false;
  private startTime: number = 0;
  private pauseTime: number = 0;

  constructor() {
    this.ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    this.masterGain = this.ctx.createGain();
    this.masterGain.connect(this.ctx.destination);
    
    // Pre-generate reverb noise impulse
    EffectChain.loadImpulseResponse(this.ctx, '');
  }

  async initialize() {
    if (this.ctx.state === 'suspended') {
      await this.ctx.resume();
    }
    try {
      await this.ctx.audioWorklet.addModule('/autotune-worklet.js');
    } catch (e) {
      console.warn("Failed to load autotune worklet, maybe already loaded", e);
    }
  }

  async loadAudio(url: string): Promise<AudioBuffer> {
    if (this.buffers.has(url)) {
      return this.buffers.get(url)!;
    }
    const response = await fetch(url);
    const arrayBuffer = await response.arrayBuffer();
    const audioBuffer = await this.ctx.decodeAudioData(arrayBuffer);
    this.buffers.set(url, audioBuffer);
    return audioBuffer;
  }
  
  public getAudioBuffer(url: string): AudioBuffer | undefined {
    return this.buffers.get(url);
  }

  public getTrackAutoTune(trackId: string): AudioWorkletNode | undefined {
    return this.trackAutoTunes.get(trackId);
  }

  // --- Track Management ---

  createTrackNodes(track: Track, context: BaseAudioContext = this.ctx, destination: AudioNode = this.masterGain) {
    if (this.trackGains.has(track.id) && context === this.ctx) return;
    
    const gainNode = context.createGain();
    const pannerNode = context.createStereoPanner();
    const effectChain = new EffectChain(context);
    let autoTuneNode: AudioWorkletNode | null = null;
    
    try {
       autoTuneNode = new AudioWorkletNode(context, 'autotune-processor');
    } catch (e) {
       console.error("AutoTune node creation failed. Worklet may not be loaded.", e);
    }
    
    gainNode.gain.value = track.muted ? 0 : track.volume;
    pannerNode.pan.value = track.pan;
    
    // Apply effects
    effectChain.rebuildChain(track.effects || []);
    
    // Connect routing: AutoTune -> EffectChain -> Panner -> Gain -> Dest
    if (autoTuneNode) {
       autoTuneNode.connect(effectChain.inputNode);
       if (track.autoTune) {
         autoTuneNode.port.postMessage({ type: 'config', ...track.autoTune });
       }
    }
    
    effectChain.outputNode.connect(pannerNode);
    pannerNode.connect(gainNode);
    gainNode.connect(destination);
    
    if (context === this.ctx) {
      this.trackGains.set(track.id, gainNode);
      this.trackPanners.set(track.id, pannerNode);
      this.trackEffects.set(track.id, effectChain);
      if (autoTuneNode) {
        this.trackAutoTunes.set(track.id, autoTuneNode);
      }
      if (track.type === 'midi') {
        // Connect synth directly into effect chain
        const synth = new Synthesizer(context, autoTuneNode || effectChain.inputNode);
        this.trackSynths.set(track.id, synth);
      }
    }
    
    // For offline rendering we need to return the synth
    let synth: Synthesizer | undefined;
    if (context !== this.ctx && track.type === 'midi') {
      synth = new Synthesizer(context, autoTuneNode || effectChain.inputNode);
    }
    
    return { gainNode, pannerNode, autoTuneNode, effectChain, synth };
  }

  updateTrack(track: Track, isSoloed: boolean, anySoloActive: boolean) {
    const gainNode = this.trackGains.get(track.id);
    const pannerNode = this.trackPanners.get(track.id);
    const autoTuneNode = this.trackAutoTunes.get(track.id);
    const effectChain = this.trackEffects.get(track.id);
    if (!gainNode || !pannerNode) return;

    pannerNode.pan.value = track.pan;

    if (track.muted || (anySoloActive && !isSoloed)) {
      gainNode.gain.value = 0;
    } else {
      gainNode.gain.value = track.volume;
    }

    if (autoTuneNode && track.autoTune) {
      autoTuneNode.port.postMessage({ type: 'config', ...track.autoTune });
    }
    
    if (effectChain && track.effects) {
      effectChain.rebuildChain(track.effects);
    }
  }

  removeTrack(trackId: string) {
    const gain = this.trackGains.get(trackId);
    const panner = this.trackPanners.get(trackId);
    const atNode = this.trackAutoTunes.get(trackId);
    const effectChain = this.trackEffects.get(trackId);
    
    if (effectChain) {
      effectChain.dispose();
      this.trackEffects.delete(trackId);
    }
    if (atNode) {
      atNode.disconnect();
      this.trackAutoTunes.delete(trackId);
    }
    if (panner) panner.disconnect();
    if (gain) gain.disconnect();
    
    this.trackGains.delete(trackId);
    this.trackPanners.delete(trackId);
    this.stopTrackSources(trackId);
    const synth = this.trackSynths.get(trackId);
    if (synth) {
      synth.stopAll();
      this.trackSynths.delete(trackId);
    }
  }

  // --- Playback Scheduling ---
  
  private scheduleClip(
    clip: Clip, 
    context: BaseAudioContext, 
    trackPanner: AudioNode, 
    playbackStartTime: number, 
    timelineFromTime: number,
    trackSourcesList?: AudioBufferSourceNode[],
    autoTuneNode?: AudioNode,
    effectChainInputNode?: AudioNode,
    synth?: Synthesizer,
    bpm: number = 120,
    ppq: number = 96,
    instrument?: string
  ) {
    if (clip.startTime + clip.duration <= timelineFromTime) return;

    if (clip.isMidi && synth && clip.notes) {
      // Schedule MIDI Notes
      for (const note of clip.notes) {
        const noteStartOffsetSeconds = MusicalTime.ticksToSeconds(note.startTick, bpm, ppq);
        const noteDurationSeconds = MusicalTime.ticksToSeconds(note.durationTicks, bpm, ppq);
        const absoluteNoteStartTime = clip.startTime + noteStartOffsetSeconds;
        
        if (absoluteNoteStartTime + noteDurationSeconds <= timelineFromTime) continue; // Note is before playhead
        
        // Calculate when it should play in AudioContext time
        let playTime = absoluteNoteStartTime;
        let duration = noteDurationSeconds;
        
        if (absoluteNoteStartTime < timelineFromTime) {
           const diff = timelineFromTime - absoluteNoteStartTime;
           playTime = timelineFromTime;
           duration -= diff;
        }
        
        const contextStartTime = playbackStartTime + playTime;
        // Schedule on Synth
        const id = `${clip.id}_${note.id}_${Math.random()}`;
        synth.noteOn(id, note.pitch, note.velocity, instrument as any || 'piano', contextStartTime);
        synth.noteOff(id, contextStartTime + duration, instrument as any || 'piano');
      }
      return;
    }

    const buffer = this.buffers.get(clip.source);
    if (!buffer) return;

    const source = context.createBufferSource();
    source.buffer = buffer;
    
    const gain = context.createGain();
    gain.gain.value = clip.volume;
    
    source.connect(gain);
    if (autoTuneNode) {
      gain.connect(autoTuneNode);
    } else if (effectChainInputNode) {
      gain.connect(effectChainInputNode);
    } else {
      gain.connect(trackPanner);
    }

    let startOffset = clip.offset;
    let playTime = clip.startTime;
    let duration = clip.duration;

    if (clip.startTime < timelineFromTime) {
       const diff = timelineFromTime - clip.startTime;
       startOffset += diff;
       playTime = timelineFromTime;
       duration -= diff;
    }

    const contextStartTime = playbackStartTime + playTime;
    
    // Apply Fades
    if (clip.fadeIn > 0 && playTime < clip.startTime + clip.fadeIn) {
      const fadeStartOffset = playTime - clip.startTime;
      const currentFadeGain = (fadeStartOffset / clip.fadeIn) * clip.volume;
      gain.gain.setValueAtTime(currentFadeGain, contextStartTime);
      gain.gain.linearRampToValueAtTime(clip.volume, playbackStartTime + clip.startTime + clip.fadeIn);
    }
    
    if (clip.fadeOut > 0) {
      const fadeOutStartTime = clip.startTime + clip.duration - clip.fadeOut;
      if (playTime < fadeOutStartTime) {
        gain.gain.setValueAtTime(clip.volume, playbackStartTime + fadeOutStartTime);
        gain.gain.linearRampToValueAtTime(0, playbackStartTime + clip.startTime + clip.duration);
      } else {
        const fadeOutProgress = (playTime - fadeOutStartTime) / clip.fadeOut;
        const currentFadeGain = (1 - fadeOutProgress) * clip.volume;
        gain.gain.setValueAtTime(currentFadeGain, contextStartTime);
        gain.gain.linearRampToValueAtTime(0, playbackStartTime + clip.startTime + clip.duration);
      }
    }

    source.start(contextStartTime, startOffset, duration);
    if (trackSourcesList) trackSourcesList.push(source);
  }

  // --- Transport ---

  play(tracks: Track[], fromTime: number, bpm: number = 120, ppq: number = 96) {
    if (this.isPlaying) return;
    this.isPlaying = true;
    this.pauseTime = fromTime;
    this.startTime = this.ctx.currentTime - fromTime;

    const anySoloActive = tracks.some(t => t.solo);

    tracks.forEach(track => {
      this.createTrackNodes(track);
      this.updateTrack(track, track.solo, anySoloActive);
      
      const trackSources: AudioBufferSourceNode[] = [];
      const trackPanner = this.trackPanners.get(track.id)!;
      const autoTuneNode = this.trackAutoTunes.get(track.id);
      const effectChain = this.trackEffects.get(track.id);
      const synth = this.trackSynths.get(track.id);
      
      track.clips.forEach(clip => {
        this.scheduleClip(clip, this.ctx, trackPanner, this.startTime, fromTime, trackSources, autoTuneNode, effectChain?.inputNode, synth, bpm, ppq, track.instrument);
      });
      
      this.sourceNodes.set(track.id, trackSources);
    });
  }

  pause() {
    if (!this.isPlaying) return;
    this.isPlaying = false;
    this.pauseTime = this.ctx.currentTime - this.startTime;
    this.stopAllSources();
  }

  stop() {
    this.isPlaying = false;
    this.pauseTime = 0;
    this.stopAllSources();
  }

  getCurrentTime(): number {
    if (this.isPlaying) {
      return this.ctx.currentTime - this.startTime;
    }
    return this.pauseTime;
  }

  seek(time: number, tracks: Track[]) {
    const wasPlaying = this.isPlaying;
    if (wasPlaying) {
      this.pause();
    }
    this.pauseTime = time;
    if (wasPlaying) {
      this.play(tracks, time);
    }
  }

  private stopTrackSources(trackId: string) {
    const sources = this.sourceNodes.get(trackId);
    if (sources) {
      sources.forEach(s => {
        try { s.stop(); s.disconnect(); } catch (e) {}
      });
      this.sourceNodes.delete(trackId);
    }
    const synth = this.trackSynths.get(trackId);
    if (synth) synth.stopAll();
  }

  private stopAllSources() {
    for (const [trackId, sources] of this.sourceNodes.entries()) {
      sources.forEach(s => {
        try { s.stop(); s.disconnect(); } catch (e) {}
      });
    }
    this.sourceNodes.clear();
    for (const synth of this.trackSynths.values()) {
      synth.stopAll();
    }
  }

  setMasterVolume(val: number) {
    this.masterGain.gain.value = val;
  }

  // --- Export (Offline Rendering) ---
  
  async exportProject(tracks: Track[], bpm: number = 120, ppq: number = 96): Promise<Blob> {
    // Find total duration
    let maxTime = 0;
    tracks.forEach(t => t.clips.forEach(c => {
      if (c.startTime + c.duration > maxTime) maxTime = c.startTime + c.duration;
    }));
    
    if (maxTime === 0) throw new Error("Project is empty");

    const sampleRate = 44100;
    const offlineCtx = new OfflineAudioContext(2, sampleRate * maxTime, sampleRate);
    try {
      await offlineCtx.audioWorklet.addModule('/autotune-worklet.js');
    } catch(e) {}
    
    const anySoloActive = tracks.some(t => t.solo);
    
    tracks.forEach(track => {
      const nodes = this.createTrackNodes(track, offlineCtx, offlineCtx.destination);
      if (!nodes) return;
      
      nodes.pannerNode.pan.value = track.pan;
      if (track.muted || (anySoloActive && !track.solo)) {
        nodes.gainNode.gain.value = 0;
      } else {
        nodes.gainNode.gain.value = track.volume;
      }
      
      track.clips.forEach(clip => {
        this.scheduleClip(clip, offlineCtx, nodes.pannerNode, 0, 0, undefined, nodes.autoTuneNode || undefined, nodes.effectChain?.inputNode, nodes.synth, bpm, ppq, track.instrument);
      });
    });

    const renderedBuffer = await offlineCtx.startRendering();
    return this.audioBufferToWav(renderedBuffer);
  }

  private audioBufferToWav(buffer: AudioBuffer): Blob {
    const numChannels = buffer.numberOfChannels;
    const sampleRate = buffer.sampleRate;
    const format = 1; // PCM
    const bitDepth = 16;
    
    let result: Float32Array;
    if (numChannels === 2) {
      const left = buffer.getChannelData(0);
      const right = buffer.getChannelData(1);
      result = new Float32Array(left.length + right.length);
      for (let i = 0; i < left.length; i++) {
        result[i * 2] = left[i];
        result[i * 2 + 1] = right[i];
      }
    } else {
      result = buffer.getChannelData(0);
    }

    const dataLength = result.length * (bitDepth / 8);
    const bufferArray = new ArrayBuffer(44 + dataLength);
    const view = new DataView(bufferArray);

    // RIFF chunk descriptor
    this.writeString(view, 0, 'RIFF');
    view.setUint32(4, 36 + dataLength, true);
    this.writeString(view, 8, 'WAVE');
    
    // FMT sub-chunk
    this.writeString(view, 12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, format, true);
    view.setUint16(22, numChannels, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * numChannels * (bitDepth / 8), true);
    view.setUint16(32, numChannels * (bitDepth / 8), true);
    view.setUint16(34, bitDepth, true);
    
    // Data sub-chunk
    this.writeString(view, 36, 'data');
    view.setUint32(40, dataLength, true);

    // Write PCM samples
    let offset = 44;
    for (let i = 0; i < result.length; i++, offset += 2) {
      let s = Math.max(-1, Math.min(1, result[i]));
      view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7FFF, true);
    }

    return new Blob([view], { type: 'audio/wav' });
  }

  private writeString(view: DataView, offset: number, string: string) {
    for (let i = 0; i < string.length; i++) {
      view.setUint8(offset + i, string.charCodeAt(i));
    }
  }
}

export const engine = new AudioEngine();
export * from './HarmonyGenerator';
export * from './AudioGraph';
export * from './ExportEngine';
export * from './MeteringEngine';
export * from './PitchEngine';
export * from './VocalChain';
export * from './MasteringEngine';
export * from './IntelligenceEngine';
export * from './WorkerPool';
