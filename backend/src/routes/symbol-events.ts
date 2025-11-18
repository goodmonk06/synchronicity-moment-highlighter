import { FastifyInstance } from 'fastify';
import { PrismaClient } from '@prisma/client';
import { z } from 'zod';
import { AIProvider, IngestEventRequest } from '../types';
import { logger } from '../utils/logger';

const IngestEventSchema = z.object({
  communityId: z.string().min(1),
  sourceType: z.enum(['POST', 'RITUAL', 'DREAM_LOG', 'OTHER']),
  sourceRef: z.string().min(1),
  timestamp: z.string().datetime(),
  text: z.string().min(1),
  meta: z.record(z.any()).optional()
});

export async function symbolEventsRoutes(
  fastify: FastifyInstance,
  prisma: PrismaClient,
  aiProvider: AIProvider
) {
  // Ingest a new symbol event
  fastify.post<{ Body: IngestEventRequest }>('/api/symbol-events/ingest', async (request, reply) => {
    try {
      const data = IngestEventSchema.parse(request.body);

      // Extract symbols from text
      logger.info(`Extracting symbols from text for sourceRef: ${data.sourceRef}`);
      const { symbols, confidence } = await aiProvider.extractSymbols(data.text);

      logger.info(`Extracted ${symbols.length} symbols with confidence ${confidence}`);

      // Save to database
      const symbolEvent = await prisma.symbolEvent.create({
        data: {
          communityId: data.communityId,
          sourceType: data.sourceType,
          sourceRef: data.sourceRef,
          timestamp: new Date(data.timestamp),
          text: data.text,
          extractedSymbols: symbols,
          meta: data.meta || {}
        }
      });

      return reply.status(201).send({
        success: true,
        data: {
          id: symbolEvent.id,
          symbols,
          confidence
        }
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return reply.status(400).send({
          success: false,
          error: 'Validation error',
          details: error.errors
        });
      }

      logger.error('Error ingesting symbol event:', error);
      return reply.status(500).send({
        success: false,
        error: 'Internal server error'
      });
    }
  });

  // Get symbol events for a community
  fastify.get<{
    Params: { communityId: string };
    Querystring: { limit?: string; offset?: string };
  }>('/api/symbol-events/:communityId', async (request, reply) => {
    try {
      const { communityId } = request.params;
      const limit = parseInt(request.query.limit || '50');
      const offset = parseInt(request.query.offset || '0');

      const events = await prisma.symbolEvent.findMany({
        where: { communityId },
        orderBy: { timestamp: 'desc' },
        take: limit,
        skip: offset
      });

      const total = await prisma.symbolEvent.count({
        where: { communityId }
      });

      return reply.send({
        success: true,
        data: {
          events,
          total,
          limit,
          offset
        }
      });
    } catch (error) {
      logger.error('Error fetching symbol events:', error);
      return reply.status(500).send({
        success: false,
        error: 'Internal server error'
      });
    }
  });

  // Get a specific symbol event
  fastify.get<{ Params: { id: string } }>('/api/symbol-events/event/:id', async (request, reply) => {
    try {
      const event = await prisma.symbolEvent.findUnique({
        where: { id: request.params.id }
      });

      if (!event) {
        return reply.status(404).send({
          success: false,
          error: 'Event not found'
        });
      }

      return reply.send({
        success: true,
        data: event
      });
    } catch (error) {
      logger.error('Error fetching symbol event:', error);
      return reply.status(500).send({
        success: false,
        error: 'Internal server error'
      });
    }
  });
}
