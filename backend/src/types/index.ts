import { SourceType } from '@prisma/client';

export interface IngestEventRequest {
  communityId: string;
  sourceType: SourceType;
  sourceRef: string;
  timestamp: string; // ISO 8601 format
  text: string;
  meta?: Record<string, any>;
}

export interface SymbolExtractionResult {
  symbols: string[];
  confidence: number;
}

export interface ClusteringConfig {
  timeWindowHours: number;
  minEvents: number;
  similarityThreshold: number;
}

export interface AIProvider {
  extractSymbols(text: string): Promise<SymbolExtractionResult>;
  computeSimilarity(text1: string, text2: string): Promise<number>;
  generateClusterSummary?(events: Array<{ text: string; symbols: string[] }>): Promise<string>;
}

export interface ClusterWithEvents {
  id: string;
  communityId: string;
  windowStart: Date;
  windowEnd: Date;
  themeKeywords: string[];
  score: number;
  summary: string | null;
  createdAt: Date;
  events: Array<{
    id: string;
    text: string;
    timestamp: Date;
    sourceType: SourceType;
    symbols: string[];
    contributionScore: number;
  }>;
}
