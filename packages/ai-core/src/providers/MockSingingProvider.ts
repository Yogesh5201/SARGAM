import { SingingGenerationProvider, SingingGenerationRequest } from './SingingGenerationProvider';
import { SingingProviderCapabilities, VocalAsset } from '@sargam/shared-types';

export class MockSingingProvider implements SingingGenerationProvider {
  id = 'mock-singer-1';
  name = 'SARGAM Mock Singer (Local)';
  
  private jobs = new Map<string, { status: any, result: VocalAsset[] }>();

  getCapabilities(): SingingProviderCapabilities {
    return {
      supportsSinging: true,
      supportsLyrics: true,
      supportsMelody: true,
      supportsHarmony: true,
      supportsBackingVocals: true,
      supportsVocalTransformation: false,
      supportsVoiceSelection: true,
      supportsEmotionControl: true
    };
  }

  private createJob(req: SingingGenerationRequest, type: 'Lead' | 'Double' | 'Harmony' | 'Backing'): string {
    const id = crypto.randomUUID();
    this.jobs.set(id, { status: 'generating', result: [] });
    
    setTimeout(() => {
       const job = this.jobs.get(id);
       if (job) {
          job.status = 'completed';
          job.result = [{
             id: crypto.randomUUID(),
             type,
             profileId: req.profileId,
             generationId: id,
             audioAssetId: crypto.randomUUID(),
             language: 'en',
             duration: 10,
             createdAt: Date.now()
          }];
       }
    }, 2000);
    
    return id;
  }

  async generateSinging(req: SingingGenerationRequest) { return this.createJob(req, 'Lead'); }
  async generateHarmony(req: SingingGenerationRequest, interval: number) { return this.createJob(req, 'Harmony'); }
  async generateBackingVocals(req: SingingGenerationRequest) { return this.createJob(req, 'Backing'); }
  
  async cancelGeneration(jobId: string) { const j = this.jobs.get(jobId); if(j) j.status = 'failed'; }
  async getStatus(jobId: string): Promise<any> { return this.jobs.get(jobId)?.status || 'failed'; }
  async getResult(jobId: string) { return this.jobs.get(jobId)?.result || []; }
}
