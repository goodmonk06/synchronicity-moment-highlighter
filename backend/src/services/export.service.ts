import { PrismaClient, ClusterExport, ExportFormat } from '@prisma/client';
import { AppError } from '../middleware/error-handler';
import { eventBus, createEvent, DomainEventType } from '../events/domain-events';
import { ExportAdapterFactory } from '../adapters/export.adapter';
import { Metrics } from '../adapters/metrics.adapter';
import { ClusterWithEvents } from '../types';

export interface CreateExportInput {
  clusterId: string;
  format: ExportFormat;
  exportedBy?: string;
}

export class ExportService {
  constructor(private prisma: PrismaClient) {}

  async export(input: CreateExportInput): Promise<{
    export: ClusterExport;
    content: string;
    mimeType: string;
    filename: string;
  }> {
    // Fetch cluster with events
    const cluster = await this.prisma.synchronicityCluster.findUnique({
      where: { id: input.clusterId },
      include: {
        links: {
          include: { symbolEvent: true },
          orderBy: { contributionScore: 'desc' }
        }
      }
    });

    if (!cluster) {
      throw AppError.notFound('Cluster not found');
    }

    // Transform to ClusterWithEvents type
    const clusterWithEvents: ClusterWithEvents = {
      id: cluster.id,
      communityId: cluster.communityId,
      windowStart: cluster.windowStart,
      windowEnd: cluster.windowEnd,
      themeKeywords: cluster.themeKeywords as string[],
      score: cluster.score,
      summary: cluster.summary,
      createdAt: cluster.createdAt,
      events: cluster.links.map(link => ({
        id: link.symbolEvent.id,
        text: link.symbolEvent.text,
        timestamp: link.symbolEvent.timestamp,
        sourceType: link.symbolEvent.sourceType,
        symbols: link.symbolEvent.extractedSymbols as string[],
        contributionScore: link.contributionScore
      }))
    };

    // Get adapter and export
    const adapter = ExportAdapterFactory.getAdapter(input.format);
    const content = await adapter.export(clusterWithEvents);

    // Save export record
    const exportRecord = await this.prisma.clusterExport.create({
      data: {
        clusterId: input.clusterId,
        format: input.format,
        exportedBy: input.exportedBy,
        metadata: {
          eventCount: clusterWithEvents.events.length,
          exportedAt: new Date().toISOString()
        }
      }
    });

    await eventBus.publish(
      createEvent(DomainEventType.EXPORT_COMPLETED, {
        clusterId: input.clusterId,
        format: input.format,
        exportedBy: input.exportedBy
      })
    );

    Metrics.counter('exports_created', 1, { format: input.format });

    const filename = `cluster-${cluster.id.slice(0, 8)}.${adapter.getFileExtension()}`;

    return {
      export: exportRecord,
      content,
      mimeType: adapter.getMimeType(),
      filename
    };
  }

  async listExports(params: {
    clusterId?: string;
    format?: ExportFormat;
    limit?: number;
    offset?: number;
  }): Promise<{ exports: ClusterExport[]; total: number }> {
    const where = {
      ...(params.clusterId && { clusterId: params.clusterId }),
      ...(params.format && { format: params.format })
    };

    const [exports, total] = await Promise.all([
      this.prisma.clusterExport.findMany({
        where,
        take: params.limit || 50,
        skip: params.offset || 0,
        orderBy: { createdAt: 'desc' }
      }),
      this.prisma.clusterExport.count({ where })
    ]);

    return { exports, total };
  }

  async getExportById(id: string): Promise<ClusterExport> {
    const exportRecord = await this.prisma.clusterExport.findUnique({
      where: { id }
    });

    if (!exportRecord) {
      throw AppError.notFound('Export not found');
    }

    return exportRecord;
  }

  async delete(id: string): Promise<void> {
    await this.getExportById(id);

    await this.prisma.clusterExport.delete({
      where: { id }
    });

    Metrics.counter('exports_deleted', 1);
  }
}
