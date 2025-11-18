import { AIProvider } from '../types';
import { OpenAIProvider } from './openai-provider';
import { SimplePatternProvider } from './simple-pattern-provider';

export class AIProviderFactory {
  static createProvider(providerName?: string): AIProvider {
    const provider = providerName || process.env.AI_PROVIDER || 'simple';

    switch (provider.toLowerCase()) {
      case 'openai':
        return new OpenAIProvider(
          process.env.AI_PROVIDER_KEY || '',
          process.env.AI_MODEL || 'gpt-4o-mini'
        );
      case 'simple':
      default:
        // Fallback to simple pattern-based provider (no API key needed)
        return new SimplePatternProvider();
    }
  }
}
