export type SourceType = 'POST' | 'RITUAL' | 'DREAM_LOG' | 'OTHER';

export interface Cluster {
  id: string;
  communityId: string;
  windowStart: string;
  windowEnd: string;
  themeKeywords: string[];
  score: number;
  summary: string | null;
  createdAt: string;
  eventCount: number;
}

export interface ClusterEvent {
  id: string;
  text: string;
  timestamp: string;
  sourceType: SourceType;
  symbols: string[];
  contributionScore: number;
}

export interface ClusterDetail extends Cluster {
  events: ClusterEvent[];
}
