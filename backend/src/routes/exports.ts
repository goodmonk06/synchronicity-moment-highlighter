import { FastifyInstance } from 'fastify';
import { PrismaClient, ExportFormat } from '@prisma/client';
import { z } from 'zod';
import { ExportService } from '../services/export.service';
import { asyncHandler } from '../middleware/error-handler';

const CreateExportSchema = z.object({
  clusterId: z.string(),
  format: z.nativeEnum(ExportFormat),
  exportedBy: z.string().optional()
});

export async function exportsRoutes(fastify: FastifyInstance, prisma: PrismaClient) {
  const service = new ExportService(prisma);

  // Create export
  fastify.post('/api/exports', asyncHandler(async (request, reply) => {
    const data = CreateExportSchema.parse(request.body);
    const result = await service.export(data);

    // Return the exported content with appropriate headers
    return reply
      .header('Content-Type', result.mimeType)
      .header('Content-Disposition', `attachment; filename="${result.filename}"`)
      .send(result.content);
  }));

  // List exports
  fastify.get<{
    Querystring: {
      clusterId?: string;
      format?: ExportFormat;
      limit?: string;
      offset?: string;
    };
  }>('/api/exports', asyncHandler(async (request, reply) => {
    const limit = parseInt(request.query.limit || '50');
    const offset = parseInt(request.query.offset || '0');

    const result = await service.listExports({
      clusterId: request.query.clusterId,
      format: request.query.format,
      limit,
      offset
    });

    return reply.send({
      success: true,
      data: result
    });
  }));

  // Get export by ID
  fastify.get<{
    Params: { id: string };
  }>('/api/exports/:id', asyncHandler(async (request, reply) => {
    const exportRecord = await service.getExportById(request.params.id);

    return reply.send({
      success: true,
      data: exportRecord
    });
  }));

  // Delete export
  fastify.delete<{
    Params: { id: string };
  }>('/api/exports/:id', asyncHandler(async (request, reply) => {
    await service.delete(request.params.id);

    return reply.send({
      success: true,
      message: 'Export deleted'
    });
  }));
}
