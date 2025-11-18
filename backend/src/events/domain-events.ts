import { SourceType, ClusterStatus, FeedbackType } from '@prisma/client';

export enum DomainEventType {
  SYMBOL_EVENT_CREATED = 'symbol_event.created',
  SYMBOL_EVENT_PROCESSED = 'symbol_event.processed',
  CLUSTER_CREATED = 'cluster.created',
  CLUSTER_UPDATED = 'cluster.updated',
  CLUSTER_ARCHIVED = 'cluster.archived',
  FEEDBACK_RECEIVED = 'feedback.received',
  NOTIFICATION_TRIGGERED = 'notification.triggered',
  EXPORT_COMPLETED = 'export.completed',
  COMMUNITY_CREATED = 'community.created',
  SYMBOL_DEFINED = 'symbol.defined'
}

export interface BaseDomainEvent {
  type: DomainEventType;
  timestamp: Date;
  correlationId?: string;
  metadata?: Record<string, any>;
}

export interface SymbolEventCreatedEvent extends BaseDomainEvent {
  type: DomainEventType.SYMBOL_EVENT_CREATED;
  payload: {
    eventId: string;
    communityId: string;
    sourceType: SourceType;
    symbolCount: number;
  };
}

export interface SymbolEventProcessedEvent extends BaseDomainEvent {
  type: DomainEventType.SYMBOL_EVENT_PROCESSED;
  payload: {
    eventId: string;
    communityId: string;
    symbols: string[];
    confidence: number;
  };
}

export interface ClusterCreatedEvent extends BaseDomainEvent {
  type: DomainEventType.CLUSTER_CREATED;
  payload: {
    clusterId: string;
    communityId: string;
    score: number;
    eventCount: number;
    themeKeywords: string[];
  };
}

export interface ClusterUpdatedEvent extends BaseDomainEvent {
  type: DomainEventType.CLUSTER_UPDATED;
  payload: {
    clusterId: string;
    communityId: string;
    status: ClusterStatus;
    changes: Record<string, any>;
  };
}

export interface ClusterArchivedEvent extends BaseDomainEvent {
  type: DomainEventType.CLUSTER_ARCHIVED;
  payload: {
    clusterId: string;
    communityId: string;
    archivedBy?: string;
  };
}

export interface FeedbackReceivedEvent extends BaseDomainEvent {
  type: DomainEventType.FEEDBACK_RECEIVED;
  payload: {
    clusterId: string;
    communityId: string;
    feedbackType: FeedbackType;
    rating?: number;
  };
}

export interface NotificationTriggeredEvent extends BaseDomainEvent {
  type: DomainEventType.NOTIFICATION_TRIGGERED;
  payload: {
    ruleId: string;
    clusterId: string;
    communityId: string;
    destination: string;
  };
}

export interface ExportCompletedEvent extends BaseDomainEvent {
  type: DomainEventType.EXPORT_COMPLETED;
  payload: {
    clusterId: string;
    format: string;
    fileUrl?: string;
    exportedBy?: string;
  };
}

export interface CommunityCreatedEvent extends BaseDomainEvent {
  type: DomainEventType.COMMUNITY_CREATED;
  payload: {
    communityId: string;
    name: string;
    slug: string;
  };
}

export interface SymbolDefinedEvent extends BaseDomainEvent {
  type: DomainEventType.SYMBOL_DEFINED;
  payload: {
    communityId: string;
    symbol: string;
    category?: string;
  };
}

export type DomainEvent =
  | SymbolEventCreatedEvent
  | SymbolEventProcessedEvent
  | ClusterCreatedEvent
  | ClusterUpdatedEvent
  | ClusterArchivedEvent
  | FeedbackReceivedEvent
  | NotificationTriggeredEvent
  | ExportCompletedEvent
  | CommunityCreatedEvent
  | SymbolDefinedEvent;

// Event handler type
export type EventHandler<T extends DomainEvent = DomainEvent> = (event: T) => Promise<void> | void;

/**
 * Simple event bus for domain events
 */
export class EventBus {
  private handlers: Map<DomainEventType, EventHandler[]> = new Map();
  private globalHandlers: EventHandler<any>[] = [];

  /**
   * Subscribe to a specific event type
   */
  on<T extends DomainEvent>(eventType: DomainEventType, handler: EventHandler<T>): void {
    const handlers = this.handlers.get(eventType) || [];
    handlers.push(handler as EventHandler);
    this.handlers.set(eventType, handlers);
  }

  /**
   * Subscribe to all events
   */
  onAny(handler: EventHandler<any>): void {
    this.globalHandlers.push(handler);
  }

  /**
   * Publish an event
   */
  async publish(event: DomainEvent): Promise<void> {
    // Call type-specific handlers
    const handlers = this.handlers.get(event.type) || [];
    await Promise.all(handlers.map(h => h(event)));

    // Call global handlers
    await Promise.all(this.globalHandlers.map(h => h(event)));
  }

  /**
   * Clear all handlers (useful for testing)
   */
  clear(): void {
    this.handlers.clear();
    this.globalHandlers = [];
  }
}

// Global event bus instance
export const eventBus = new EventBus();

/**
 * Helper to create events with common fields
 */
export function createEvent<T extends DomainEvent>(
  type: DomainEventType,
  payload: T['payload'],
  correlationId?: string
): T {
  return {
    type,
    timestamp: new Date(),
    correlationId,
    payload
  } as T;
}
