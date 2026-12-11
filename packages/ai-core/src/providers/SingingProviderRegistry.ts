import { SingingGenerationProvider } from './SingingGenerationProvider';

class SingingProviderRegistry {
  private providers = new Map<string, SingingGenerationProvider>();

  register(provider: SingingGenerationProvider) {
    this.providers.set(provider.id, provider);
  }

  get(providerId: string): SingingGenerationProvider | undefined {
    return this.providers.get(providerId);
  }

  list(): SingingGenerationProvider[] {
    return Array.from(this.providers.values());
  }
}

export const singingProviderRegistry = new SingingProviderRegistry();
