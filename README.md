# Synchronicity Moment Highlighter

> メンバー投稿や出来事から「意味深な偶然」的なハイライトを抽出し、共有するシンクロニシティ・ハイライター。

A sophisticated service for detecting **synchronicity moments** - uncanny overlaps in themes, symbols, and timing across community content. This isn't about mystical interpretations; it's pattern-oriented analytics that identifies recurring symbols, similar phrases, and shared themes within time windows.

## 🌟 Concept

Synchronicity moments occur when multiple community members independently share content with overlapping archetypal elements. This service detects these moments by:

- **Symbol Extraction**: Automatically identifying themes, archetypes, numbers, and symbols in text
- **Temporal Clustering**: Grouping events within sliding time windows (default: 24 hours)
- **Similarity Analysis**: Computing semantic and symbolic overlap between events
- **Synchronicity Scoring**: Quantifying the strength of pattern overlap based on:
  - Average similarity between events
  - Symbol diversity and repetition
  - Temporal density (how close events are in time)

### Example Synchronicity Cluster

Imagine within 24 hours:
- User A posts: "Had a dream about standing at a threshold with three doors"
- User B shares: "Saw three crows on my morning walk by a doorway"
- User C logs: "Full moon ritual focused on crossing thresholds"

The service would detect the recurring symbols (`threshold`, `door`, `number:3`, `moon`) and create a synchronicity cluster highlighting this uncanny overlap.

## 🏗️ Architecture

### Tech Stack

- **Backend**: Node.js + Fastify + TypeScript
- **Database**: PostgreSQL with Prisma ORM
- **AI/ML**: Pluggable provider system (OpenAI, Anthropic, or simple pattern matching)
- **Frontend**: Next.js 14 with React Server Components
- **Styling**: Tailwind CSS
- **Testing**: Vitest
- **Containerization**: Docker + Docker Compose

### Domain Model

#### SymbolEvent
Represents a single piece of content (post, ritual, dream log, etc.) with extracted symbols.

```typescript
{
  id: string
  communityId: string
  sourceType: 'POST' | 'RITUAL' | 'DREAM_LOG' | 'OTHER'
  sourceRef: string  // Reference to original content
  timestamp: DateTime
  text: string
  extractedSymbols: string[]  // e.g., ["moon", "door", "threshold"]
  meta: object  // Additional metadata
}
```

#### SynchronicityCluster
A group of related events showing synchronistic patterns.

```typescript
{
  id: string
  communityId: string
  windowStart: DateTime
  windowEnd: DateTime
  themeKeywords: string[]  // Top recurring symbols
  score: number  // 0-1, synchronicity strength
  summary: string | null  // AI-generated summary
}
```

#### SynchronicityLink
Many-to-many relationship linking events to clusters.

```typescript
{
  id: string
  clusterId: string
  symbolEventId: string
  contributionScore: number  // How much this event contributes (0-1)
}
```

## 🚀 Getting Started

### Prerequisites

- Node.js 18+ and npm 9+
- Docker and Docker Compose (for local development)
- PostgreSQL 16+ (or use Docker)

### Installation

1. **Clone the repository**
```bash
git clone <repository-url>
cd synchronicity-moment-highlighter
```

2. **Set up environment variables**
```bash
cp .env.example .env
# Edit .env with your configuration
```

3. **Install dependencies**
```bash
npm install
```

4. **Start PostgreSQL with Docker**
```bash
npm run docker:up
```

5. **Run database migrations**
```bash
cd backend
npm run db:migrate
npm run db:seed  # Optional: Load sample data
```

6. **Start development servers**
```bash
# From root directory
npm run dev

# Or start individually:
npm run dev:backend   # Backend on http://localhost:3001
npm run dev:frontend  # Frontend on http://localhost:3000
```

### Using Docker Compose

To run the entire stack with Docker:

```bash
docker-compose up -d
```

This will start:
- PostgreSQL on port 5432
- Backend API on port 3001
- Frontend UI on port 3000

## 📚 API Documentation

### Ingestion

**POST** `/api/symbol-events/ingest`

Ingest a new event and extract symbols.

```json
{
  "communityId": "community-alpha",
  "sourceType": "POST",
  "sourceRef": "post-123",
  "timestamp": "2025-11-18T10:30:00Z",
  "text": "I had a dream about three doors under the full moon...",
  "meta": {
    "author": "user123"
  }
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "clxxx...",
    "symbols": ["dream", "number:3", "door", "moon"],
    "confidence": 0.85
  }
}
```

### Clustering

**POST** `/api/clustering/trigger`

Manually trigger clustering for a community.

```json
{
  "communityId": "community-alpha"
}
```

### Querying Clusters

**GET** `/api/clusters?limit=20&minScore=0.5`

Get all clusters with optional filtering.

**GET** `/api/communities/:communityId/clusters/recent`

Get recent clusters for a specific community.

**GET** `/api/clusters/:id`

Get detailed information about a specific cluster including all contributing events.

**GET** `/api/clustering/stats`

Get clustering statistics (total events, clusters, average scores, etc.).

## 🧪 Testing

```bash
cd backend
npm test              # Run tests
npm run test:coverage # Run with coverage report
```

## 🎨 Frontend Features

### Home Page (`/`)
- Introduction to synchronicity detection
- Concept explanation
- Feature overview

### Clusters List (`/clusters`)
- Grid view of all detected clusters
- Score filtering with slider
- Quick preview of themes and event count
- Click through to details

### Cluster Detail (`/clusters/[id]`)
- Full cluster information
- AI-generated summary (if available)
- All recurring themes and symbols
- Complete list of contributing events
- Event contribution scores
- Source type indicators (Post, Ritual, Dream Log, etc.)

## 🔧 Configuration

