# Architecture Documentation

## System Overview

The Synchronicity Moment Highlighter is a microservice-oriented application designed to detect, analyze, and surface meaningful pattern overlaps across community-generated content. It serves as an analytical and intelligence layer within a larger ecosystem of community tools.

## High-Level Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    Client Applications                       │
│         (Next.js UI, Mobile Apps, Third-party Tools)        │
└──────────────────────┬──────────────────────────────────────┘
                       │
                       │ HTTPS / REST API
                       │
┌──────────────────────▼──────────────────────────────────────┐
│                     API Gateway Layer                        │
│              (Fastify + Middleware Stack)                    │
│  - Request Tracing (Correlation IDs)                        │
│  - Error Handling (Centralized)                             │
│  - CORS & Security                                           │
│  - Metrics Collection                                        │
└──────────────────────┬──────────────────────────────────────┘
                       │
        ┌──────────────┴──────────────┐
        │                             │
┌───────▼────────┐          ┌─────────▼────────┐
│ Service Layer  │          │  Domain Events   │
│                │          │   (Event Bus)    │
│ - Communities  │◄─────────┤                  │
│ - Symbols      │          │  - Publishing    │
│ - Clustering   │          │  - Subscriptions │
│ - Feedback     │          └──────────────────┘
│ - Notifications│
│ - Analytics    │
│ - Exports      │
└───────┬────────┘
        │
        │ Prisma ORM
        │
┌───────▼────────────────────────────────────────┐
│          Database Layer (PostgreSQL)            │
│                                                 │
│  - Communities         - Clusters               │
│  - SymbolEvents        - Feedback               │
│  - SymbolDefinitions   - NotificationRules      │
│  - ClusterLinks        - Analytics              │
└─────────────────────────────────────────────────┘


