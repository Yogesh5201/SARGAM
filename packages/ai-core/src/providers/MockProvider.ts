import { GenerativeAudioProvider } from './AudioGenerationProvider';
import { GenerationRequest, GenerationResult, ProviderCapabilities, AudioAsset } from '@sargam/shared-types';

export class MockProvider implements GenerativeAudioProvider {
  id = 'mock-provider-1';
  name = 'SARGAM Mock Audio Gen (Local)';
  
  private jobs = new Map<string, GenerationResult>();

  getCapabilities(): ProviderCapabilities {
    return {
      supportsFullSong: true,
      supportsInstrumental: true,
      supportsVocals: false,
      supportsStems: true, // We simulate stems
      supportsExtension: true,
      supportsContinuation: false,
      supportsRemix: true,
      supportsInpainting: false,
      supportsSeed: true,
      supportsDuration: true
    };
  }

  private createJob(req: GenerationRequest, baseId?: string): string {
    const id = crypto.randomUUID();
    this.jobs.set(id, {
      generationId: id,
      status: 'generating',
      progress: 0,
      duration: req.duration || 180,
      audioAssets: [],
      stemAssets: [],
      metadata: { originalJobId: baseId },
      provider: this.id,
      seed: req.seed || Math.floor(Math.random() * 1000000)
    });
    
    // Simulate generation taking 2.5 seconds
    let p = 0;
    const interval = setInterval(() => {
       p += 10;
       const job = this.jobs.get(id);
       if (job) {
          job.progress = p;
          if (p >= 100) {
             job.status = 'completed';
             // Simulate returning stems
             job.stemAssets = [
                { id: crypto.randomUUID(), duration: job.duration, sampleRate: 44100, channels: 2, format: 'wav', source: 'mock://vocals', provider: this.id, generationJobId: id },
                { id: crypto.randomUUID(), duration: job.duration, sampleRate: 44100, channels: 2, format: 'wav', source: 'mock://drums', provider: this.id, generationJobId: id },
                { id: crypto.randomUUID(), duration: job.duration, sampleRate: 44100, channels: 2, format: 'wav', source: 'mock://bass', provider: this.id, generationJobId: id },
                { id: crypto.randomUUID(), duration: job.duration, sampleRate: 44100, channels: 2, format: 'wav', source: 'mock://other', provider: this.id, generationJobId: id }
             ];
             clearInterval(interval);
          }
       }
    }, 250);
    
    return id;
  }

  async generateSong(request: GenerationRequest): Promise<string> {
    return this.createJob(request);
  }

  async generateInstrumental(request: GenerationRequest): Promise<string> {
    return this.createJob({ ...request, isInstrumental: true });
  }

  async extendSong(jobId: string, duration: number): Promise<string> {
    const original = this.jobs.get(jobId);
    if (!original) throw new Error("Job not found");
    // Simulate extension
    const id = this.createJob({ prompt: 'extend', duration: original.duration + duration }, jobId);
    return id;
  }

  async remixSong(jobId: string, request: GenerationRequest): Promise<string> {
    return this.createJob(request, jobId);
  }

  async generateVariation(jobId: string, request: GenerationRequest): Promise<string> {
    return this.createJob(request, jobId);
  }

  async cancelGeneration(jobId: string): Promise<void> {
    const job = this.jobs.get(jobId);
    if (job) job.status = 'cancelled';
  }

  async getGenerationStatus(jobId: string): Promise<GenerationResult> {
    const job = this.jobs.get(jobId);
    if (!job) throw new Error("Job not found");
    return job;
  }
}
