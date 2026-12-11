import { Project, Track } from '@sargam/shared-types';

export class AudioGraph {
  ctx: AudioContext | OfflineAudioContext;
  masterGain: GainNode;
  trackNodes: Map<string, { gain: GainNode, panner: StereoPannerNode, sends: Map<string, GainNode> }>;
  
  constructor(context?: AudioContext | OfflineAudioContext) {
     this.ctx = context || new window.AudioContext();
     this.masterGain = this.ctx.createGain();
     this.masterGain.connect(this.ctx.destination);
     this.trackNodes = new Map();
  }

  buildGraph(project: Project) {
     // 1. Clear existing nodes (safely disconnect)
     for (const [id, nodes] of this.trackNodes.entries()) {
        nodes.gain.disconnect();
        nodes.panner.disconnect();
        for (const send of nodes.sends.values()) send.disconnect();
     }
     this.trackNodes.clear();

     // 2. Create nodes for all tracks
     for (const track of project.tracks) {
        const panner = this.ctx.createStereoPanner();
        panner.pan.value = track.pan;
        
        const gain = this.ctx.createGain();
        gain.gain.value = track.muted ? 0 : track.volume;
        
        panner.connect(gain);
        this.trackNodes.set(track.id, { gain, panner, sends: new Map() });
     }

     // 3. Wire up routing and sends
     for (const track of project.tracks) {
        const nodes = this.trackNodes.get(track.id);
        if (!nodes) continue;

        // Main routing
        const destId = track.routingDestId || 'master';
        if (destId === 'master') {
           nodes.gain.connect(this.masterGain);
        } else {
           const destNodes = this.trackNodes.get(destId);
           if (destNodes && !this.detectCycle(track.id, destId, project)) {
              nodes.gain.connect(destNodes.panner);
           } else {
              console.warn(`Cycle detected or dest missing for track ${track.id}, routing to master instead`);
              nodes.gain.connect(this.masterGain);
           }
        }

        // Sends
        if (track.sends) {
           for (const send of track.sends) {
              if (!send.enabled) continue;
              const sendDest = this.trackNodes.get(send.destinationId);
              if (sendDest && !this.detectCycle(track.id, send.destinationId, project)) {
                 const sendGain = this.ctx.createGain();
                 sendGain.gain.value = send.level;
                 
                 // Pre/Post Fader logic
                 if (send.preFader) {
                    nodes.panner.connect(sendGain);
                 } else {
                    nodes.gain.connect(sendGain);
                 }
                 
                 sendGain.connect(sendDest.panner);
                 nodes.sends.set(send.destinationId, sendGain);
              }
           }
        }
     }
  }

  private detectCycle(sourceId: string, destId: string, project: Project): boolean {
     // Naive cycle detection
     let currentId = destId;
     const visited = new Set<string>();
     while (currentId !== 'master') {
        if (currentId === sourceId || visited.has(currentId)) return true;
        visited.add(currentId);
        const t = project.tracks.find(tr => tr.id === currentId);
        if (!t) break;
        currentId = t.routingDestId || 'master';
     }
     return false;
  }
}
