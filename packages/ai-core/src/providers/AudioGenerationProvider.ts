import { GenerationRequest, GenerationResult, ProviderCapabilities } from '@sargam/shared-types';

export interface GenerativeAudioProvider {
  id: string;
  name: string;
  getCapabilities(): ProviderCapabilities;
  
  generateSong(request: GenerationRequest): Promise<string>; // Returns jobId
  generateInstrumental(request: GenerationRequest): Promise<string>;
  extendSong(jobId: string, duration: number): Promise<string>;
  remixSong(jobId: string, request: GenerationRequest): Promise<string>;
  generateVariation(jobId: string, request: GenerationRequest): Promise<string>;
  
  cancelGeneration(jobId: string): Promise<void>;
  getGenerationStatus(jobId: string): Promise<GenerationResult>;
}
