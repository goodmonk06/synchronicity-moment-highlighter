import Fastify from 'fastify';
import cors from '@fastify/cors';
import { PrismaClient } from '@prisma/client';
import dotenv from 'dotenv';
import { symbolEventsRoutes } from './routes/symbol-events';
import { clustersRoutes } from './routes/clusters';
import { clusteringJobsRoutes } from './routes/clustering-jobs';
import { communitiesRoutes } from './routes/communities';
import { symbolGlossaryRoutes } from './routes/symbol-glossary';
import { feedbackRoutes } from './routes/feedback';
import { notificationsRoutes } from './routes/notifications';
import { exportsRoutes } from './routes/exports';
import { AIProviderFactory } from './services/ai-provider-factory';
import { ClusteringEngine } from './services/clustering-engine';
import { ClusteringConfig } from './types';
import { logger } from './utils/logger';
import { errorHandler } from './middleware/error-handler';
import { requestTracingMiddleware, requestLoggingMiddleware } from './middleware/request-tracing';
import { Metrics, InMemoryMetricsAdapter, LoggingMetricsAdapter } from './adapters/metrics.adapter';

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

  // Initialize metrics
  const metricsAdapter = process.env.METRICS_ADAPTER === 'logging'
    ? new LoggingMetricsAdapter()
    : new InMemoryMetricsAdapter();
  Metrics.setAdapter(metricsAdapter);

  // Initialize Fastify
  const fastify = Fastify({
    logger: {
      level: process.env.LOG_LEVEL || 'info'
    },
    requestIdHeader: 'x-request-id',
    genReqId: () => {
      return Date.now().toString(36) + Math.random().toString(36).substring(2);
    }
  });

  // Register CORS
  await fastify.register(cors, {
    origin: true,
    credentials: true,
    exposedHeaders: ['x-correlation-id', 'x-request-id']
  });

  // Add request tracing middleware
  fastify.addHook('onRequest', requestTracingMiddleware);
  fastify.addHook('onRequest', requestLoggingMiddleware);

  // Set error handler
  fastify.setErrorHandler(errorHandler);

  // Health check with dependency status
  fastify.get('/health', async () => {
    const dbHealthy = await prisma.$queryRaw`SELECT 1`.then(() => true).catch(() => false);

    return {
      status: dbHealthy ? 'ok' : 'degraded',
      timestamp: new Date().toISOString(),
      dependencies: {
        database: dbHealthy ? 'healthy' : 'unhealthy'
      }
    };
  });

  // Metrics endpoint
  fastify.get('/metrics', async () => {
    if (metricsAdapter instanceof InMemoryMetricsAdapter) {
      return metricsAdapter.getMetrics();
    }
    return { message: 'Metrics adapter does not support retrieval' };
  });

  // Register routes
  await communitiesRoutes(fastify, prisma);
  await symbolEventsRoutes(fastify, prisma, aiProvider);
  await symbolGlossaryRoutes(fastify, prisma);
  await clustersRoutes(fastify, prisma);
  await feedbackRoutes(fastify, prisma);
  await notificationsRoutes(fastify, prisma);
  await exportsRoutes(fastify, prisma);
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
