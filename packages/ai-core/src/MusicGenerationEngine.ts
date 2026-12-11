import { SongBlueprint, GenerationJob, Project } from '@sargam/shared-types';

export class MusicGenerationEngine {
  private apiBase = 'http://localhost:8000/api/v1/generation';
  private jobs: Map<string, GenerationJob> = new Map();

  async createBlueprint(prompt: string): Promise<SongBlueprint> {
     const res = await fetch(this.apiBase + '/blueprint', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt })
     });
     if (!res.ok) throw new Error("Failed to parse blueprint");
     return res.json();
  }

  submitJob(projectId: string, blueprint: SongBlueprint, type: 'FullSong' | 'Section' | 'Continuation' | 'Remix', provider: string = 'mock-audio'): GenerationJob {
     const job: GenerationJob = {
        id: 'job_' + Math.random().toString(36).substr(2, 9),
        projectId, type, provider, inputBlueprint: blueprint,
        status: 'Preparing', progress: 0
     };
     this.jobs.set(job.id, job);
     this._processJob(job.id);
     return job;
  }

  getJob(id: string): GenerationJob | undefined {
     return this.jobs.get(id);
  }

  private async _processJob(id: string) {
     const job = this.jobs.get(id);
     if (!job) return;

     const update = (status: any, progress: number) => {
        job.status = status;
        job.progress = progress;
        // In real app, emit event or use Redux/Zustand store directly
        window.dispatchEvent(new CustomEvent('JOB_UPDATE', { detail: job }));
     };

     try {
        update('Submitting', 10);
        await new Promise(r => setTimeout(r, 1000));
        
        update('Generating', 40);
        await new Promise(r => setTimeout(r, 2000));
        
        update('Downloading', 80);
        await new Promise(r => setTimeout(r, 1000));
        
        update('Validating', 90);
        await new Promise(r => setTimeout(r, 500));

        // Mock result
        job.resultProject = {
           id: 'proj_gen_' + job.id,
           name: job.inputBlueprint.theme + ' (Generated)',
           tracks: [
              { id: 'trk_1', name: 'Master Stereo', type: 'audio', volume: 1, pan: 0, isMuted: false, isSolo: false, routingDestId: 'master', clips: [{
                 id: 'clip_1', bufferId: 'mock_buf', startTime: 0, duration: 60, startOffset: 0
              }] }
           ]
        };
        update('Complete', 100);
     } catch (e: any) {
        job.error = e.message;
        update('Failed', 0);
     }
  }
}
