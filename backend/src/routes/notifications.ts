import { FastifyInstance } from 'fastify';
import { PrismaClient, NotificationChannel } from '@prisma/client';
import { z } from 'zod';
import { NotificationService } from '../services/notification.service';
import { asyncHandler } from '../middleware/error-handler';

const CreateNotificationRuleSchema = z.object({
  communityId: z.string(),
  name: z.string().min(1).max(100),
  enabled: z.boolean().optional(),
  minScore: z.number().min(0).max(1).optional(),
  requiredSymbols: z.array(z.string()).optional(),
  channel: z.nativeEnum(NotificationChannel),
  destination: z.string(),
  metadata: z.record(z.any()).optional()
});

const UpdateNotificationRuleSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  enabled: z.boolean().optional(),
  minScore: z.number().min(0).max(1).optional(),
  requiredSymbols: z.array(z.string()).optional(),
  destination: z.string().optional(),
  metadata: z.record(z.any()).optional()
});

export async function notificationsRoutes(fastify: FastifyInstance, prisma: PrismaClient) {
  const service = new NotificationService(prisma);

  // Create notification rule
  fastify.post('/api/notifications/rules', asyncHandler(async (request, reply) => {
    const data = CreateNotificationRuleSchema.parse(request.body);
    const rule = await service.create(data);

    return reply.status(201).send({
      success: true,
      data: rule
    });
  }));

  // List notification rules
  fastify.get<{
    Params: { communityId: string };
    Querystring: { enabled?: string; limit?: string; offset?: string };
  }>('/api/notifications/rules/:communityId', asyncHandler(async (request, reply) => {
    const enabled = request.query.enabled === 'true' ? true : request.query.enabled === 'false' ? false : undefined;
    const limit = parseInt(request.query.limit || '50');
    const offset = parseInt(request.query.offset || '0');

    const result = await service.listForCommunity(request.params.communityId, {
      enabled,
      limit,
      offset
    });

    return reply.send({
      success: true,
      data: result
    });
  }));

  // Get notification rule by ID
  fastify.get<{
    Params: { id: string };
  }>('/api/notifications/rules/rule/:id', asyncHandler(async (request, reply) => {
    const rule = await service.findById(request.params.id);

    return reply.send({
      success: true,
      data: rule
    });
  }));

  // Update notification rule
  fastify.patch<{
    Params: { id: string };
  }>('/api/notifications/rules/:id', asyncHandler(async (request, reply) => {
    const data = UpdateNotificationRuleSchema.parse(request.body);
    const rule = await service.update(request.params.id, data);

    return reply.send({
      success: true,
      data: rule
    });
  }));

  // Delete notification rule
  fastify.delete<{
    Params: { id: string };
  }>('/api/notifications/rules/:id', asyncHandler(async (request, reply) => {
    await service.delete(request.params.id);

    return reply.send({
      success: true,
      message: 'Notification rule deleted'
    });
  }));

  // Test notification rule
  fastify.post<{
    Params: { id: string };
  }>('/api/notifications/rules/:id/test', asyncHandler(async (request, reply) => {
    const sent = await service.testRule(request.params.id);

    return reply.send({
      success: true,
      data: { sent }
    });
  }));
}
