import { FastifyInstance } from 'fastify';
import { PrismaClient, FeedbackType } from '@prisma/client';
import { z } from 'zod';
import { FeedbackService } from '../services/feedback.service';
import { asyncHandler } from '../middleware/error-handler';

const SubmitFeedbackSchema = z.object({
  clusterId: z.string(),
  feedbackType: z.nativeEnum(FeedbackType),
  rating: z.number().int().min(1).max(5).optional(),
  comment: z.string().max(1000).optional(),
  insights: z.record(z.any()).optional(),
  userId: z.string().optional()
});

export async function feedbackRoutes(fastify: FastifyInstance, prisma: PrismaClient) {
  const service = new FeedbackService(prisma);

  // Submit feedback
  fastify.post('/api/feedback', asyncHandler(async (request, reply) => {
    const data = SubmitFeedbackSchema.parse(request.body);
    const feedback = await service.submit(data);

    return reply.status(201).send({
      success: true,
      data: feedback
    });
  }));

  // Get feedback for cluster
  fastify.get<{
    Params: { clusterId: string };
    Querystring: { limit?: string; offset?: string };
  }>('/api/feedback/cluster/:clusterId', asyncHandler(async (request, reply) => {
    const limit = parseInt(request.query.limit || '50');
    const offset = parseInt(request.query.offset || '0');

    const result = await service.getForCluster(request.params.clusterId, { limit, offset });

    return reply.send({
      success: true,
      data: result
    });
  }));

  // Get feedback stats for cluster
  fastify.get<{
    Params: { clusterId: string };
  }>('/api/feedback/cluster/:clusterId/stats', asyncHandler(async (request, reply) => {
    const stats = await service.getStats(request.params.clusterId);

    return reply.send({
      success: true,
      data: stats
    });
  }));

  // Get aggregate feedback stats for community
  fastify.get<{
    Params: { communityId: string };
  }>('/api/feedback/community/:communityId/stats', asyncHandler(async (request, reply) => {
    const stats = await service.getAggregateStats(request.params.communityId);

    return reply.send({
      success: true,
      data: stats
    });
  }));

  // Delete feedback
  fastify.delete<{
    Params: { id: string };
  }>('/api/feedback/:id', asyncHandler(async (request, reply) => {
    await service.delete(request.params.id);

    return reply.send({
      success: true,
      message: 'Feedback deleted'
    });
  }));
}
