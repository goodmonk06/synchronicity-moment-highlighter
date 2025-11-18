import { FastifyReply, FastifyRequest } from 'fastify';
import { randomUUID } from 'crypto';

declare module 'fastify' {
  interface FastifyRequest {
    correlationId: string;
  }
}

/**
 * Add correlation ID to all requests for tracing
 */
export async function requestTracingMiddleware(
  request: FastifyRequest,
  reply: FastifyReply
) {
  // Get correlation ID from header or generate new one
  const correlationId =
    (request.headers['x-correlation-id'] as string) ||
    (request.headers['x-request-id'] as string) ||
    randomUUID();

  request.correlationId = correlationId;
  reply.header('x-correlation-id', correlationId);
}

/**
 * Request logging middleware
 */
export async function requestLoggingMiddleware(
  request: FastifyRequest,
  reply: FastifyReply
) {
  const startTime = Date.now();

  // Log request
  request.log.info({
    correlationId: request.correlationId,
    method: request.method,
    url: request.url,
    ip: request.ip
  }, 'Incoming request');

  // Log response on completion
  reply.addHook('onSend', async (request, reply) => {
    const duration = Date.now() - startTime;

    request.log.info({
      correlationId: request.correlationId,
      method: request.method,
      url: request.url,
      statusCode: reply.statusCode,
      duration
    }, 'Request completed');
  });
}