Environment variables (in `.env`):

```bash
# Database
DATABASE_URL="postgresql://syncuser:syncpass@localhost:5432/synchronicity?schema=public"

# Backend
BACKEND_PORT=3001
BACKEND_HOST=0.0.0.0

# AI Provider
AI_PROVIDER=simple  # or 'openai'
AI_PROVIDER_KEY=your-api-key-here  # Required for OpenAI
AI_MODEL=gpt-4o-mini

# Clustering Algorithm
CLUSTERING_TIME_WINDOW_HOURS=24      # Time window for clustering
CLUSTERING_MIN_EVENTS=2              # Minimum events to form a cluster
CLUSTERING_SIMILARITY_THRESHOLD=0.6  # Similarity threshold (0-1)
```

### AI Provider Options

#### Simple Pattern Provider (Default)
No API key required. Uses pattern matching and word overlap for symbol extraction and similarity.

**Pros:**
- Free, no API costs
- Fast, no network latency
- Good baseline for testing

**Cons:**
- Less sophisticated than LLM-based extraction
- May miss subtle symbolic connections

#### OpenAI Provider
Uses GPT models for symbol extraction and embeddings for similarity.

**Pros:**
- High-quality symbol extraction
- Semantic understanding
- Better at identifying archetypes and themes

**Cons:**
- Requires API key and credits
- Slightly slower due to API calls

**To enable:**
```bash
AI_PROVIDER=openai
AI_PROVIDER_KEY=sk-xxx...
AI_MODEL=gpt-4o-mini  # or gpt-4o
```

## 🔌 Integration Ideas

### With Narrative Arc Campaign Designer
- **Trigger Campaigns**: Automatically start narrative campaigns when high-score clusters are detected
- **Theme Integration**: Use cluster themes as campaign elements
- **Community Activation**: Notify members when they're part of a synchronicity cluster

### With Ritual Planners
- **Ritual Timing**: Suggest ritual timing based on emerging synchronistic themes
- **Collective Rituals**: Propose group rituals when multiple members share similar symbols
- **Theme Amplification**: Design rituals that amplify detected synchronistic patterns

### With Community Platforms
- **Notifications**: Alert members about meaningful coincidences
- **Discussion Threads**: Auto-create threads for high-score clusters
- **Member Connections**: Suggest connections between members with synchronistic overlaps

### As a Standalone Service
- **Webhook Integration**: Receive events from any source via webhooks
- **REST API**: Query clusters programmatically
- **Dashboard**: Monitor synchronicity trends over time

## 📊 Clustering Algorithm

The clustering algorithm works in several stages:

1. **Time Windowing**: Collect all events within a sliding time window (default 24 hours)

2. **Pairwise Similarity**: For each pair of events, compute:
   - Text similarity (60% weight)
   - Symbol overlap (40% weight)

3. **Cluster Formation**: Use depth-first search to group events with similarity above threshold

4. **Scoring**: Each cluster receives a score based on:
   - **Average Similarity** (50%): How similar events are to each other
   - **Symbol Diversity** (30%): Variety of recurring symbols
   - **Temporal Density** (20%): How close events are in time

5. **Summary Generation**: Optionally generate AI summaries of cluster themes

### Customization

The algorithm is highly configurable through environment variables. Adjust these to tune sensitivity:

- Increase `CLUSTERING_TIME_WINDOW_HOURS` for longer-range patterns
- Decrease `CLUSTERING_SIMILARITY_THRESHOLD` for looser clustering
- Increase `CLUSTERING_MIN_EVENTS` to require larger clusters

## 🛠️ Development

### Project Structure

```
synchronicity-moment-highlighter/
├── backend/
│   ├── src/
│   │   ├── routes/          # API endpoints
│   │   ├── services/        # Business logic
│   │   │   ├── ai-provider-factory.ts
│   │   │   ├── simple-pattern-provider.ts
│   │   │   ├── openai-provider.ts
│   │   │   └── clustering-engine.ts
│   │   ├── types/           # TypeScript types
│   │   ├── utils/           # Utilities
│   │   └── index.ts         # Main server
│   ├── prisma/
│   │   ├── schema.prisma    # Database schema
│   │   └── seed.ts          # Seed data
│   └── tests/               # Test files
├── frontend/
│   ├── src/
│   │   ├── app/             # Next.js pages
│   │   ├── components/      # React components
│   │   ├── lib/             # API client
│   │   └── types/           # TypeScript types
│   └── public/              # Static assets
├── docker-compose.yml       # Docker orchestration
└── README.md
```

### Adding a New AI Provider

1. Create a new provider class implementing the `AIProvider` interface
2. Add it to `ai-provider-factory.ts`
3. Update environment variables documentation

Example:

```typescript
// backend/src/services/anthropic-provider.ts
import { AIProvider, SymbolExtractionResult } from '../types';

export class AnthropicProvider implements AIProvider {
  async extractSymbols(text: string): Promise<SymbolExtractionResult> {
    // Implementation
  }

  async computeSimilarity(text1: string, text2: string): Promise<number> {
    // Implementation
  }

  async generateClusterSummary?(events): Promise<string> {
    // Implementation
  }
}
```

## 🤝 Contributing

Contributions welcome! Areas for improvement:

- Additional AI provider implementations (Anthropic Claude, local models)
- Advanced clustering algorithms (DBSCAN, hierarchical clustering)
- Vector database integration for faster similarity search
- Real-time clustering with streaming events
- Multi-language symbol extraction
- Visualization improvements (network graphs, timeline views)

## 📝 License

MIT License - see LICENSE file for details

## 🙏 Acknowledgments

Inspired by Carl Jung's concept of synchronicity and modern pattern recognition techniques.

---

**Built with ✨ for communities exploring meaningful patterns and connections**