┌─────────────────────────────────────────────────┐
│          Adapter Pattern (Extensibility)         │
│                                                 │
│  ┌──────────────┐  ┌──────────────┐            │
│  │Notification  │  │   Export     │            │
│  │  Adapters    │  │  Adapters    │            │
│  ├──────────────┤  ├──────────────┤            │
│  │- Email       │  │- JSON        │            │
│  │- Webhook     │  │- CSV         │            │
│  │- Slack       │  │- Markdown    │            │
│  │- Discord     │  │- PDF         │            │
│  └──────────────┘  └──────────────┘            │
│                                                 │
│  ┌──────────────┐  ┌──────────────┐            │
│  │  Metrics     │  │AI Providers  │            │
│  │  Adapters    │  │              │            │
│  ├──────────────┤  ├──────────────┤            │
│  │- In-Memory   │  │- OpenAI      │            │
│  │- Prometheus  │  │- Simple      │            │
│  │- Logging     │  │- Anthropic*  │            │
│  └──────────────┘  └──────────────┘            │
└─────────────────────────────────────────────────┘
```

## Component Architecture

### 1. API Layer (`src/routes/`)

**Responsibility**: HTTP request handling, validation, and response formatting.

**Key Routes**:
- `/api/communities` - Community management
- `/api/symbol-events/ingest` - Event ingestion with symbol extraction
- `/api/symbols` - Symbol glossary management
- `/api/clusters` - Query synchronicity clusters
- `/api/feedback` - Submit and retrieve cluster feedback
- `/api/notifications/rules` - Notification rule configuration
- `/api/exports` - Export clusters in various formats

**Pattern**: Each route module is thin, delegating business logic to services.

### 2. Service Layer (`src/services/`)

**Responsibility**: Business logic, domain rules, and orchestration.

**Services**:

- **CommunityService**: CRUD operations for communities, statistics
- **SymbolGlossaryService**: Symbol definition management, semantic search
- **FeedbackService**: Feedback submission, aggregation, statistics
- **NotificationService**: Rule management, event-driven notification dispatch
- **ExportService**: Multi-format cluster export generation
- **ClusteringEngine**: Core synchronicity detection algorithm

**Characteristics**:
- Each service is injected with PrismaClient for data access
- Services publish domain events for cross-cutting concerns
- Services use adapters for extensibility (notifications, exports, etc.)

### 3. Domain Events (`src/events/`)

**Responsibility**: Decouple components through event-driven architecture.

**Event Bus Pattern**:
```typescript
eventBus.on(DomainEventType.CLUSTER_CREATED, handler);
eventBus.publish(createEvent(DomainEventType.CLUSTER_CREATED, payload));
```

**Events**:
- `SYMBOL_EVENT_CREATED` - New content ingested
- `SYMBOL_EVENT_PROCESSED` - Symbols extracted
- `CLUSTER_CREATED` - New synchronicity detected
- `FEEDBACK_RECEIVED` - User provided feedback
- `NOTIFICATION_TRIGGERED` - Notification sent

**Benefits**:
- Loose coupling between services
- Easy to add new event handlers without modifying existing code
- Natural audit trail of domain operations

### 4. Adapter Pattern (`src/adapters/`)

**Responsibility**: Provide pluggable implementations for cross-cutting concerns.

**Notification Adapters**: Support multiple notification channels (email, webhook, Slack, Discord, in-app) through a common interface.

**Export Adapters**: Generate exports in different formats (JSON, CSV, Markdown, PDF) through a common interface.

**Metrics Adapters**: Support different metrics backends (in-memory for dev, Prometheus for production).

**AI Providers**: Pluggable symbol extraction (simple pattern matching, OpenAI, future: Anthropic, local models).

### 5. Middleware (`src/middleware/`)

**Request Tracing**: Adds correlation IDs to all requests for distributed tracing.

**Error Handler**: Centralized error handling with structured error responses:
```typescript
{
  success: false,
  error: {
    code: "ERROR_CODE",
    message: "Human-readable message",
    details: {...},
    requestId: "correlation-id"
  }
}
```

**Benefits**:
- Consistent error shape across all endpoints
- Automatic logging and metrics
- Request/response correlation

### 6. Data Layer

**Prisma ORM**: Type-safe database access with automatic migrations.

**Domain Models**:

Core entities:
- `Community` - Multi-tenant organization unit
- `SymbolEvent` - Individual content with extracted symbols
- `SynchronicityCluster` - Detected pattern clusters
- `SynchronicityLink` - Many-to-many relationship with contribution scores

Extended entities:
- `SymbolDefinition` - Curated symbol glossary
- `ClusterFeedback` - User feedback and ratings
- `NotificationRule` - Configurable alert rules
- `AnalyticsSnapshot` - Time-series metrics
- `ClusterExport` - Export tracking

## Data Flow

### Ingestion Flow

```
1. POST /api/symbol-events/ingest
   ├─> Validate input (Zod schema)
   ├─> Extract symbols (AI Provider)
   ├─> Save SymbolEvent (Prisma)
   ├─> Publish SYMBOL_EVENT_CREATED
   └─> Return { id, symbols, confidence }

2. Event Handler: SYMBOL_EVENT_CREATED
   └─> Increment symbol usage counts
```

### Clustering Flow

```
1. POST /api/clustering/trigger
   ├─> ClusteringEngine.runClustering()
   │   ├─> Fetch events in time window
   │   ├─> Compute pairwise similarities
   │   ├─> Form clusters (DFS algorithm)
   │   ├─> Calculate synchronicity scores
   │   ├─> Generate AI summaries
   │   └─> Save clusters + links
   └─> Publish CLUSTER_CREATED events

2. Event Handler: CLUSTER_CREATED
   ├─> Check notification rules
   ├─> Send notifications if thresholds met
   └─> Update analytics snapshots
```

### Feedback Flow

```
1. POST /api/feedback
   ├─> Validate input
   ├─> Save ClusterFeedback
   ├─> Publish FEEDBACK_RECEIVED
   └─> Return feedback record

2. GET /api/feedback/cluster/:id/stats
   ├─> Aggregate feedback by type
   ├─> Calculate average rating
   └─> Return statistics
