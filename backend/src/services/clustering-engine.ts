import { PrismaClient, SymbolEvent } from '@prisma/client';
import { AIProvider, ClusteringConfig } from '../types';
import { logger } from '../utils/logger';

interface EventWithSimilarity {
  event: SymbolEvent;
  similarities: Map<string, number>; // eventId -> similarity score
}

export class ClusteringEngine {
  constructor(
    private prisma: PrismaClient,
    private aiProvider: AIProvider,
    private config: ClusteringConfig
  ) {}

  /**
   * Run clustering for a specific community
   */
  async runClustering(communityId: string): Promise<void> {
    logger.info(`Starting clustering for community: ${communityId}`);

    const now = new Date();
    const windowStart = new Date(now.getTime() - this.config.timeWindowHours * 60 * 60 * 1000);

    // Get all events in the time window
    const events = await this.prisma.symbolEvent.findMany({
      where: {
        communityId,
        timestamp: {
          gte: windowStart,
          lte: now
        }
      },
      orderBy: {
        timestamp: 'asc'
      }
    });

    if (events.length < this.config.minEvents) {
      logger.info(`Not enough events (${events.length}) for clustering. Need at least ${this.config.minEvents}.`);
      return;
    }

    logger.info(`Found ${events.length} events in window`);

    // Compute pairwise similarities
    const eventsWithSimilarity = await this.computePairwiseSimilarities(events);

    // Find clusters using similarity threshold
    const clusters = this.findClusters(eventsWithSimilarity);

    logger.info(`Found ${clusters.length} potential clusters`);

    // Save clusters to database
    for (const cluster of clusters) {
      await this.saveCluster(communityId, windowStart, now, cluster);
    }

    logger.info(`Clustering complete for community: ${communityId}`);
  }

  private async computePairwiseSimilarities(events: SymbolEvent[]): Promise<EventWithSimilarity[]> {
    const eventsWithSimilarity: EventWithSimilarity[] = events.map(event => ({
      event,
      similarities: new Map()
    }));

    // Compute similarities between all pairs
    for (let i = 0; i < events.length; i++) {
      for (let j = i + 1; j < events.length; j++) {
        const event1 = events[i];
        const event2 = events[j];

        // Combine text similarity with symbol overlap
        const textSimilarity = await this.aiProvider.computeSimilarity(event1.text, event2.text);
        const symbolSimilarity = this.computeSymbolOverlap(
          event1.extractedSymbols as string[],
          event2.extractedSymbols as string[]
        );

        // Weighted average: 60% text, 40% symbols
        const combinedSimilarity = textSimilarity * 0.6 + symbolSimilarity * 0.4;

        if (combinedSimilarity >= this.config.similarityThreshold) {
          eventsWithSimilarity[i].similarities.set(event2.id, combinedSimilarity);
          eventsWithSimilarity[j].similarities.set(event1.id, combinedSimilarity);
        }
      }
    }

    return eventsWithSimilarity;
  }

  private computeSymbolOverlap(symbols1: string[], symbols2: string[]): number {
    const set1 = new Set(symbols1);
    const set2 = new Set(symbols2);

    const intersection = new Set([...set1].filter(s => set2.has(s)));
    const union = new Set([...set1, ...set2]);

    return union.size === 0 ? 0 : intersection.size / union.size;
  }

  private findClusters(eventsWithSimilarity: EventWithSimilarity[]): EventWithSimilarity[][] {
    const clusters: EventWithSimilarity[][] = [];
    const visited = new Set<string>();

    for (const eventData of eventsWithSimilarity) {
      if (visited.has(eventData.event.id)) continue;

      // Start a new cluster with DFS
      const cluster = this.expandCluster(eventData, eventsWithSimilarity, visited);

      if (cluster.length >= this.config.minEvents) {
        clusters.push(cluster);
      }
    }

    return clusters;
  }

