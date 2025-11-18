import { FastifyError, FastifyReply, FastifyRequest } from 'fastify';
import { logger } from '../utils/logger';
import { Metrics } from '../adapters/metrics.adapter';

export class AppError extends Error {
  constructor(
    public statusCode: number,
    public message: string,
    public code?: string,
    public details?: any
  ) {
    super(message);
    this.name = 'AppError';
    Error.captureStackTrace(this, this.constructor);
  }

  static badRequest(message: string, details?: any): AppError {
    return new AppError(400, message, 'BAD_REQUEST', details);
  }

  static unauthorized(message: string = 'Unauthorized'): AppError {
    return new AppError(401, message, 'UNAUTHORIZED');
  }

  static forbidden(message: string = 'Forbidden'): AppError {
    return new AppError(403, message, 'FORBIDDEN');
  }

  static notFound(message: string = 'Resource not found'): AppError {
    return new AppError(404, message, 'NOT_FOUND');
  }

  static conflict(message: string, details?: any): AppError {
    return new AppError(409, message, 'CONFLICT', details);
  }

  static internal(message: string = 'Internal server error', details?: any): AppError {
    return new AppError(500, message, 'INTERNAL_ERROR', details);
  }

  static tooManyRequests(message: string = 'Too many requests'): AppError {
    return new AppError(429, message, 'RATE_LIMIT_EXCEEDED');
  }
}

export interface ErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
    details?: any;
    requestId?: string;
  };
}

/**
 * Centralized error handler for Fastify
 */
export function errorHandler(
  error: FastifyError | AppError | Error,
  request: FastifyRequest,
  reply: FastifyReply
) {
  const requestId = request.id;

  // Handle AppError
  if (error instanceof AppError) {
    logger.warn(`AppError [${requestId}]: ${error.message}`, {
      code: error.code,
      statusCode: error.statusCode,
      path: request.url,
      details: error.details
    });

    Metrics.counter('api_errors', 1, {
      code: error.code || 'unknown',
      status: error.statusCode
    });

    const response: ErrorResponse = {
      success: false,
      error: {
        code: error.code || 'ERROR',
        message: error.message,
        details: error.details,
        requestId
      }
    };

    return reply.status(error.statusCode).send(response);
  }

  // Handle Fastify validation errors
  if ('validation' in error && error.validation) {
    logger.warn(`Validation error [${requestId}]:`, error.validation);

    Metrics.counter('api_errors', 1, {
      code: 'VALIDATION_ERROR',
      status: 400
    });

    const response: ErrorResponse = {
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Request validation failed',
        details: error.validation,
        requestId
      }
    };

    return reply.status(400).send(response);
  }

  // Handle Prisma errors
  if (error.name === 'PrismaClientKnownRequestError') {
    logger.error(`Database error [${requestId}]:`, error);

    Metrics.counter('api_errors', 1, {
      code: 'DATABASE_ERROR',
      status: 500
    });

    const response: ErrorResponse = {
      success: false,
      error: {
        code: 'DATABASE_ERROR',
        message: 'Database operation failed',
        requestId
      }
    };

    return reply.status(500).send(response);
  }

  // Handle all other errors
  logger.error(`Unhandled error [${requestId}]:`, {
    name: error.name,
    message: error.message,
    stack: error.stack
  });

  Metrics.counter('api_errors', 1, {
    code: 'INTERNAL_ERROR',
    status: 500
  });

  const response: ErrorResponse = {
    success: false,
    error: {
      code: 'INTERNAL_ERROR',
      message: process.env.NODE_ENV === 'production'
        ? 'An unexpected error occurred'
        : error.message,
      requestId
    }
  };

  return reply.status(500).send(response);
}

/**
 * Async error wrapper for route handlers
 */
export function asyncHandler<T extends (...args: any[]) => Promise<any>>(fn: T): T {
  return (async (...args: Parameters<T>) => {
    try {
      return await fn(...args);
    } catch (error) {
      throw error;
    }
  }) as T;
}
