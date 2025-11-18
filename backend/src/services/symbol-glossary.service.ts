import { PrismaClient, SymbolDefinition, Prisma } from '@prisma/client';
import { AppError } from '../middleware/error-handler';
import { eventBus, createEvent, DomainEventType } from '../events/domain-events';
import { Metrics } from '../adapters/metrics.adapter';

export interface CreateSymbolDefinitionInput {
  communityId: string;
  symbol: string;
  category?: string;
  meaning: string;
  culturalContext?: string;
  relatedSymbols?: string[];
  createdBy?: string;
}

export interface UpdateSymbolDefinitionInput {
  category?: string;
  meaning?: string;
  culturalContext?: string;
  relatedSymbols?: string[];
}

export class SymbolGlossaryService {
  constructor(private prisma: PrismaClient) {}

  async define(input: CreateSymbolDefinitionInput): Promise<SymbolDefinition> {
    // Check if already exists
    const existing = await this.prisma.symbolDefinition.findUnique({
      where: {
        communityId_symbol: {
          communityId: input.communityId,
          symbol: input.symbol.toLowerCase()
        }
      }
    });

    if (existing) {
      throw AppError.conflict(`Symbol '${input.symbol}' already defined in this community`);
    }

    const definition = await this.prisma.symbolDefinition.create({
      data: {
        communityId: input.communityId,
        symbol: input.symbol.toLowerCase(),
        category: input.category,
        meaning: input.meaning,
        culturalContext: input.culturalContext,
        relatedSymbols: input.relatedSymbols || [],
        createdBy: input.createdBy
      }
    });

    await eventBus.publish(
      createEvent(DomainEventType.SYMBOL_DEFINED, {
        communityId: input.communityId,
        symbol: input.symbol,
        category: input.category
      })
    );

    Metrics.counter('symbol_defined', 1, {
      community: input.communityId,
      category: input.category || 'uncategorized'
    });

    return definition;
  }

  async findById(id: string): Promise<SymbolDefinition> {
    const definition = await this.prisma.symbolDefinition.findUnique({
      where: { id }
    });

    if (!definition) {
      throw AppError.notFound('Symbol definition not found');
    }

    return definition;
  }

  async findBySymbol(communityId: string, symbol: string): Promise<SymbolDefinition | null> {
    return this.prisma.symbolDefinition.findUnique({
      where: {
        communityId_symbol: {
          communityId,
          symbol: symbol.toLowerCase()
        }
      }
    });
  }

  async search(params: {
    communityId: string;
    query?: string;
    category?: string;
    limit?: number;
    offset?: number;
  }): Promise<{ definitions: SymbolDefinition[]; total: number }> {
    const where: Prisma.SymbolDefinitionWhereInput = {
      communityId: params.communityId,
      ...(params.category && { category: params.category }),
      ...(params.query && {
        OR: [
          { symbol: { contains: params.query, mode: 'insensitive' } },
          { meaning: { contains: params.query, mode: 'insensitive' } }
        ]
      })
    };

    const [definitions, total] = await Promise.all([
      this.prisma.symbolDefinition.findMany({
        where,
        take: params.limit || 50,
        skip: params.offset || 0,
        orderBy: { usageCount: 'desc' }
      }),
      this.prisma.symbolDefinition.count({ where })
    ]);

    return { definitions, total };
  }

  async update(id: string, input: UpdateSymbolDefinitionInput): Promise<SymbolDefinition> {
    await this.findById(id);

    const updated = await this.prisma.symbolDefinition.update({
      where: { id },
      data: {
        category: input.category,
        meaning: input.meaning,
        culturalContext: input.culturalContext,
        relatedSymbols: input.relatedSymbols
      }
    });

    Metrics.counter('symbol_updated', 1);

    return updated;
  }

  async delete(id: string): Promise<void> {
    await this.findById(id);

    await this.prisma.symbolDefinition.delete({
      where: { id }
    });

    Metrics.counter('symbol_deleted', 1);
  }

  async incrementUsage(communityId: string, symbols: string[]): Promise<void> {
    // Increment usage count for all symbols that have definitions
    for (const symbol of symbols) {
      await this.prisma.symbolDefinition.updateMany({
        where: {
          communityId,
          symbol: symbol.toLowerCase()
        },
        data: {
          usageCount: { increment: 1 }
        }
      });
    }
  }

  async getCategories(communityId: string): Promise<string[]> {
    const result = await this.prisma.symbolDefinition.findMany({
      where: {
        communityId,
        category: { not: null }
      },
      select: { category: true },
      distinct: ['category']
    });

    return result
      .map(r => r.category)
      .filter((c): c is string => c !== null)
      .sort();
  }

  async getRelatedSymbols(communityId: string, symbol: string): Promise<SymbolDefinition[]> {
    const definition = await this.findBySymbol(communityId, symbol);

    if (!definition || !Array.isArray(definition.relatedSymbols)) {
      return [];
    }

    const relatedSymbols = definition.relatedSymbols as string[];

    const related = await this.prisma.symbolDefinition.findMany({
      where: {
        communityId,
        symbol: { in: relatedSymbols.map(s => s.toLowerCase()) }
      }
    });

    return related;
  }
}
