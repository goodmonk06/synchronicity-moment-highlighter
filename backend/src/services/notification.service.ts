import { PrismaClient, NotificationRule, NotificationChannel } from '@prisma/client';
import { AppError } from '../middleware/error-handler';
import { eventBus, DomainEventType, ClusterCreatedEvent } from '../events/domain-events';
import { NotificationAdapterFactory, NotificationPayload } from '../adapters/notification.adapter';
import { Metrics } from '../adapters/metrics.adapter';
import { logger } from '../utils/logger';

export interface CreateNotificationRuleInput {
  communityId: string;
  name: string;
  enabled?: boolean;
  minScore?: number;
  requiredSymbols?: string[];
  channel: NotificationChannel;
  destination: string;
  metadata?: Record<string, any>;
}

export interface UpdateNotificationRuleInput {
  name?: string;
  enabled?: boolean;
  minScore?: number;
  requiredSymbols?: string[];
  destination?: string;
  metadata?: Record<string, any>;
}

export class NotificationService {
  constructor(private prisma: PrismaClient) {
    // Subscribe to cluster created events
    eventBus.on(DomainEventType.CLUSTER_CREATED, this.handleClusterCreated.bind(this));
  }

  async create(input: CreateNotificationRuleInput): Promise<NotificationRule> {
    // Validate destination format
    const adapter = NotificationAdapterFactory.getAdapter(input.channel);
    if (!adapter.validateDestination(input.destination)) {
      throw AppError.badRequest(`Invalid destination format for ${input.channel}`);
    }

    const rule = await this.prisma.notificationRule.create({
      data: {
        communityId: input.communityId,
        name: input.name,
        enabled: input.enabled ?? true,
        minScore: input.minScore ?? 0.7,
        requiredSymbols: input.requiredSymbols || [],
        channel: input.channel,
        destination: input.destination,
        metadata: input.metadata || {}
      }
    });

    Metrics.counter('notification_rule_created', 1, { channel: input.channel });

    return rule;
  }

  async findById(id: string): Promise<NotificationRule> {
    const rule = await this.prisma.notificationRule.findUnique({
      where: { id }
    });

    if (!rule) {
      throw AppError.notFound('Notification rule not found');
    }

    return rule;
  }

  async listForCommunity(communityId: string, params?: {
    enabled?: boolean;
    limit?: number;
    offset?: number;
  }): Promise<{ rules: NotificationRule[]; total: number }> {
    const where = {
      communityId,
      ...(params?.enabled !== undefined && { enabled: params.enabled })
    };

    const [rules, total] = await Promise.all([
      this.prisma.notificationRule.findMany({
        where,
        take: params?.limit || 50,
        skip: params?.offset || 0,
        orderBy: { createdAt: 'desc' }
      }),
      this.prisma.notificationRule.count({ where })
    ]);

    return { rules, total };
  }

  async update(id: string, input: UpdateNotificationRuleInput): Promise<NotificationRule> {
    const existing = await this.findById(id);

    // If destination is being updated, validate it
    if (input.destination) {
      const adapter = NotificationAdapterFactory.getAdapter(existing.channel);
      if (!adapter.validateDestination(input.destination)) {
        throw AppError.badRequest(`Invalid destination format for ${existing.channel}`);
      }
    }

    const updated = await this.prisma.notificationRule.update({
      where: { id },
      data: {
        name: input.name,
        enabled: input.enabled,
        minScore: input.minScore,
        requiredSymbols: input.requiredSymbols,
        destination: input.destination,
        metadata: input.metadata
      }
    });

    Metrics.counter('notification_rule_updated', 1);

    return updated;
  }

  async delete(id: string): Promise<void> {
    await this.findById(id);

    await this.prisma.notificationRule.delete({
      where: { id }
    });

    Metrics.counter('notification_rule_deleted', 1);
  }

  async testRule(id: string): Promise<boolean> {
    const rule = await this.findById(id);

    const payload: NotificationPayload = {
      title: 'Test Notification',
      message: `This is a test notification from rule: ${rule.name}`,
      metadata: { test: true, ruleId: id }
    };

    return this.sendNotification(rule.channel, rule.destination, payload);
  }

  private async handleClusterCreated(event: ClusterCreatedEvent): Promise<void> {
    const { clusterId, communityId, score, themeKeywords } = event.payload;

    // Find matching notification rules
    const rules = await this.prisma.notificationRule.findMany({
      where: {
        communityId,
        enabled: true,
        minScore: { lte: score }
      }
    });

    for (const rule of rules) {
      try {
        // Check if required symbols are present
        const requiredSymbols = rule.requiredSymbols as string[];
        if (requiredSymbols && requiredSymbols.length > 0) {
          const hasAllSymbols = requiredSymbols.every(sym =>
            themeKeywords.some(keyword => keyword.toLowerCase().includes(sym.toLowerCase()))
          );

          if (!hasAllSymbols) {
            continue;
          }
        }

        // Send notification
        const payload: NotificationPayload = {
          title: 'New Synchronicity Cluster Detected',
          message: `A new synchronicity cluster with score ${(score * 100).toFixed(0)}% has been detected. Themes: ${themeKeywords.slice(0, 5).join(', ')}`,
          clusterId,
          metadata: {
            score,
            themeKeywords,
            eventCount: event.payload.eventCount
          }
        };

        const sent = await this.sendNotification(rule.channel, rule.destination, payload);

        if (sent) {
          // Update last triggered time
          await this.prisma.notificationRule.update({
            where: { id: rule.id },
            data: {
              lastTriggered: new Date(),
              triggerCount: { increment: 1 }
            }
          });

          logger.info(`Notification sent for cluster ${clusterId} via ${rule.channel}`);
        }
      } catch (error) {
        logger.error(`Failed to send notification for rule ${rule.id}:`, error);
      }
    }
  }

  private async sendNotification(
    channel: NotificationChannel,
    destination: string,
    payload: NotificationPayload
  ): Promise<boolean> {
    try {
      const adapter = NotificationAdapterFactory.getAdapter(channel);
      const sent = await adapter.send(destination, payload);

      Metrics.counter('notifications_sent', 1, {
        channel,
        success: sent ? 'true' : 'false'
      });

      return sent;
    } catch (error) {
      logger.error(`Notification send failed:`, error);
      Metrics.counter('notifications_failed', 1, { channel });
      return false;
    }
  }
}
