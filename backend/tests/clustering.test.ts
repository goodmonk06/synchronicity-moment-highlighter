import { describe, it, expect } from 'vitest';
import { SimplePatternProvider } from '../src/services/simple-pattern-provider';

describe('Symbol Extraction', () => {
  const provider = new SimplePatternProvider();

  it('should extract common symbols from text', async () => {
    const text = 'I saw the moon through a door, and a bird flew past the window.';
    const result = await provider.extractSymbols(text);

    expect(result.symbols).toContain('moon');
    expect(result.symbols).toContain('door');
    expect(result.symbols).toContain('bird');
    expect(result.symbols).toContain('window');
    expect(result.confidence).toBeGreaterThan(0);
  });

  it('should extract recurring numbers', async () => {
    const text = 'I saw 3 birds, then 3 doors, and finally 3 moons in the sky.';
    const result = await provider.extractSymbols(text);

    expect(result.symbols).toContain('number:3');
  });

  it('should extract recurring themes', async () => {
    const text = 'The Guardian appeared again. The Guardian told me about the Guardian spirits.';
    const result = await provider.extractSymbols(text);

    expect(result.symbols.some(s => s.includes('guardian'))).toBe(true);
  });

  it('should handle text with no symbols', async () => {
    const text = 'This is just a regular sentence with no special symbols.';
    const result = await provider.extractSymbols(text);

    expect(result.symbols.length).toBeGreaterThanOrEqual(0);
  });
});

describe('Similarity Computation', () => {
  const provider = new SimplePatternProvider();

  it('should compute high similarity for similar texts', async () => {
    const text1 = 'I saw the moon and a door in my dream';
    const text2 = 'Last night I dreamed of a moon and a door';

    const similarity = await provider.computeSimilarity(text1, text2);

    expect(similarity).toBeGreaterThan(0.3); // At least 30% similar
  });

  it('should compute low similarity for different texts', async () => {
    const text1 = 'I saw the moon and a door';
    const text2 = 'The cat sat on the mat';

    const similarity = await provider.computeSimilarity(text1, text2);

    expect(similarity).toBeLessThan(0.3);
  });

  it('should return 1.0 for identical texts', async () => {
    const text = 'This is a test';

    const similarity = await provider.computeSimilarity(text, text);

    expect(similarity).toBe(1.0);
  });

  it('should handle empty texts', async () => {
    const similarity = await provider.computeSimilarity('', '');

    expect(similarity).toBeGreaterThanOrEqual(0);
    expect(similarity).toBeLessThanOrEqual(1);
  });
});

describe('Cluster Summary Generation', () => {
  const provider = new SimplePatternProvider();

  it('should generate a summary mentioning top symbols', async () => {
    const events = [
      { text: 'I saw the moon and a door', symbols: ['moon', 'door'] },
      { text: 'The door was open under the moon', symbols: ['door', 'moon'] },
      { text: 'A bird flew through the door', symbols: ['bird', 'door'] }
    ];

    const summary = await provider.generateClusterSummary(events);

    expect(summary).toContain('door');
    expect(summary.length).toBeGreaterThan(0);
  });

  it('should mention event count', async () => {
    const events = [
      { text: 'Event 1', symbols: ['moon'] },
      { text: 'Event 2', symbols: ['moon'] },
      { text: 'Event 3', symbols: ['moon'] }
    ];

    const summary = await provider.generateClusterSummary(events);

    expect(summary).toContain('3');
  });
});
