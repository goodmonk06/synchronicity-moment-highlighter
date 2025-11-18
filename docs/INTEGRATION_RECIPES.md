# Integration Recipes

This document provides practical patterns for integrating the Synchronicity Moment Highlighter with other systems and services.

## Recipe 1: Community Platform Integration

Integrate synchronicity detection into an existing community platform (Discord, Discourse, custom forum, etc.).

### Architecture

```
┌──────────────────┐
│  Community       │
│  Platform        │
│  (Discord/Forum) │
└────────┬─────────┘
         │
         │ Webhooks
         ▼
┌──────────────────┐
│  Integration     │
│  Service         │
│  (Your Code)     │
└────────┬─────────┘
         │
         │ REST API
         ▼
┌──────────────────┐
│  Synchronicity   │
│  Highlighter     │
└──────────────────┘
```

### Implementation

**1. Ingest Community Content**

```typescript
// When a user posts in your community
async function onNewPost(post) {
  const response = await fetch('http://sync-api:3001/api/symbol-events/ingest', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      communityId: 'your-community-id',
      sourceType: 'POST',
      sourceRef: post.id,
      timestamp: post.createdAt,
      text: post.content,
      meta: {
        author: post.authorId,
        channel: post.channelId,
        url: post.url
      }
    })
  });

  const { data } = await response.json();
  console.log('Extracted symbols:', data.symbols);

  // Optionally, show symbols to the user
  await addReactionToPost(post.id, data.symbols);
}
```

**2. Run Nightly Clustering**

```typescript
// Cron job or scheduled task
import { scheduleJob } from 'node-schedule';

scheduleJob('0 2 * * *', async () => { // 2 AM daily
  await fetch('http://sync-api:3001/api/clustering/trigger', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ communityId: 'your-community-id' })
  });

  console.log('Clustering job triggered');
});
```

**3. Surface Clusters to Users**

```typescript
// Fetch and display recent clusters
async function showSynchronicities() {
  const response = await fetch(
    'http://sync-api:3001/api/communities/your-community-id/clusters/recent?minScore=0.7'
  );

  const { data } = await response.json();

  for (const cluster of data) {
    await postToChannel({
      title: '✨ Synchronicity Detected!',
      description: cluster.summary,
      fields: [
        { name: 'Score', value: `${(cluster.score * 100).toFixed(0)}%` },
        { name: 'Themes', value: cluster.themeKeywords.join(', ') },
        { name: 'Events', value: cluster.eventCount }
      ],
      url: `https://your-app.com/clusters/${cluster.id}`
    });
  }
}
```

## Recipe 2: Narrative Campaign Integration

Trigger narrative campaigns when high-score synchronicities are detected.

### Use Case

When multiple community members independently share similar symbolic experiences, automatically launch a guided narrative exploration.

### Implementation

**1. Subscribe to Cluster Creation Events**

```typescript
// Webhook endpoint in your narrative campaign service
app.post('/webhooks/synchronicity', async (req, res) => {
  const { clusterId, communityId, score, themeKeywords, eventCount } = req.body;

  if (score >= 0.8) { // High synchronicity threshold
    await launchNarrativeCampaign({
      type: 'SYNCHRONICITY_EXPLORATION',
      communityId,
      title: `Exploring the ${themeKeywords[0]} Archetype`,
      description: `${eventCount} members have independently encountered ${themeKeywords.slice(0, 3).join(', ')} themes.`,
      duration: '7 days',
      activities: generateActivities(themeKeywords),
      sourceClusterId: clusterId
    });
  }

  res.json({ received: true });
});
```

**2. Configure Notification Rule**

```bash
curl -X POST http://sync-api:3001/api/notifications/rules \
  -H "Content-Type: application/json" \
  -d '{
    "communityId": "your-community-id",
    "name": "Narrative Campaign Trigger",
    "enabled": true,
    "minScore": 0.8,
    "channel": "WEBHOOK",
    "destination": "https://your-narrative-service.com/webhooks/synchronicity"
  }'
```

## Recipe 3: Ritual Planning Integration

Suggest ritual timing based on emerging synchronistic themes.

### Use Case

When water/purification symbols spike in a community, suggest a water ceremony. When threshold/transformation symbols emerge, suggest a rite of passage ritual.

### Implementation

**1. Analyze Symbol Trends**

```typescript
import { PrismaClient } from '@prisma/client';

