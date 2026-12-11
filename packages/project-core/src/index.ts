import { openDB, DBSchema, IDBPDatabase } from 'idb';
import { Project, Track, Clip } from '@sargam/shared-types';

interface SargamDB extends DBSchema {
  projects: {
    key: string;
    value: Project;
  };
  audioFiles: {
    key: string;
    value: { id: string; buffer: ArrayBuffer; mimeType: string };
  };
}

class ProjectManager {
  private dbPromise: Promise<IDBPDatabase<SargamDB>>;

  constructor() {
    this.dbPromise = openDB<SargamDB>('sargam-db', 1, {
      upgrade(db) {
        db.createObjectStore('projects', { keyPath: 'id' });
        db.createObjectStore('audioFiles', { keyPath: 'id' });
      },
    });
  }

  async saveProject(project: Project) {
    const db = await this.dbPromise;
    project.updatedAt = Date.now();
    await db.put('projects', project);
  }

  async loadProject(id: string): Promise<Project | undefined> {
    const db = await this.dbPromise;
    return db.get('projects', id);
  }

  async getAllProjects(): Promise<Project[]> {
    const db = await this.dbPromise;
    return db.getAll('projects');
  }

  async createNewProject(name: string): Promise<Project> {
    const p: Project = {
      id: crypto.randomUUID(),
      name,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      bpm: 120,
      ppq: 96,
      timeSignature: [4, 4],
      tracks: []
    };
    await this.saveProject(p);
    return p;
  }
  
  async deleteProject(id: string) {
    const db = await this.dbPromise;
    await db.delete('projects', id);
  }

  async saveAudioFile(id: string, buffer: ArrayBuffer, mimeType: string) {
    const db = await this.dbPromise;
    await db.put('audioFiles', { id, buffer, mimeType });
  }

  async loadAudioFile(id: string): Promise<{buffer: ArrayBuffer, mimeType: string} | undefined> {
    const db = await this.dbPromise;
    const item = await db.get('audioFiles', id);
    if (!item) return undefined;
    return { buffer: item.buffer, mimeType: item.mimeType };
  }

  // Phase 22 - Snapshots
  async createSnapshot(projectId: string, name: string): Promise<void> {
    const project = await this.loadProject(projectId);
    if (!project) return;
    
    if (!project.snapshots) project.snapshots = [];
    
    // Deep clone to save state (naive approach for prototype)
    const state = JSON.parse(JSON.stringify(project));
    delete state.snapshots; // Don't nest snapshots
    
    project.snapshots.unshift({
       id: crypto.randomUUID(),
       name,
       timestamp: Date.now(),
       projectState: state
    });
    
    await this.saveProject(project);
  }

  async restoreSnapshot(projectId: string, snapshotId: string): Promise<Project | undefined> {
    const project = await this.loadProject(projectId);
    if (!project || !project.snapshots) return undefined;
    
    const snap = project.snapshots.find(s => s.id === snapshotId);
    if (!snap) return undefined;
    
    const restored = { ...snap.projectState, snapshots: project.snapshots };
    await this.saveProject(restored);
    return restored;
  }

  // Phase 22 - Activity Log
  async logActivity(projectId: string, type: 'Generated' | 'Edited' | 'Exported' | 'Snapshotted', description: string) {
    const project = await this.loadProject(projectId);
    if (!project) return;
    
    if (!project.activityLog) project.activityLog = [];
    
    project.activityLog.unshift({
       id: crypto.randomUUID(),
       type,
       timestamp: Date.now(),
       description
    });
    
    // Keep last 50 events
    if (project.activityLog.length > 50) {
       project.activityLog = project.activityLog.slice(0, 50);
    }
    
    await this.saveProject(project);
  }
}

export const projectManager = new ProjectManager();

export const createDefaultTrack = (name: string, type: 'audio' | 'midi' = 'audio'): Track => ({
  id: crypto.randomUUID(),
  name,
  type,
  instrument: type === 'midi' ? 'piano' : undefined,
  volume: 1.0,
  pan: 0,
  muted: false,
  solo: false,
  armed: false,
  autoTune: {
    enabled: false,
    key: 'C',
    scale: 'Major',
    mode: 'Classic',
    retuneSpeed: 50,
    humanize: 0,
    correctionStrength: 100
  },
  effects: [],
  clips: []
});
