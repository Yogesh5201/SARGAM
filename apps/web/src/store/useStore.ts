import { create } from 'zustand';
import { Project, Track, Clip, GenerationJob } from '@sargam/shared-types';
import { projectManager, createDefaultTrack } from '@sargam/project-core';
import { engine } from '@sargam/audio-core';

import { SystemMetrics } from '@sargam/shared-types';
import { globalWorkerPool } from '@sargam/audio-core';

interface AppState {
  appMode: 'songmaker' | 'studio';
  syncStatus: 'saved' | 'saving' | 'offline';
  systemMetrics: SystemMetrics;
  toasts: { id: string; message: string; type: 'info' | 'error' | 'success' }[];
  addToast: (message: string, type?: 'info' | 'error' | 'success') => void;
  removeToast: (id: string) => void;
  setAppMode: (mode: 'songmaker' | 'studio') => void;
  generations: GenerationJob[];
  addGeneration: (job: GenerationJob) => void;
  updateGeneration: (job: GenerationJob) => void;
  project: Project | null;
  past: Project[];
  future: Project[];
  
  isPlaying: boolean;
  playheadTime: number;
  pixelsPerSecond: number; // Zoom level
  
  // Selection
  selectedTrackId: string | null;
  selectedClipIds: string[];
  setSelectedTrackId: (id: string | null) => void;
  setSelectedClipIds: (ids: string[]) => void;
  
  // Undo/Redo/Snapshots
  undo: () => void;
  redo: () => void;
  saveState: (newProject: Project) => void;
  createSnapshot: (name: string) => void;
  restoreSnapshot: (snapshotId: string) => void;

  // Actions
  loadProject: (id: string) => Promise<void>;
  createProject: (name: string) => Promise<void>;
  updateProjectName: (name: string) => void;
  addTrack: (name: string, type?: 'audio' | 'midi') => void;
  deleteTrack: (trackId: string) => void;
  reorderTracks: (startIndex: number, endIndex: number) => void;
  
  addClipToTrack: (trackId: string, clip: Clip) => void;
  updateClip: (trackId: string, clipId: string, updates: Partial<Clip>) => void;
  deleteClip: (trackId: string, clipId: string) => void;
  duplicateClip: (trackId: string, clipId: string) => void;
  splitClip: (trackId: string, clipId: string, splitTime: number) => void;
  
  updateTrackVolume: (trackId: string, volume: number) => void;
  updateTrackPan: (trackId: string, pan: number) => void;
  toggleTrackMute: (trackId: string) => void;
  toggleTrackSolo: (trackId: string) => void;
  toggleTrackArm: (trackId: string) => void;
  updateTrackAutoTune: (trackId: string, settings: Partial<Track['autoTune']>) => void;
  
  activeWorkspace: 'studio' | 'songmaker';
  setActiveWorkspace: (ws: 'studio' | 'songmaker') => void;
  
  showAIProducerPanel: boolean;
  setShowAIProducerPanel: (show: boolean) => void;

  updateProjectAI: (aiUpdates: Partial<Pick<Project, 'aiMetadata' | 'lyrics' | 'structure' | 'generationHistory'>>) => void;
  
  // Timeline
  setPixelsPerSecond: (pps: number) => void;
  
  // Transport
  togglePlay: () => void;
  stop: () => void;
  seek: (time: number) => void;
  updatePlayhead: (time: number) => void;
}