  private expandCluster(
    startEvent: EventWithSimilarity,
    allEvents: EventWithSimilarity[],
    visited: Set<string>
  ): EventWithSimilarity[] {
    const cluster: EventWithSimilarity[] = [];
    const stack = [startEvent];

    while (stack.length > 0) {
      const current = stack.pop()!;

      if (visited.has(current.event.id)) continue;
      visited.add(current.event.id);
      cluster.push(current);

      // Add similar events to stack
      for (const [similarEventId, similarity] of current.similarities) {
        if (!visited.has(similarEventId)) {
          const similarEvent = allEvents.find(e => e.event.id === similarEventId);
          if (similarEvent && similarity >= this.config.similarityThreshold) {
            stack.push(similarEvent);
          }
        }
      }
    }

    return cluster;
  }

  private async saveCluster(
    communityId: string,
    windowStart: Date,
    windowEnd: Date,
    clusterEvents: EventWithSimilarity[]
  ): Promise<void> {
    // Extract all symbols from cluster
    const allSymbols = clusterEvents.flatMap(e => e.event.extractedSymbols as string[]);
    const symbolCounts = new Map<string, number>();

    allSymbols.forEach(symbol => {
      symbolCounts.set(symbol, (symbolCounts.get(symbol) || 0) + 1);
    });

    // Get top recurring symbols
    const themeKeywords = Array.from(symbolCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([symbol]) => symbol);

    // Compute synchronicity score
    // Based on: average similarity, symbol diversity, temporal proximity
    const avgSimilarity = this.computeAverageSimilarity(clusterEvents);
    const symbolDiversity = themeKeywords.length / 10; // normalized
    const temporalDensity = this.computeTemporalDensity(clusterEvents.map(e => e.event));

    const score = (avgSimilarity * 0.5 + symbolDiversity * 0.3 + temporalDensity * 0.2);

    // Generate summary if provider supports it
    let summary: string | null = null;
    if (this.aiProvider.generateClusterSummary) {
      summary = await this.aiProvider.generateClusterSummary(
        clusterEvents.map(e => ({
          text: e.event.text,
          symbols: e.event.extractedSymbols as string[]
        }))
      );
    }

    // Save cluster
    const cluster = await this.prisma.synchronicityCluster.create({
      data: {
        communityId,
        windowStart,
        windowEnd,
        themeKeywords,
        score,
        summary
      }
    });

    // Create links
    for (const eventData of clusterEvents) {
      const contributionScore = this.computeContributionScore(eventData, clusterEvents);

      await this.prisma.synchronicityLink.create({
        data: {
          clusterId: cluster.id,
          symbolEventId: eventData.event.id,
          contributionScore
        }
      });
    }

    logger.info(`Saved cluster ${cluster.id} with ${clusterEvents.length} events, score: ${score.toFixed(3)}`);
  }

  private computeAverageSimilarity(clusterEvents: EventWithSimilarity[]): number {
    let totalSimilarity = 0;
    let count = 0;

    for (const event of clusterEvents) {
      for (const similarity of event.similarities.values()) {
        totalSimilarity += similarity;
        count++;
      }
    }

    return count === 0 ? 0 : totalSimilarity / count;
  }

  private computeTemporalDensity(events: SymbolEvent[]): number {
    if (events.length < 2) return 1.0;

    const timestamps = events.map(e => e.timestamp.getTime()).sort((a, b) => a - b);
    const timeSpan = timestamps[timestamps.length - 1] - timestamps[0];

    if (timeSpan === 0) return 1.0;

    // Normalize by time window (higher density = events closer together)
    const maxSpan = this.config.timeWindowHours * 60 * 60 * 1000;
    return 1 - (timeSpan / maxSpan);
  }

  private computeContributionScore(
    eventData: EventWithSimilarity,
    clusterEvents: EventWithSimilarity[]
  ): number {
    // How central is this event to the cluster?
    const avgSimilarityToCluster =
      Array.from(eventData.similarities.values()).reduce((sum, sim) => sum + sim, 0) /
      eventData.similarities.size;

    return avgSimilarityToCluster || 0.5;
  }
}
