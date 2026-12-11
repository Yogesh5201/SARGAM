import { SingingProviderCapabilities, VocalProfile, VocalAsset, VocalDirectionParams } from '@sargam/shared-types';

export interface SingingGenerationRequest {
  lyrics?: string;
  melodyNotes?: any[];
  profileId: string;
  direction?: VocalDirectionParams;
  referenceAudioId?: string;
}

export interface SingingGenerationProvider {
  id: string;
  name: string;
  getCapabilities(): SingingProviderCapabilities;
  
  generateSinging(request: SingingGenerationRequest): Promise<string>;
  generateHarmony(request: SingingGenerationRequest, interval: number): Promise<string>;
  generateBackingVocals(request: SingingGenerationRequest): Promise<string>;
  
  cancelGeneration(jobId: string): Promise<void>;
  getStatus(jobId: string): Promise<'queued' | 'generating' | 'completed' | 'failed'>;
  getResult(jobId: string): Promise<VocalAsset[]>;
}