export const useStore = create<AppState>((set, get) => ({
  appMode: 'songmaker',
  syncStatus: 'saved',
  systemMetrics: { cpuUsage: 0, memoryUsageMb: 120, activeWorkers: 0 },
  toasts: [],
  addToast: (message, type = 'info') => {
    const id = crypto.randomUUID();
    set(s => ({ toasts: [...s.toasts, { id, message, type }] }));
    setTimeout(() => get().removeToast(id), 5000);
  },
  removeToast: (id) => set(s => ({ toasts: s.toasts.filter(t => t.id !== id) })),
  setAppMode: (mode) => set({ appMode: mode }),
  generations: [],
  addGeneration: (job) => set(s => ({ generations: [job, ...s.generations] })),
  updateGeneration: (job) => set(s => ({ generations: s.generations.map(g => g.id === job.id ? job : g) })),

  activeWorkspace: 'studio',
  setActiveWorkspace: (ws) => set({ activeWorkspace: ws }),
  
  showAIProducerPanel: false,
  setShowAIProducerPanel: (show) => set({ showAIProducerPanel: show }),
  
  project: null,
  past: [],
  future: [],
  isPlaying: false,
  playheadTime: 0,
  pixelsPerSecond: 100,
  
  selectedTrackId: null,
  selectedClipIds: [],
  setSelectedTrackId: (id) => set({ selectedTrackId: id }),
  setSelectedClipIds: (ids) => set({ selectedClipIds: ids }),

  saveState: (newProject: Project) => {
    const { project, past } = get();
    if (!project) return;
    
    set({ syncStatus: 'saving' });
    
    set({
      project: newProject,
      past: [...past, project].slice(-50), // keep last 50 states
      future: []
    });
    
    projectManager.saveProject(newProject).then(() => {
       setTimeout(() => set({ syncStatus: 'saved' }), 800); // Simulate network latency
    }).catch(() => {
       set({ syncStatus: 'offline' });
    });
  },

  createSnapshot: (name: string) => {
    const { project, saveState } = get();
    if (!project) return;
    const snap = {
      id: crypto.randomUUID(),
      name,
      timestamp: Date.now(),
      tracks: JSON.parse(JSON.stringify(project.tracks)) // deep copy
    };
    saveState({
      ...project,
      snapshots: [...(project.snapshots || []), snap]
    });
  },

  restoreSnapshot: (snapshotId: string) => {
    const { project, saveState } = get();
    if (!project || !project.snapshots) return;
    const snap = project.snapshots.find(s => s.id === snapshotId);
    if (!snap) return;
    // We want to restore tracks but keep the snapshot list
    saveState({
      ...project,
      tracks: JSON.parse(JSON.stringify(snap.tracks))
    });
    // Update engine
    const anySolo = snap.tracks.some(t => t.solo);
    snap.tracks.forEach(t => engine.updateTrack(t, t.solo, anySolo));
  },

  undo: () => {
    const { past, future, project } = get();
    if (past.length === 0 || !project) return;
    const previous = past[past.length - 1];
    const newPast = past.slice(0, past.length - 1);
    
    // Update engine state
    const anySolo = previous.tracks.some(t => t.solo);
    previous.tracks.forEach(t => engine.updateTrack(t, t.solo, anySolo));
    
    set({ project: previous, past: newPast, future: [project, ...future] });
    projectManager.saveProject(previous);
  },

  redo: () => {
    const { past, future, project } = get();
    if (future.length === 0 || !project) return;
    const next = future[0];
    const newFuture = future.slice(1);
    
    // Update engine state
    const anySolo = next.tracks.some(t => t.solo);
    next.tracks.forEach(t => engine.updateTrack(t, t.solo, anySolo));
    
    set({ project: next, past: [...past, project], future: newFuture });
    projectManager.saveProject(next);
  },

  loadProject: async (id: string) => {
    const project = await projectManager.loadProject(id);
    if (project) {
       if (project.bpm === undefined) project.bpm = 120;
       if (project.ppq === undefined) project.ppq = 96;
       if (project.timeSignature === undefined) project.timeSignature = [4, 4];
       
       // Fill missing defaults from phase 1 & 2
       project.tracks.forEach(t => { 
         if(t.armed === undefined) t.armed = false;
         if(t.autoTune === undefined) t.autoTune = { enabled: false, key: 'C', scale: 'Major', mode: 'Classic', retuneSpeed: 50, humanize: 0, correctionStrength: 100 };
         if(!t.effects) t.effects = [];
         t.clips.forEach(c => { if(c.fadeIn===undefined)c.fadeIn=0; if(c.fadeOut===undefined)c.fadeOut=0; }) 
       });
       set({ project, playheadTime: 0, isPlaying: false, past: [], future: [], selectedTrackId: null, selectedClipIds: [] });
    }
  },

  createProject: async (name: string) => {
    const project = await projectManager.createNewProject(name);
    set({ project, playheadTime: 0, isPlaying: false, past: [], future: [], selectedTrackId: null, selectedClipIds: [] });
  },
  
  updateProjectName: (name: string) => {
    const { project, saveState } = get();
    if (!project) return;
    saveState({ ...project, name });
  },

  addTrack: (name: string, type: 'audio' | 'midi' = 'audio') => {
    const { project, saveState } = get();
    if (!project) return;
    const newTrack = createDefaultTrack(name, type);
    newTrack.armed = false;
    saveState({ ...project, tracks: [...project.tracks, newTrack] });
  },
  
  deleteTrack: (trackId: string) => {
    const { project, saveState } = get();
    if (!project) return;
    saveState({ ...project, tracks: project.tracks.filter(t => t.id !== trackId) });
    engine.removeTrack(trackId);
  },

  reorderTracks: (startIndex: number, endIndex: number) => {
    const { project, saveState } = get();
    if (!project) return;
    const result = Array.from(project.tracks);
    const [removed] = result.splice(startIndex, 1);
    result.splice(endIndex, 0, removed);
    saveState({ ...project, tracks: result });
  },

  addClipToTrack: (trackId: string, clip: Clip) => {
    const { project, saveState } = get();
    if (!project) return;
    const newTracks = project.tracks.map(t => {
      if (t.id === trackId) {
        return { ...t, clips: [...t.clips, clip] };
      }
      return t;
    });
    saveState({ ...project, tracks: newTracks });
  },
  
  updateClip: (trackId: string, clipId: string, updates: Partial<Clip>) => {
    const { project, saveState } = get();
    if (!project) return;
    const newTracks = project.tracks.map(t => {
      if (t.id === trackId) {
        return { ...t, clips: t.clips.map(c => c.id === clipId ? { ...c, ...updates } : c) };
      }
      return t;
    });
    saveState({ ...project, tracks: newTracks });
  },

  deleteClip: (trackId: string, clipId: string) => {
    const { project, saveState } = get();
    if (!project) return;
    const newTracks = project.tracks.map(t => {
      if (t.id === trackId) {
        return { ...t, clips: t.clips.filter(c => c.id !== clipId) };
      }
      return t;
    });
    saveState({ ...project, tracks: newTracks });
  },

  duplicateClip: (trackId: string, clipId: string) => {
     const { project, saveState } = get();
     if (!project) return;
     let copiedClip: Clip | null = null;
     const newTracks = project.tracks.map(t => {
       if (t.id === trackId) {
         const clip = t.clips.find(c => c.id === clipId);
         if (clip) {
           copiedClip = { ...clip, id: crypto.randomUUID(), startTime: clip.startTime + clip.duration + 0.1 };
           return { ...t, clips: [...t.clips, copiedClip] };
         }
       }
       return t;
     });
     if (copiedClip) saveState({ ...project, tracks: newTracks });
  },

  splitClip: (trackId: string, clipId: string, splitTime: number) => {
    const { project, saveState } = get();
    if (!project) return;
    const newTracks = project.tracks.map(t => {
      if (t.id === trackId) {
        const clip = t.clips.find(c => c.id === clipId);
        if (clip && splitTime > clip.startTime && splitTime < clip.startTime + clip.duration) {
          const splitOffset = splitTime - clip.startTime;
          
          const clip1: Clip = { ...clip, duration: splitOffset };
          const clip2: Clip = { 
            ...clip, 
            id: crypto.randomUUID(), 
            startTime: splitTime, 
            offset: clip.offset + splitOffset,
            duration: clip.duration - splitOffset 
          };
          
          return { ...t, clips: [...t.clips.filter(c => c.id !== clipId), clip1, clip2] };
        }
      }
      return t;
    });
    saveState({ ...project, tracks: newTracks });
  },

  updateTrackVolume: (trackId: string, volume: number) => {
    const { project, saveState } = get();
    if (!project) return;
    const newTracks = project.tracks.map(t => t.id === trackId ? { ...t, volume } : t);
    saveState({ ...project, tracks: newTracks });
    
    const track = newTracks.find(t => t.id === trackId);
    if (track) engine.updateTrack(track, track.solo, newTracks.some(t => t.solo));
  },

  updateTrackPan: (trackId: string, pan: number) => {
    const { project, saveState } = get();
    if (!project) return;
    const newTracks = project.tracks.map(t => t.id === trackId ? { ...t, pan } : t);
    saveState({ ...project, tracks: newTracks });
    
    const track = newTracks.find(t => t.id === trackId);
    if (track) engine.updateTrack(track, track.solo, newTracks.some(t => t.solo));
  },

  toggleTrackMute: (trackId: string) => {
    const { project, saveState } = get();
    if (!project) return;
    const newTracks = project.tracks.map(t => t.id === trackId ? { ...t, muted: !t.muted } : t);
    saveState({ ...project, tracks: newTracks });
    
    const track = newTracks.find(t => t.id === trackId);
    if (track) engine.updateTrack(track, track.solo, newTracks.some(t => t.solo));
  },

  toggleTrackSolo: (trackId: string) => {
    const { project, saveState } = get();
    if (!project) return;
    const newTracks = project.tracks.map(t => t.id === trackId ? { ...t, solo: !t.solo } : t);
    saveState({ ...project, tracks: newTracks });
    
    const anySolo = newTracks.some(t => t.solo);
    newTracks.forEach(t => engine.updateTrack(t, t.solo, anySolo));
  },
  
  toggleTrackArm: (trackId: string) => {
    const { project, saveState } = get();
    if (!project) return;
    const newTracks = project.tracks.map(t => t.id === trackId ? { ...t, armed: !t.armed } : { ...t, armed: false });
    saveState({ ...project, tracks: newTracks });
  },
  
  updateTrackAutoTune: (trackId: string, settings: Partial<Track['autoTune']>) => {
    const { project, saveState } = get();
    if (!project) return;
    const newTracks = project.tracks.map(t => {
      if (t.id === trackId) {
        const currentAT = t.autoTune || { enabled: false, key: 'C', scale: 'Major', mode: 'Classic', retuneSpeed: 50, humanize: 0, correctionStrength: 100 };
        return { ...t, autoTune: { ...currentAT, ...settings } };
      }
      return t;
    });
    saveState({ ...project, tracks: newTracks });
    
    // Update live engine
    const track = newTracks.find(t => t.id === trackId);
    if (track && track.autoTune) {
      const atNode = engine.getTrackAutoTune(track.id);
      if (atNode) atNode.port.postMessage({ type: 'config', ...track.autoTune });
    }
  },

  updateProjectAI: (aiUpdates) => {
    const { project, saveState } = get();
    if (!project) return;
    saveState({ ...project, ...aiUpdates });
  },

  setPixelsPerSecond: (pps: number) => set({ pixelsPerSecond: pps }),

  togglePlay: () => {
    const { isPlaying, project, playheadTime } = get();
    if (!project) return;
    if (isPlaying) {
      engine.pause();
      set({ isPlaying: false, playheadTime: engine.getCurrentTime() });
    } else {
      engine.play(project.tracks, playheadTime);
      set({ isPlaying: true });
    }
  },

  stop: () => {
    engine.stop();
    set({ isPlaying: false, playheadTime: 0 });
  },

  seek: (time: number) => {
    const { project } = get();
    if (project) {
      engine.seek(time, project.tracks);
    }
    set({ playheadTime: time });
  },
  
  updatePlayhead: (time: number) => {
    set({ playheadTime: time });
  }
}));
