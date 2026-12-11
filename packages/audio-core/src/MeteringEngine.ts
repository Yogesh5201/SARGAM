export class MeteringEngine {
  private analyser: AnalyserNode;
  private dataArray: Uint8Array;
  
  constructor(ctx: AudioContext, source: AudioNode) {
     this.analyser = ctx.createAnalyser();
     this.analyser.fftSize = 256;
     this.dataArray = new Uint8Array(this.analyser.frequencyBinCount);
     source.connect(this.analyser);
  }

  getSpectrumData(): Uint8Array {
     this.analyser.getByteFrequencyData(this.dataArray);
     return this.dataArray;
  }
}