async function analyzeTrends(communityId: string) {
  const prisma = new PrismaClient();

  // Get recent clusters
  const clusters = await prisma.synchronicityCluster.findMany({
    where: {
      communityId,
      createdAt: {
        gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) // Last 7 days
      }
    },
    orderBy: { score: 'desc' },
    take: 10
  });

  // Aggregate theme keywords
  const themeFrequency = new Map<string, number>();

  clusters.forEach(cluster => {
    (cluster.themeKeywords as string[]).forEach(theme => {
      themeFrequency.set(theme, (themeFrequency.get(theme) || 0) + 1);
    });
  });

  // Get symbol definitions for context
  const topThemes = Array.from(themeFrequency.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([theme]) => theme);

  const symbolDefs = await prisma.symbolDefinition.findMany({
    where: {
      communityId,
      symbol: { in: topThemes }
    }
  });

  return { topThemes, symbolDefs, clusters };
}
```

**2. Generate Ritual Suggestions**

```typescript
async function suggestRituals(communityId: string) {
  const { topThemes, symbolDefs } = await analyzeTrends(communityId);

  const ritualMapping = {
    water: 'Water Purification Ceremony',
    fire: 'Fire Release Ritual',
    threshold: 'Rite of Passage',
    moon: 'Full Moon Ceremony',
    transformation: 'Transformation Circle'
  };

  const suggestions = topThemes
    .filter(theme => ritualMapping[theme])
    .map(theme => ({
      name: ritualMapping[theme],
      theme,
      definition: symbolDefs.find(d => d.symbol === theme),
      timing: 'Within next 3-7 days',
      reasoning: `High synchronicity around '${theme}' suggests collective readiness`
    }));

  return suggestions;
}
```

## Recipe 4: Slack Integration

Post synchronicity alerts to Slack channels.

### Setup

**1. Create Slack Incoming Webhook**
- Go to your Slack workspace → Apps → Incoming Webhooks
- Create webhook for desired channel
- Copy webhook URL

**2. Configure Notification Rule**

```bash
curl -X POST http://sync-api:3001/api/notifications/rules \
  -H "Content-Type: application/json" \
  -d '{
    "communityId": "your-community-id",
    "name": "Slack High-Score Alert",
    "enabled": true,
    "minScore": 0.75,
    "channel": "SLACK",
    "destination": "https://hooks.slack.com/services/YOUR/WEBHOOK/URL",
    "metadata": {
      "channel": "#synchronicities",
      "username": "Sync Bot"
    }
  }'
```

**3. Custom Slack Message Formatting**

Extend the Slack adapter for rich formatting:

```typescript
class CustomSlackAdapter extends SlackNotificationAdapter {
  async send(destination: string, payload: NotificationPayload): Promise<boolean> {
    const slackPayload = {
      channel: '#synchronicities',
      username: 'Synchronicity Bot',
      icon_emoji: ':sparkles:',
      blocks: [
        {
          type: 'header',
          text: {
            type: 'plain_text',
            text: '✨ New Synchronicity Detected!'
          }
        },
        {
          type: 'section',
          text: {
            type: 'mrkdwn',
            text: payload.message
          }
        },
        {
          type: 'section',
          fields: [
            {
              type: 'mrkdwn',
              text: `*Score:*\n${(payload.metadata.score * 100).toFixed(0)}%`
            },
            {
              type: 'mrkdwn',
              text: `*Events:*\n${payload.metadata.eventCount}`
            }
          ]
        },
        {
          type: 'section',
          text: {
            type: 'mrkdwn',
            text: `*Themes:*\n${payload.metadata.themeKeywords.join(' • ')}`
          }
        },
        {
          type: 'actions',
          elements: [
            {
              type: 'button',
              text: {
                type: 'plain_text',
                text: 'View Details'
              },
              url: `https://your-app.com/clusters/${payload.clusterId}`
            }
          ]
        }
      ]
    };

    const response = await fetch(destination, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(slackPayload)
    });

    return response.ok;
  }
}
```

## Recipe 5: Analytics Dashboard Integration

Export cluster data for business intelligence tools.

### Use Case

Analyze synchronicity trends over time using tools like Grafana, Tableau, or custom dashboards.

### Implementation

**1. Periodic Export to Data Warehouse**

```typescript
import { ExportService } from './services/export.service';
import { PrismaClient } from '@prisma/client';

async function exportToDataWarehouse() {
  const prisma = new PrismaClient();
  const exportService = new ExportService(prisma);

  // Get all recent clusters
  const clusters = await prisma.synchronicityCluster.findMany({
    where: {
      createdAt: {
        gte: new Date(Date.now() - 24 * 60 * 60 * 1000) // Last 24 hours
      }
    }
  });

  for (const cluster of clusters) {
    const { content } = await exportService.export({
      clusterId: cluster.id,
      format: 'JSON'
    });

    // Send to data warehouse
    await sendToWarehouse('synchronicity_clusters', JSON.parse(content));
  }
}

