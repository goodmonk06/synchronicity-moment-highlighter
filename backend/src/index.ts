import Fastify from 'fastify';
import cors from '@fastify/cors';
import { PrismaClient } from '@prisma/client';
import dotenv from 'dotenv';
import { symbolEventsRoutes } from './routes/symbol-events';
import { clustersRoutes } from './routes/clusters';
import { clusteringJobsRoutes } from './routes/clustering-jobs';
import { AIProviderFactory } from './services/ai-provider-factory';
import { ClusteringEngine } from './services/clustering-engine';
import { ClusteringConfig } from './types';
import { logger } from './utils/logger';

dotenv.config();

const PORT = parseInt(process.env.BACKEND_PORT || '3001');
const HOST = process.env.BACKEND_HOST || '0.0.0.0';

async function main() {
  // Initialize Prisma
  const prisma = new PrismaClient();

  // Initialize AI provider
  const aiProvider = AIProviderFactory.createProvider();

  // Initialize clustering engine
  const clusteringConfig: ClusteringConfig = {
    timeWindowHours: parseInt(process.env.CLUSTERING_TIME_WINDOW_HOURS || '24'),
    minEvents: parseInt(process.env.CLUSTERING_MIN_EVENTS || '2'),
    similarityThreshold: parseFloat(process.env.CLUSTERING_SIMILARITY_THRESHOLD || '0.6')
  };

  const clusteringEngine = new ClusteringEngine(prisma, aiProvider, clusteringConfig);

  // Initialize Fastify
  const fastify = Fastify({
    logger: {
      level: process.env.LOG_LEVEL || 'info'
    }
  });

  // Register CORS
  await fastify.register(cors, {
    origin: true,
    credentials: true
  });

  // Health check
  fastify.get('/health', async () => {
    return { status: 'ok', timestamp: new Date().toISOString() };
  });

  // Register routes
  await symbolEventsRoutes(fastify, prisma, aiProvider);
  await clustersRoutes(fastify, prisma);
  await clusteringJobsRoutes(fastify, clusteringEngine, prisma);

  // Graceful shutdown
  const signals = ['SIGINT', 'SIGTERM'];
  signals.forEach(signal => {
    process.on(signal, async () => {
      logger.info(`Received ${signal}, shutting down gracefully...`);
      await fastify.close();
      await prisma.$disconnect();
      process.exit(0);
    });
  });

  // Start server
  try {
    await fastify.listen({ port: PORT, host: HOST });
    logger.info(`Server listening on ${HOST}:${PORT}`);
    logger.info(`AI Provider: ${process.env.AI_PROVIDER || 'simple'}`);
    logger.info(`Clustering config: ${JSON.stringify(clusteringConfig)}`);
  } catch (err) {
    logger.error('Error starting server:', err);
    process.exit(1);
  }
}

main();
