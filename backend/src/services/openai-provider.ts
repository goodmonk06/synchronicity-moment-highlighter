import OpenAI from 'openai';
import { AIProvider, SymbolExtractionResult } from '../types';
import { logger } from '../utils/logger';

export class OpenAIProvider implements AIProvider {
  private client: OpenAI;
  private model: string;

  constructor(apiKey: string, model: string = 'gpt-4o-mini') {
    this.client = new OpenAI({ apiKey });
    this.model = model;
  }

  async extractSymbols(text: string): Promise<SymbolExtractionResult> {
    try {
      const response = await this.client.chat.completions.create({
        model: this.model,
        messages: [
          {
            role: 'system',
            content: `You are an expert at identifying symbolic themes, archetypes, and recurring patterns in text.
Extract meaningful symbols, themes, numbers, colors, and archetypal elements that could be significant for detecting synchronicities.
Return ONLY a JSON array of strings, no other text. Example: ["moon", "threshold", "number:3", "transformation"]`
          },
          {
            role: 'user',
            content: text
          }
        ],
        temperature: 0.3,
        max_tokens: 200
      });

      const content = response.choices[0]?.message?.content || '[]';
      const symbols = JSON.parse(content);

      return {
        symbols: Array.isArray(symbols) ? symbols : [],
        confidence: 0.9
      };
    } catch (error) {
      logger.error('Error extracting symbols with OpenAI:', error);
      return { symbols: [], confidence: 0 };
    }
  }

  async computeSimilarity(text1: string, text2: string): Promise<number> {
    try {
      // Use embeddings for similarity
      const [embedding1, embedding2] = await Promise.all([
        this.getEmbedding(text1),
        this.getEmbedding(text2)
      ]);

      return this.cosineSimilarity(embedding1, embedding2);
    } catch (error) {
      logger.error('Error computing similarity with OpenAI:', error);
      return 0;
    }
  }

  async generateClusterSummary(events: Array<{ text: string; symbols: string[] }>): Promise<string> {
    try {
      const eventsText = events.map((e, i) =>
        `Event ${i + 1}: ${e.text.slice(0, 200)}... [Symbols: ${e.symbols.join(', ')}]`
      ).join('\n\n');

      const response = await this.client.chat.completions.create({
        model: this.model,
        messages: [
          {
            role: 'system',
            content: 'Summarize the synchronistic patterns across these events in 2-3 sentences. Focus on the meaningful overlaps and themes.'
          },
          {
            role: 'user',
            content: eventsText
          }
        ],
        temperature: 0.5,
        max_tokens: 150
      });

      return response.choices[0]?.message?.content || 'Synchronistic patterns detected.';
    } catch (error) {
      logger.error('Error generating cluster summary:', error);
      return 'Synchronistic patterns detected across multiple events.';
    }
  }

  private async getEmbedding(text: string): Promise<number[]> {
    const response = await this.client.embeddings.create({
      model: 'text-embedding-3-small',
      input: text.slice(0, 8000) // Limit to token size
    });

    return response.data[0].embedding;
  }

  private cosineSimilarity(vec1: number[], vec2: number[]): number {
    let dotProduct = 0;
    let norm1 = 0;
    let norm2 = 0;

    for (let i = 0; i < vec1.length; i++) {
      dotProduct += vec1[i] * vec2[i];
      norm1 += vec1[i] * vec1[i];
      norm2 += vec2[i] * vec2[i];
    }

    return dotProduct / (Math.sqrt(norm1) * Math.sqrt(norm2));
  }
}
