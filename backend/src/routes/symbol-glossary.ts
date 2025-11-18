import { FastifyInstance } from 'fastify';
import { PrismaClient } from '@prisma/client';
import { z } from 'zod';
import { SymbolGlossaryService } from '../services/symbol-glossary.service';
import { asyncHandler } from '../middleware/error-handler';

const DefineSymbolSchema = z.object({
  communityId: z.string(),
  symbol: z.string().min(1).max(100),
  category: z.string().optional(),
  meaning: z.string().min(1),
  culturalContext: z.string().optional(),
  relatedSymbols: z.array(z.string()).optional(),
  createdBy: z.string().optional()
});

const UpdateSymbolSchema = z.object({
  category: z.string().optional(),
  meaning: z.string().min(1).optional(),
  culturalContext: z.string().optional(),
  relatedSymbols: z.array(z.string()).optional()
});

export async function symbolGlossaryRoutes(fastify: FastifyInstance, prisma: PrismaClient) {
  const service = new SymbolGlossaryService(prisma);

  // Define a new symbol
  fastify.post('/api/symbols', asyncHandler(async (request, reply) => {
    const data = DefineSymbolSchema.parse(request.body);
    const definition = await service.define(data);

    return reply.status(201).send({
      success: true,
      data: definition
    });
  }));

  // Search symbols
  fastify.get<{
    Querystring: {
      communityId: string;
      query?: string;
      category?: string;
      limit?: string;
      offset?: string;
    };
  }>('/api/symbols', asyncHandler(async (request, reply) => {
    const communityId = request.query.communityId;
    const query = request.query.query;
    const category = request.query.category;
    const limit = parseInt(request.query.limit || '50');
    const offset = parseInt(request.query.offset || '0');

    const result = await service.search({
      communityId,
      query,
      category,
      limit,
      offset
    });

    return reply.send({
      success: true,
      data: result
    });
  }));

  // Get symbol by ID
  fastify.get<{
    Params: { id: string };
  }>('/api/symbols/:id', asyncHandler(async (request, reply) => {
    const definition = await service.findById(request.params.id);

    return reply.send({
      success: true,
      data: definition
    });
  }));

  // Get symbol by name
  fastify.get<{
    Querystring: { communityId: string; symbol: string };
  }>('/api/symbols/lookup', asyncHandler(async (request, reply) => {
    const definition = await service.findBySymbol(
      request.query.communityId,
      request.query.symbol
    );

    if (!definition) {
      return reply.status(404).send({
        success: false,
        error: {
          code: 'NOT_FOUND',
          message: 'Symbol definition not found'
        }
      });
    }

    return reply.send({
      success: true,
      data: definition
    });
  }));

  // Update symbol
  fastify.patch<{
    Params: { id: string };
  }>('/api/symbols/:id', asyncHandler(async (request, reply) => {
    const data = UpdateSymbolSchema.parse(request.body);
    const definition = await service.update(request.params.id, data);

    return reply.send({
      success: true,
      data: definition
    });
  }));

  // Delete symbol
  fastify.delete<{
    Params: { id: string };
  }>('/api/symbols/:id', asyncHandler(async (request, reply) => {
    await service.delete(request.params.id);

    return reply.send({
      success: true,
      message: 'Symbol definition deleted'
    });
  }));

  // Get categories for community
  fastify.get<{
    Params: { communityId: string };
  }>('/api/symbols/categories/:communityId', asyncHandler(async (request, reply) => {
    const categories = await service.getCategories(request.params.communityId);

    return reply.send({
      success: true,
      data: categories
    });
  }));

  // Get related symbols
  fastify.get<{
    Querystring: { communityId: string; symbol: string };
  }>('/api/symbols/related', asyncHandler(async (request, reply) => {
    const related = await service.getRelatedSymbols(
      request.query.communityId,
      request.query.symbol
    );

    return reply.send({
      success: true,
      data: related
    });
  }));
}
