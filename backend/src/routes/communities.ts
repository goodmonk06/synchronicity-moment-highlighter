import { FastifyInstance } from 'fastify';
import { PrismaClient } from '@prisma/client';
import { z } from 'zod';
import { CommunityService } from '../services/community.service';
import { asyncHandler } from '../middleware/error-handler';

const CreateCommunitySchema = z.object({
  name: z.string().min(1).max(100),
  slug: z.string().min(1).max(50).regex(/^[a-z0-9-]+$/),
  description: z.string().optional(),
  settings: z.record(z.any()).optional()
});

const UpdateCommunitySchema = z.object({
  name: z.string().min(1).max(100).optional(),
  description: z.string().optional(),
  settings: z.record(z.any()).optional(),
  metadata: z.record(z.any()).optional()
});

export async function communitiesRoutes(fastify: FastifyInstance, prisma: PrismaClient) {
  const service = new CommunityService(prisma);

  // Create community
  fastify.post('/api/communities', asyncHandler(async (request, reply) => {
    const data = CreateCommunitySchema.parse(request.body);
    const community = await service.create(data);

    return reply.status(201).send({
      success: true,
      data: community
    });
  }));

  // List communities
  fastify.get<{
    Querystring: { limit?: string; offset?: string; search?: string };
  }>('/api/communities', asyncHandler(async (request, reply) => {
    const limit = parseInt(request.query.limit || '50');
    const offset = parseInt(request.query.offset || '0');
    const search = request.query.search;

    const result = await service.list({ limit, offset, search });

    return reply.send({
      success: true,
      data: result
    });
  }));

  // Get community by ID
  fastify.get<{
    Params: { id: string };
  }>('/api/communities/:id', asyncHandler(async (request, reply) => {
    const community = await service.findById(request.params.id);

    return reply.send({
      success: true,
      data: community
    });
  }));

  // Get community by slug
  fastify.get<{
    Params: { slug: string };
  }>('/api/communities/slug/:slug', asyncHandler(async (request, reply) => {
    const community = await service.findBySlug(request.params.slug);

    return reply.send({
      success: true,
      data: community
    });
  }));

  // Update community
  fastify.patch<{
    Params: { id: string };
  }>('/api/communities/:id', asyncHandler(async (request, reply) => {
    const data = UpdateCommunitySchema.parse(request.body);
    const community = await service.update(request.params.id, data);

    return reply.send({
      success: true,
      data: community
    });
  }));

  // Delete community
  fastify.delete<{
    Params: { id: string };
  }>('/api/communities/:id', asyncHandler(async (request, reply) => {
    await service.delete(request.params.id);

    return reply.send({
      success: true,
      message: 'Community deleted'
    });
  }));

  // Get community stats
  fastify.get<{
    Params: { id: string };
  }>('/api/communities/:id/stats', asyncHandler(async (request, reply) => {
    const stats = await service.getStats(request.params.id);

    return reply.send({
      success: true,
      data: stats
    });
  }));
}
