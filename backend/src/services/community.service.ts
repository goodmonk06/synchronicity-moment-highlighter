import { PrismaClient, Community, Prisma } from '@prisma/client';
import { AppError } from '../middleware/error-handler';
import { eventBus, createEvent, DomainEventType } from '../events/domain-events';
import { Metrics } from '../adapters/metrics.adapter';

export interface CreateCommunityInput {
  name: string;
  slug: string;
  description?: string;
  settings?: Prisma.JsonValue;
}

export interface UpdateCommunityInput {
  name?: string;
  description?: string;
  settings?: Prisma.JsonValue;
  metadata?: Prisma.JsonValue;
}

export class CommunityService {
  constructor(private prisma: PrismaClient) {}

  async create(input: CreateCommunityInput): Promise<Community> {
    // Check if slug already exists
    const existing = await this.prisma.community.findUnique({
      where: { slug: input.slug }
    });

    if (existing) {
      throw AppError.conflict(`Community with slug '${input.slug}' already exists`);
    }

    const community = await this.prisma.community.create({
      data: {
        name: input.name,
        slug: input.slug,
        description: input.description,
        settings: input.settings || {}
      }
    });

    // Publish event
    await eventBus.publish(
      createEvent(DomainEventType.COMMUNITY_CREATED, {
        communityId: community.id,
        name: community.name,
        slug: community.slug
      })
    );

    Metrics.counter('community_created', 1);

    return community;
  }

  async findById(id: string): Promise<Community> {
    const community = await this.prisma.community.findUnique({
      where: { id }
    });

    if (!community) {
      throw AppError.notFound('Community not found');
    }

    return community;
  }

  async findBySlug(slug: string): Promise<Community> {
    const community = await this.prisma.community.findUnique({
      where: { slug }
    });

    if (!community) {
      throw AppError.notFound('Community not found');
    }

    return community;
  }

  async list(params: {
    limit?: number;
    offset?: number;
    search?: string;
  }): Promise<{ communities: Community[]; total: number }> {
    const where: Prisma.CommunityWhereInput = params.search
      ? {
          OR: [
            { name: { contains: params.search, mode: 'insensitive' } },
            { slug: { contains: params.search, mode: 'insensitive' } }
          ]
        }
      : {};

    const [communities, total] = await Promise.all([
      this.prisma.community.findMany({
        where,
        take: params.limit || 50,
        skip: params.offset || 0,
        orderBy: { createdAt: 'desc' }
      }),
      this.prisma.community.count({ where })
    ]);

    return { communities, total };
  }

  async update(id: string, input: UpdateCommunityInput): Promise<Community> {
    const community = await this.findById(id);

    const updated = await this.prisma.community.update({
      where: { id },
      data: {
        name: input.name,
        description: input.description,
        settings: input.settings,
        metadata: input.metadata
      }
    });

    Metrics.counter('community_updated', 1);

    return updated;
  }

  async delete(id: string): Promise<void> {
    await this.findById(id);

    await this.prisma.community.delete({
      where: { id }
    });

    Metrics.counter('community_deleted', 1);
  }

  async getStats(id: string): Promise<{
    totalEvents: number;
    totalClusters: number;
    avgClusterScore: number;
    recentActivity: { date: string; events: number }[];
  }> {
    await this.findById(id);

    const [totalEvents, totalClusters, avgScoreResult, recentEvents] = await Promise.all([
      this.prisma.symbolEvent.count({ where: { communityId: id } }),
      this.prisma.synchronicityCluster.count({ where: { communityId: id } }),
      this.prisma.synchronicityCluster.aggregate({
        where: { communityId: id },
        _avg: { score: true }
      }),
      this.prisma.symbolEvent.groupBy({
        by: ['timestamp'],
        where: {
          communityId: id,
          timestamp: {
            gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) // Last 30 days
          }
        },
        _count: true
      })
    ]);

    // Group by date
    const activityMap = new Map<string, number>();
    recentEvents.forEach(r => {
      const date = r.timestamp.toISOString().split('T')[0];
      activityMap.set(date, (activityMap.get(date) || 0) + r._count);
    });

    const recentActivity = Array.from(activityMap.entries())
      .map(([date, events]) => ({ date, events }))
      .sort((a, b) => a.date.localeCompare(b.date));

    return {
      totalEvents,
      totalClusters,
      avgClusterScore: avgScoreResult._avg.score || 0,
      recentActivity
    };
  }
}
