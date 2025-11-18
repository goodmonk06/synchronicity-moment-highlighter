import { AIProvider, SymbolExtractionResult } from '../types';

/**
 * Simple pattern-based provider that doesn't require an API key.
 * Good for testing and as a baseline before using LLM-based extraction.
 */
export class SimplePatternProvider implements AIProvider {
  private commonSymbols = [
    'moon', 'sun', 'star', 'door', 'window', 'threshold', 'bridge',
    'river', 'ocean', 'mountain', 'forest', 'tree', 'bird', 'butterfly',
    'mirror', 'key', 'book', 'fire', 'water', 'earth', 'air',
    'circle', 'spiral', 'cross', 'tower', 'gate', 'path', 'road',
    'light', 'shadow', 'dream', 'vision', 'journey', 'guide', 'messenger',
    'number', 'pattern', 'synchronicity', 'coincidence', 'sign'
  ];

  async extractSymbols(text: string): Promise<SymbolExtractionResult> {
    const normalizedText = text.toLowerCase();
    const foundSymbols = new Set<string>();

    // Extract common symbols
    for (const symbol of this.commonSymbols) {
      if (normalizedText.includes(symbol)) {
        foundSymbols.add(symbol);
      }
    }

    // Extract numbers that appear multiple times
    const numberMatches = text.match(/\b(\d+)\b/g);
    if (numberMatches) {
      const numberCounts = new Map<string, number>();
      numberMatches.forEach(num => {
        numberCounts.set(num, (numberCounts.get(num) || 0) + 1);
      });

      numberCounts.forEach((count, num) => {
        if (count >= 2) {
          foundSymbols.add(`number:${num}`);
        }
      });
    }

    // Extract capitalized words (potential proper nouns/themes)
    const capitalizedWords = text.match(/\b[A-Z][a-z]+\b/g);
    if (capitalizedWords) {
      const wordCounts = new Map<string, number>();
      capitalizedWords.forEach(word => {
        if (word.length > 3) {
          wordCounts.set(word.toLowerCase(), (wordCounts.get(word.toLowerCase()) || 0) + 1);
        }
      });

      wordCounts.forEach((count, word) => {
        if (count >= 2) {
          foundSymbols.add(`theme:${word}`);
        }
      });
    }

    const symbols = Array.from(foundSymbols);
    const confidence = Math.min(symbols.length / 10, 1.0); // More symbols = higher confidence

    return {
      symbols,
      confidence
    };
  }

  async computeSimilarity(text1: string, text2: string): Promise<number> {
    // Simple Jaccard similarity based on words
    const words1 = new Set(text1.toLowerCase().split(/\s+/));
    const words2 = new Set(text2.toLowerCase().split(/\s+/));

    const intersection = new Set([...words1].filter(w => words2.has(w)));
    const union = new Set([...words1, ...words2]);

    return intersection.size / union.size;
  }

  async generateClusterSummary(events: Array<{ text: string; symbols: string[] }>): Promise<string> {
    const allSymbols = events.flatMap(e => e.symbols);
    const symbolCounts = new Map<string, number>();

    allSymbols.forEach(symbol => {
      symbolCounts.set(symbol, (symbolCounts.get(symbol) || 0) + 1);
    });

    const topSymbols = Array.from(symbolCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([symbol]) => symbol);

    return `This cluster shows recurring themes around: ${topSymbols.join(', ')}. ${events.length} events exhibit synchronistic patterns.`;
  }
}
