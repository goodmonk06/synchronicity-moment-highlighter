import { FastifyInstance } from 'fastify';
import { PrismaClient } from '@prisma/client';
import { ClusterWithEvents } from '../types';
import { logger } from '../utils/logger';

export async function clustersRoutes(fastify: FastifyInstance, prisma: PrismaClient) {
  // Get recent clusters for a community
  fastify.get<{
    Params: { communityId: string };
    Querystring: { limit?: string; minScore?: string };
  }>('/api/communities/:communityId/clusters/recent', async (request, reply) => {
    try {
      const { communityId } = request.params;
      const limit = parseInt(request.query.limit || '20');
      const minScore = parseFloat(request.query.minScore || '0');

      const clusters = await prisma.synchronicityCluster.findMany({
        where: {
          communityId,
          score: {
            gte: minScore
          }
        },
        orderBy: [
          { score: 'desc' },
          { createdAt: 'desc' }
        ],
        take: limit,
        include: {
          links: {
            include: {
              symbolEvent: true
            }
          }
        }
      });

      const formattedClusters = clusters.map(cluster => ({
        id: cluster.id,
        communityId: cluster.communityId,
        windowStart: cluster.windowStart,
        windowEnd: cluster.windowEnd,
        themeKeywords: cluster.themeKeywords,
        score: cluster.score,
        summary: cluster.summary,
        createdAt: cluster.createdAt,
        eventCount: cluster.links.length
      }));

      return reply.send({
        success: true,
        data: formattedClusters
      });
    } catch (error) {
      logger.error('Error fetching clusters:', error);
      return reply.status(500).send({
        success: false,
        error: 'Internal server error'
      });
    }
  });

  // Get detailed information about a specific cluster
  fastify.get<{ Params: { id: string } }>('/api/clusters/:id', async (request, reply) => {
    try {
      const cluster = await prisma.synchronicityCluster.findUnique({
        where: { id: request.params.id },
        include: {
          links: {
            include: {
              symbolEvent: true
            },
            orderBy: {
              contributionScore: 'desc'
            }
          }
        }
      });

      if (!cluster) {
        return reply.status(404).send({
          success: false,
          error: 'Cluster not found'
        });
      }

      const formattedCluster: ClusterWithEvents = {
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

      return reply.send({
        success: true,
        data: formattedCluster
      });
    } catch (error) {
      logger.error('Error fetching cluster details:', error);
      return reply.status(500).send({
        success: false,
        error: 'Internal server error'
      });
    }
  });

  // Get all clusters (for dashboard overview)
  fastify.get<{
    Querystring: { limit?: string; offset?: string; minScore?: string };
  }>('/api/clusters', async (request, reply) => {
    try {
      const limit = parseInt(request.query.limit || '50');
      const offset = parseInt(request.query.offset || '0');
      const minScore = parseFloat(request.query.minScore || '0');

      const clusters = await prisma.synchronicityCluster.findMany({
        where: {
          score: {
            gte: minScore
          }
        },
        orderBy: [
          { score: 'desc' },
          { createdAt: 'desc' }
        ],
        take: limit,
        skip: offset,
        include: {
          links: {
            select: {
              id: true
            }
          }
        }
      });

      const total = await prisma.synchronicityCluster.count({
        where: {
          score: {
            gte: minScore
          }
        }
      });

      const formattedClusters = clusters.map(cluster => ({
        id: cluster.id,
        communityId: cluster.communityId,
        windowStart: cluster.windowStart,
        windowEnd: cluster.windowEnd,
        themeKeywords: cluster.themeKeywords,
        score: cluster.score,
        summary: cluster.summary,
        createdAt: cluster.createdAt,
        eventCount: cluster.links.length
      }));

      return reply.send({
        success: true,
        data: {
          clusters: formattedClusters,
          total,
          limit,
          offset
        }
      });
    } catch (error) {
      logger.error('Error fetching clusters:', error);
      return reply.status(500).send({
        success: false,
        error: 'Internal server error'
      });
    }
  });
}