// Schedule daily
scheduleJob('0 3 * * *', exportToDataWarehouse);
```

**2. Query Analytics Snapshots**

```typescript
async function getMonthlyReport(communityId: string) {
  const snapshots = await prisma.analyticsSnapshot.findMany({
    where: {
      communityId,
      snapshotDate: {
        gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
      }
    },
    orderBy: { snapshotDate: 'asc' }
  });

  return {
    totalEvents: snapshots.reduce((sum, s) => sum + s.totalEvents, 0),
    totalClusters: snapshots.reduce((sum, s) => sum + s.totalClusters, 0),
    avgScore: snapshots.reduce((sum, s) => sum + s.avgClusterScore, 0) / snapshots.length,
    trend: calculateTrend(snapshots),
    topSymbols: aggregateTopSymbols(snapshots)
  };
}
```

## Recipe 6: Mobile App Integration

Integrate synchronicity detection into a mobile app.

### Implementation

**1. SDK Wrapper**

```typescript
// synchronicity-client.ts
export class SynchronicityClient {
  constructor(private baseUrl: string, private communityId: string) {}

  async ingestEvent(event: {
    sourceType: string;
    text: string;
    timestamp?: Date;
  }) {
    const response = await fetch(`${this.baseUrl}/api/symbol-events/ingest`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        communityId: this.communityId,
        sourceType: event.sourceType,
        sourceRef: `mobile-${Date.now()}`,
        timestamp: event.timestamp || new Date(),
        text: event.text,
        meta: { platform: 'mobile' }
      })
    });

    return response.json();
  }

  async getRecentClusters(minScore = 0.6) {
    const response = await fetch(
      `${this.baseUrl}/api/communities/${this.communityId}/clusters/recent?minScore=${minScore}`
    );
    return response.json();
  }

  async submitFeedback(clusterId: string, rating: number, comment?: string) {
    const response = await fetch(`${this.baseUrl}/api/feedback`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        clusterId,
        feedbackType: rating >= 4 ? 'ACCURATE' : 'SOMEWHAT_ACCURATE',
        rating,
        comment
      })
    });

    return response.json();
  }
}
```

**2. Usage in Mobile App**

```typescript
const syncClient = new SynchronicityClient('https://api.your-app.com', 'community-id');

// When user journals
await syncClient.ingestEvent({
  sourceType: 'JOURNAL',
  text: userJournalEntry
});

// Show synchronicities feed
const clusters = await syncClient.getRecentClusters(0.7);
```

## Recipe 7: Multi-Community Federation

Detect cross-community synchronicities.

### Use Case

When multiple independent communities experience the same symbolic themes simultaneously, surface meta-synchronicities.

### Implementation

```typescript
async function detectCrossCommunityPatterns() {
  const prisma = new PrismaClient();

  // Get recent clusters from all communities
  const allClusters = await prisma.synchronicityCluster.findMany({
    where: {
      createdAt: {
        gte: new Date(Date.now() - 24 * 60 * 60 * 1000)
      },
      score: { gte: 0.7 }
    },
    include: {
      community: true
    }
  });

  // Group by theme keywords
  const themeMap = new Map<string, typeof allClusters>();

  allClusters.forEach(cluster => {
    (cluster.themeKeywords as string[]).forEach(theme => {
      const clusters = themeMap.get(theme) || [];
      clusters.push(cluster);
      themeMap.set(theme, clusters);
    });
  });

  // Find themes appearing in multiple communities
  const crossCommunityPatterns = Array.from(themeMap.entries())
    .filter(([_, clusters]) => {
      const uniqueCommunities = new Set(clusters.map(c => c.communityId));
      return uniqueCommunities.size >= 2; // At least 2 communities
    })
    .map(([theme, clusters]) => ({
      theme,
      communities: Array.from(new Set(clusters.map(c => c.community.name))),
      clusterCount: clusters.length,
      avgScore: clusters.reduce((sum, c) => sum + c.score, 0) / clusters.length
    }));

  return crossCommunityPatterns;
}
```

## Best Practices

### 1. Error Handling

Always handle API errors gracefully:

```typescript
try {
  const response = await fetch(syncApi);
  if (!response.ok) {
    const error = await response.json();
    console.error('Sync API error:', error);
    // Fallback behavior
  }
} catch (error) {
  console.error('Network error:', error);
  // Queue for retry
}
```

### 2. Rate Limiting

Respect API limits:

```typescript
import pLimit from 'p-limit';

const limit = pLimit(10); // Max 10 concurrent requests

const promises = events.map(event =>
  limit(() => ingestEvent(event))
);

await Promise.all(promises);
```

### 3. Correlation IDs

Use correlation IDs for tracing:

```typescript
const correlationId = generateUUID();

await fetch(syncApi, {
  headers: {
    'X-Correlation-ID': correlationId
  }
});
```

### 4. Webhook Security

Verify webhook signatures:

```typescript
import crypto from 'crypto';

function verifyWebhook(payload, signature, secret) {
  const hash = crypto
    .createHmac('sha256', secret)
    .update(JSON.stringify(payload))
    .digest('hex');

  return crypto.timingSafeEqual(
    Buffer.from(signature),
    Buffer.from(hash)
  );
}
```

## Support

For integration questions:
- GitHub Issues: [repository-url]/issues
- Documentation: [repository-url]/docs
- Examples: [repository-url]/examples
