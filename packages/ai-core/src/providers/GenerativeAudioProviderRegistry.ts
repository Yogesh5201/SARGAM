import { GenerativeAudioProvider } from './AudioGenerationProvider';

class ProviderRegistry {
  private providers = new Map<string, GenerativeAudioProvider>();

  register(provider: GenerativeAudioProvider) {
    this.providers.set(provider.id, provider);
  }

  unregister(providerId: string) {
    this.providers.delete(providerId);
  }

  get(providerId: string): GenerativeAudioProvider | undefined {
    return this.providers.get(providerId);
  }

  list(): GenerativeAudioProvider[] {
    return Array.from(this.providers.values());
  }
}

export const providerRegistry = new ProviderRegistry();
