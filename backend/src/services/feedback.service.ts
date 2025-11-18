import { PrismaClient, ClusterFeedback, FeedbackType, Prisma } from '@prisma/client';
import { AppError } from '../middleware/error-handler';
import { eventBus, createEvent, DomainEventType } from '../events/domain-events';
import { Metrics } from '../adapters/metrics.adapter';

export interface SubmitFeedbackInput {
  clusterId: string;
  feedbackType: FeedbackType;
  rating?: number;
  comment?: string;
  insights?: Prisma.JsonValue;
  userId?: string;
}

export interface FeedbackStats {
  totalFeedback: number;
  averageRating: number;
  feedbackBreakdown: Record<FeedbackType, number>;
  recentComments: Array<{
    feedbackType: FeedbackType;
    rating?: number;
    comment?: string;
    createdAt: Date;
  }>;
}

export class FeedbackService {
  constructor(private prisma: PrismaClient) {}

  async submit(input: SubmitFeedbackInput): Promise<ClusterFeedback> {
    // Verify cluster exists
    const cluster = await this.prisma.synchronicityCluster.findUnique({
      where: { id: input.clusterId }
    });

    if (!cluster) {
      throw AppError.notFound('Cluster not found');
    }

    // Validate rating if provided
    if (input.rating !== undefined && (input.rating < 1 || input.rating > 5)) {
      throw AppError.badRequest('Rating must be between 1 and 5');
    }

    const feedback = await this.prisma.clusterFeedback.create({
      data: {
        clusterId: input.clusterId,
        feedbackType: input.feedbackType,
        rating: input.rating,
        comment: input.comment,
        insights: input.insights,
        userId: input.userId
      }
    });

    await eventBus.publish(
      createEvent(DomainEventType.FEEDBACK_RECEIVED, {
        clusterId: input.clusterId,
        communityId: cluster.communityId,
        feedbackType: input.feedbackType,
        rating: input.rating
      })
    );

    Metrics.counter('feedback_received', 1, {
      type: input.feedbackType,
      has_rating: input.rating ? 'yes' : 'no'
    });

    return feedback;
  }

  async getForCluster(clusterId: string, params?: {
    limit?: number;
    offset?: number;
  }): Promise<{ feedback: ClusterFeedback[]; total: number }> {
    const [feedback, total] = await Promise.all([
      this.prisma.clusterFeedback.findMany({
        where: { clusterId },
        take: params?.limit || 50,
        skip: params?.offset || 0,
        orderBy: { createdAt: 'desc' }
      }),
      this.prisma.clusterFeedback.count({
        where: { clusterId }
      })
    ]);

    return { feedback, total };
  }

  async getStats(clusterId: string): Promise<FeedbackStats> {
    const feedback = await this.prisma.clusterFeedback.findMany({
      where: { clusterId },
      orderBy: { createdAt: 'desc' }
    });

    const totalFeedback = feedback.length;

    const ratingsOnly = feedback.filter(f => f.rating !== null).map(f => f.rating!);
    const averageRating = ratingsOnly.length > 0
      ? ratingsOnly.reduce((sum, r) => sum + r, 0) / ratingsOnly.length
      : 0;

    const feedbackBreakdown: Record<FeedbackType, number> = {
      [FeedbackType.ACCURATE]: 0,
      [FeedbackType.SOMEWHAT_ACCURATE]: 0,
      [FeedbackType.INACCURATE]: 0,
      [FeedbackType.VERY_INSIGHTFUL]: 0,
      [FeedbackType.NOT_MEANINGFUL]: 0
    };

    feedback.forEach(f => {
      feedbackBreakdown[f.feedbackType]++;
    });

    const recentComments = feedback
      .filter(f => f.comment && f.comment.length > 0)
      .slice(0, 10)
      .map(f => ({
        feedbackType: f.feedbackType,
        rating: f.rating || undefined,
        comment: f.comment || undefined,
        createdAt: f.createdAt
      }));

    return {
      totalFeedback,
      averageRating,
      feedbackBreakdown,
      recentComments
    };
  }

  async getAggregateStats(communityId: string): Promise<{
    totalFeedback: number;
    averageRating: number;
    feedbackByType: Record<FeedbackType, number>;
  }> {
    const feedback = await this.prisma.clusterFeedback.findMany({
      where: {
        cluster: { communityId }
      },
      select: {
        feedbackType: true,
        rating: true
      }
    });

    const totalFeedback = feedback.length;

    const ratingsOnly = feedback.filter(f => f.rating !== null).map(f => f.rating!);
    const averageRating = ratingsOnly.length > 0
      ? ratingsOnly.reduce((sum, r) => sum + r, 0) / ratingsOnly.length
      : 0;

    const feedbackByType: Record<FeedbackType, number> = {
      [FeedbackType.ACCURATE]: 0,
      [FeedbackType.SOMEWHAT_ACCURATE]: 0,
      [FeedbackType.INACCURATE]: 0,
      [FeedbackType.VERY_INSIGHTFUL]: 0,
      [FeedbackType.NOT_MEANINGFUL]: 0
    };

    feedback.forEach(f => {
      feedbackByType[f.feedbackType]++;
    });

    return {
      totalFeedback,
      averageRating,
      feedbackByType
    };
  }

  async delete(id: string): Promise<void> {
    const feedback = await this.prisma.clusterFeedback.findUnique({
      where: { id }
    });

    if (!feedback) {
      throw AppError.notFound('Feedback not found');
    }

    await this.prisma.clusterFeedback.delete({
      where: { id }
    });

    Metrics.counter('feedback_deleted', 1);
  }
}
