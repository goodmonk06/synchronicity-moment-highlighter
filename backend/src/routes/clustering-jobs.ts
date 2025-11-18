import { FastifyInstance } from 'fastify';
import { PrismaClient } from '@prisma/client';
import { ClusteringEngine } from '../services/clustering-engine';
import { logger } from '../utils/logger';

export async function clusteringJobsRoutes(
  fastify: FastifyInstance,
  clusteringEngine: ClusteringEngine,
  prisma: PrismaClient
) {
  // Manually trigger clustering for a community
  fastify.post<{ Body: { communityId: string } }>(
    '/api/clustering/trigger',
    async (request, reply) => {
      try {
        const { communityId } = request.body;

        if (!communityId) {
          return reply.status(400).send({
            success: false,
            error: 'communityId is required'
          });
        }

        // Run clustering asynchronously
        clusteringEngine.runClustering(communityId).catch(error => {
          logger.error(`Clustering job failed for community ${communityId}:`, error);
        });

        return reply.send({
          success: true,
          message: `Clustering job started for community ${communityId}`
        });
      } catch (error) {
        logger.error('Error triggering clustering:', error);
        return reply.status(500).send({
          success: false,
          error: 'Internal server error'
        });
      }
    }
  );

  // Get statistics about clustering
  fastify.get('/api/clustering/stats', async (request, reply) => {
    try {
      const totalEvents = await prisma.symbolEvent.count();
      const totalClusters = await prisma.synchronicityCluster.count();
      const avgScore = await prisma.synchronicityCluster.aggregate({
        _avg: {
          score: true
        }
      });

      // Get top communities by cluster count
      const topCommunities = await prisma.synchronicityCluster.groupBy({
        by: ['communityId'],
        _count: {
          id: true
        },
        orderBy: {
          _count: {
            id: 'desc'
          }
        },
        take: 10
      });

      return reply.send({
        success: true,
        data: {
          totalEvents,
          totalClusters,
          averageScore: avgScore._avg.score || 0,
          topCommunities: topCommunities.map(c => ({
            communityId: c.communityId,
            clusterCount: c._count.id
          }))
        }
      });
    } catch (error) {
      logger.error('Error fetching clustering stats:', error);
      return reply.status(500).send({
        success: false,
        error: 'Internal server error'
      });
    }
  });
}
