import { Project } from '@sargam/shared-types';
import { AudioGraph } from './AudioGraph';

export class ExportEngine {
  static async renderProject(project: Project): Promise<Blob> {
     // Calculate total duration (naive max clip end time)
     let duration = 10; 
     for (const t of project.tracks) {
        for (const c of t.clips) {
           if (c.startTime + c.duration > duration) duration = c.startTime + c.duration;
        }
     }
     
     // Pad with 1 second
     duration += 1;

     const sampleRate = 44100;
     const offlineCtx = new window.OfflineAudioContext(2, sampleRate * duration, sampleRate);
     
     const graph = new AudioGraph(offlineCtx);
     graph.buildGraph(project);

     // Simulate clip playback (stubbed since we don't have real audio decoders in this mock phase)
     for (const track of project.tracks) {
        const nodes = graph.trackNodes.get(track.id);
        if (!nodes) continue;
        
        for (const clip of track.clips) {
           if (clip.isMidi) {
              const osc = offlineCtx.createOscillator();
              osc.type = 'square';
              osc.frequency.value = 440;
              osc.connect(nodes.panner);
              osc.start(clip.startTime);
              osc.stop(clip.startTime + clip.duration);
           }
        }
     }

     const renderedBuffer = await offlineCtx.startRendering();
     
     // Convert to WAV
     return this.bufferToWav(renderedBuffer);
  }

  private static bufferToWav(abuffer: AudioBuffer): Blob {
    let numOfChan = abuffer.numberOfChannels,
        length = abuffer.length * numOfChan * 2 + 44,
        buffer = new ArrayBuffer(length),
        view = new DataView(buffer),
        channels = [], i, sample,
        offset = 0,
        pos = 0;

    // write WAVE header
    setUint32(0x46464952); // "RIFF"
    setUint32(length - 8); // file length - 8
    setUint32(0x45564157); // "WAVE"
    setUint32(0x20746d66); // "fmt " chunk
    setUint32(16); // length = 16
    setUint16(1); // PCM (uncompressed)
    setUint16(numOfChan);
    setUint32(abuffer.sampleRate);
    setUint32(abuffer.sampleRate * 2 * numOfChan); // avg. bytes/sec
    setUint16(numOfChan * 2); // block-align
    setUint16(16); // 16-bit
    setUint32(0x61746164); // "data" - chunk
    setUint32(length - pos - 4); // chunk length

    for(i = 0; i < abuffer.numberOfChannels; i++) channels.push(abuffer.getChannelData(i));

    while(pos < length) {
       for(i = 0; i < numOfChan; i++) {
          sample = Math.max(-1, Math.min(1, channels[i][offset])); // clamp
          sample = (0.5 + sample < 0 ? sample * 32768 : sample * 32767)|0;
          view.setInt16(pos, sample, true); 
          pos += 2;
       }
       offset++
    }

    return new Blob([buffer], {type: "audio/wav"});

    function setUint16(data: number) { view.setUint16(pos, data, true); pos += 2; }
    function setUint32(data: number) { view.setUint32(pos, data, true); pos += 4; }
  }
}