```

## Extensibility Points

### Adding a New Notification Channel

1. Implement `INotificationAdapter` interface
2. Register in `NotificationAdapterFactory`
3. Add enum value to `NotificationChannel`
4. No changes to service layer required!

### Adding a New Export Format

1. Implement `IExportAdapter` interface
2. Register in `ExportAdapterFactory`
3. Add enum value to `ExportFormat`
4. Format automatically available via API

### Adding a New AI Provider

1. Implement `AIProvider` interface
2. Register in `AIProviderFactory`
3. Set `AI_PROVIDER` environment variable
4. Seamlessly swappable at runtime

## Clustering Algorithm

The core synchronicity detection algorithm:

```
Input: Community ID, Time Window
Output: Synchronicity Clusters

1. Fetch all SymbolEvents in time window
2. For each pair of events:
   a. Compute text similarity (60% weight)
   b. Compute symbol overlap (40% weight)
   c. Combined similarity = weighted average
3. Build similarity graph (edges where similarity > threshold)
4. Find connected components (DFS)
5. For each component (cluster):
   a. Extract theme keywords (top N recurring symbols)
   b. Calculate synchronicity score:
      - Average similarity (50%)
      - Symbol diversity (30%)
      - Temporal density (20%)
   c. Generate AI summary (optional)
   d. Save cluster + links
6. Publish CLUSTER_CREATED events
```

**Configurability**:
- `CLUSTERING_TIME_WINDOW_HOURS` - Time window size
- `CLUSTERING_SIMILARITY_THRESHOLD` - Minimum similarity to form cluster
- `CLUSTERING_MIN_EVENTS` - Minimum events per cluster

## Security Considerations

**Input Validation**: All inputs validated with Zod schemas.

**SQL Injection**: Prevented by Prisma's parameterized queries.

**CORS**: Configured to allow credentialed requests from trusted origins.

**Error Disclosure**: Production mode hides internal error details.

**Future Enhancements**:
- Authentication & Authorization (JWT, API keys)
- Rate limiting
- Input sanitization for XSS
- Audit logging

## Performance Characteristics

**Clustering Performance**: O(n²) for pairwise similarity computation. For large event sets, consider:
- Batch processing
- Vector database for similarity search (Pinecone, Qdrant)
- Sampling strategies

**Database Indexes**: Strategic indexes on:
- `SymbolEvent(communityId, timestamp)`
- `SynchronicityCluster(score DESC)`
- `Community(slug)`

**Caching Opportunities**:
- Symbol definitions (rarely change)
- Cluster lists (TTL-based)
- Community settings

## Scalability Path

**Horizontal Scaling**:
- Stateless API servers (scale behind load balancer)
- Event bus can be replaced with Redis pub/sub or message queue
- Background clustering jobs can run in separate workers

**Vertical Scaling**:
- Database read replicas
- Connection pooling (Prisma)
- Materialized views for analytics

## Monitoring & Observability

**Metrics** (via `/metrics` endpoint):
- Request counts by route
- Error rates by type
- Clustering job duration
- Notification success/failure rates
- Feedback submission rate

**Logging**:
- Structured JSON logs
- Correlation IDs for request tracing
- Log levels: debug, info, warn, error

**Health Checks**:
- `/health` endpoint with database connectivity check
- Dependency status reporting

## Integration Patterns

**Webhook Integration**:
- Notification rules support webhooks
- Can notify external systems on cluster creation

**Event-Driven Integration**:
- Domain events can be published to message bus
- Other services subscribe to events

**API-First Design**:
- RESTful API for all operations
- Can be called from any client (web, mobile, CLI, other services)

**Embedment Pattern**:
- Symbol extraction can be embedded in other services
- Export adapters reusable in other contexts

## Future Architecture Enhancements

- **GraphQL Layer**: For flexible client queries
- **Real-time Subscriptions**: WebSocket support for live cluster updates
- **Event Sourcing**: Full audit trail with event store
- **CQRS**: Separate read/write models for performance
- **Message Queue**: Replace in-memory event bus with Redis/RabbitMQ
- **Vector Database**: Semantic search for symbols and events
- **Multi-tenancy**: Explicit tenant isolation at database level
