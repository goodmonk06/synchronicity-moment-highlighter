import { NotificationChannel } from '@prisma/client';

export interface NotificationPayload {
  title: string;
  message: string;
  clusterld?: string;
  metadata?: Record<string, any>;
}

export interface INotificationAdapter {
  readonly channel: NotificationChannel;
  send(destination: string, payload: NotificationPayload): Promise<boolean>;
  validateDestination(destination: string): boolean;
}

/**
 * Email notification adapter
 */
export class EmailNotificationAdapter implements INotificationAdapter {
  readonly channel = NotificationChannel.EMAIL;

  async send(destination: string, payload: NotificationPayload): Promise<boolean> {
    // TODO: Integrate with email service (SendGrid, AWS SES, etc.)
    console.log(`[EMAIL] Sending to ${destination}:`, payload.title);
    return true;
  }

  validateDestination(destination: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(destination);
  }
}

/**
 * Webhook notification adapter
 */
export class WebhookNotificationAdapter implements INotificationAdapter {
  readonly channel = NotificationChannel.WEBHOOK;

  async send(destination: string, payload: NotificationPayload): Promise<boolean> {
    try {
      const response = await fetch(destination, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'User-Agent': 'Synchronicity-Highlighter/1.0'
        },
        body: JSON.stringify(payload)
      });

      return response.ok;
    } catch (error) {
      console.error('[WEBHOOK] Send failed:', error);
      return false;
    }
  }

  validateDestination(destination: string): boolean {
    try {
      const url = new URL(destination);
      return url.protocol === 'http:' || url.protocol === 'https:';
    } catch {
      return false;
    }
  }
}

/**
 * Slack notification adapter
 */
export class SlackNotificationAdapter implements INotificationAdapter {
  readonly channel = NotificationChannel.SLACK;

  async send(destination: string, payload: NotificationPayload): Promise<boolean> {
    try {
      const slackPayload = {
        text: payload.title,
        blocks: [
          {
            type: 'section',
            text: {
              type: 'mrkdwn',
              text: `*${payload.title}*\n${payload.message}`
            }
          }
        ]
      };

      const response = await fetch(destination, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(slackPayload)
      });

      return response.ok;
    } catch (error) {
      console.error('[SLACK] Send failed:', error);
      return false;
    }
  }

  validateDestination(destination: string): boolean {
    return destination.includes('hooks.slack.com');
  }
}

/**
 * Discord notification adapter
 */
export class DiscordNotificationAdapter implements INotificationAdapter {
  readonly channel = NotificationChannel.DISCORD;

  async send(destination: string, payload: NotificationPayload): Promise<boolean> {
    try {
      const discordPayload = {
        content: `**${payload.title}**\n${payload.message}`,
        embeds: payload.metadata ? [
          {
            title: payload.title,
            description: payload.message,
            color: 0x8B5CF6
          }
        ] : undefined
      };

      const response = await fetch(destination, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(discordPayload)
      });

      return response.ok;
    } catch (error) {
      console.error('[DISCORD] Send failed:', error);
      return false;
    }
  }

  validateDestination(destination: string): boolean {
    return destination.includes('discord.com/api/webhooks');
  }
}

/**
 * In-app notification adapter (stores in database)
 */
export class InAppNotificationAdapter implements INotificationAdapter {
  readonly channel = NotificationChannel.IN_APP;

  async send(destination: string, payload: NotificationPayload): Promise<boolean> {
    // TODO: Store in notification table for user to see in UI
    console.log(`[IN-APP] Notification for user ${destination}:`, payload.title);
    return true;
  }

  validateDestination(destination: string): boolean {
    return destination.length > 0;
  }
}

/**
 * Factory for creating notification adapters
 */
export class NotificationAdapterFactory {
  private static adapters: Map<NotificationChannel, INotificationAdapter> = new Map([
    [NotificationChannel.EMAIL, new EmailNotificationAdapter()],
    [NotificationChannel.WEBHOOK, new WebhookNotificationAdapter()],
    [NotificationChannel.SLACK, new SlackNotificationAdapter()],
    [NotificationChannel.DISCORD, new DiscordNotificationAdapter()],
    [NotificationChannel.IN_APP, new InAppNotificationAdapter()]
  ]);

  static getAdapter(channel: NotificationChannel): INotificationAdapter {
    const adapter = this.adapters.get(channel);
    if (!adapter) {
      throw new Error(`No adapter found for channel: ${channel}`);
    }
    return adapter;
  }

  static registerAdapter(channel: NotificationChannel, adapter: INotificationAdapter): void {
    this.adapters.set(channel, adapter);
  }
}
