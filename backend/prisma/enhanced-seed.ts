import { PrismaClient, SourceType, FeedbackType, NotificationChannel, ProcessingStatus } from '@prisma/client';
import { SimplePatternProvider } from '../src/services/simple-pattern-provider';

const prisma = new PrismaClient();
const symbolProvider = new SimplePatternProvider();

async function main() {
  console.log('🌱 Starting enhanced database seeding...\n');

  // 1. Create Communities
  console.log('📍 Creating communities...');
  const community1 = await prisma.community.upsert({
    where: { slug: 'mystic-circle' },
    update: {},
    create: {
      name: 'Mystic Circle',
      slug: 'mystic-circle',
      description: 'A community exploring synchronicities, dreams, and collective consciousness',
      settings: {
        clusteringEnabled: true,
        minScore: 0.6,
        notificationsEnabled: true
      },
      metadata: {
        founded: '2025-01-01',
        memberCount: 127
      }
    }
  });

  const community2 = await prisma.community.upsert({
    where: { slug: 'dream-weavers' },
    update: {},
    create: {
      name: 'Dream Weavers',
      slug: 'dream-weavers',
      description: 'Collective dream analysis and pattern recognition',
      settings: {
        clusteringEnabled: true,
        minScore: 0.7
      }
    }
  });

  console.log(`✓ Created ${community1.name} and ${community2.name}\n`);

  // 2. Define Symbol Glossary
  console.log('📚 Defining symbol glossary...');
  const symbolDefinitions = [
    {
      communityId: community1.id,
      symbol: 'threshold',
      category: 'transition',
      meaning: 'A liminal space representing transformation, passage from one state to another. Often appears during major life transitions.',
      culturalContext: 'Found across cultures as doorways, gates, and bridges symbolizing change and new beginnings.',
      relatedSymbols: ['door', 'gate', 'bridge']
    },
    {
      communityId: community1.id,
      symbol: 'door',
      category: 'transition',
      meaning: 'Portal between worlds, opportunities, or states of consciousness. Symbolizes choice and new possibilities.',
      relatedSymbols: ['threshold', 'window', 'portal']
    },
    {
      communityId: community1.id,
      symbol: 'moon',
      category: 'celestial',
      meaning: 'Feminine energy, intuition, cycles, and the unconscious mind. Governs emotions and hidden knowledge.',
      relatedSymbols: ['sun', 'star', 'night']
    },
    {
      communityId: community1.id,
      symbol: 'bird',
      category: 'messenger',
      meaning: 'Messenger between realms, freedom, and higher perspective. Often carries important spiritual messages.',
      relatedSymbols: ['crow', 'raven', 'owl', 'guide']
    },
    {
      communityId: community1.id,
      symbol: 'number:3',
      category: 'numerology',
      meaning: 'Trinity, completion, and divine manifestation. Represents mind-body-spirit unity.',
      relatedSymbols: ['triangle', 'trinity']
    },
    {
      communityId: community1.id,
      symbol: 'water',
      category: 'element',
      meaning: 'Emotions, fluidity, cleansing, and the unconscious. Represents flow and adaptability.',
      relatedSymbols: ['river', 'ocean', 'rain']
    },
    {
      communityId: community1.id,
      symbol: 'fire',
      category: 'element',
      meaning: 'Transformation, passion, purification, and illumination. Burns away the old to create the new.',
      relatedSymbols: ['flame', 'light', 'candle']
    }
  ];

  for (const def of symbolDefinitions) {
    await prisma.symbolDefinition.upsert({
      where: {
        communityId_symbol: {
          communityId: def.communityId,
          symbol: def.symbol
        }
      },
      update: {},
      create: def
    });
  }

  console.log(`✓ Defined ${symbolDefinitions.length} symbols\n`);

  // 3. Create Symbol Events (3 distinct thematic clusters)
  console.log('📝 Creating symbol events...');

  // Cluster 1: Threshold & Transformation theme
  const thresholdEvents = [
    {
      communityId: community1.id,
      sourceType: SourceType.DREAM_LOG,
      sourceRef: 'dream-001',
      timestamp: new Date('2025-11-18T08:30:00Z'),
      text: 'I dreamed I was standing at a threshold looking through an open door into a room filled with moonlight. A black bird sat on the doorframe, watching me intently.',
      meta: { author: 'alice', mood: 'contemplative' }
    },
    {
      communityId: community1.id,
      sourceType: SourceType.POST,
      sourceRef: 'post-001',
      timestamp: new Date('2025-11-18T14:20:00Z'),
      text: 'Synchronicity today: saw three crows on a gate during my walk. Got home and randomly opened a book to a chapter about thresholds and liminal spaces.',
      meta: { author: 'bob' }
    },
    {
      communityId: community1.id,
      sourceType: SourceType.RITUAL,
      sourceRef: 'ritual-001',
      timestamp: new Date('2025-11-18T20:00:00Z'),
      text: 'Full moon ritual: We stood at the threshold between old and new, symbolically crossing through a doorway marked with three candles. Intention was transformation.',
      meta: { author: 'carol', participants: 7 }
    },
    {
      communityId: community1.id,
      sourceType: SourceType.JOURNAL,
      sourceRef: 'journal-001',
      timestamp: new Date('2025-11-18T22:15:00Z'),
      text: 'Reflecting on doors and thresholds appearing everywhere this week. Three different instances. Feels like the universe is showing me a doorway to cross.',
      meta: { author: 'david' }
    }
  ];

  // Cluster 2: Water & Flow theme
  const waterEvents = [
    {
      communityId: community1.id,
      sourceType: SourceType.MEDITATION,
      sourceRef: 'med-001',
      timestamp: new Date('2025-11-19T06:00:00Z'),
      text: 'Morning meditation by the river. Watched water flow endlessly, reminding me that transformation is constant, like the river that never stops moving.',
      meta: { author: 'eve' }
    },
    {
      communityId: community1.id,
      sourceType: SourceType.VISION,
      sourceRef: 'vision-001',
      timestamp: new Date('2025-11-19T11:30:00Z'),
      text: 'Vision during breathwork: I was crossing a river, symbolic of a major life transition. The water was both gentle and powerful, carrying me forward.',
      meta: { author: 'frank' }
    },
    {
      communityId: community1.id,
      sourceType: SourceType.RITUAL,
      sourceRef: 'ritual-002',
      timestamp: new Date('2025-11-19T19:00:00Z'),
      text: 'Water ceremony for transformation. Each person poured water from one vessel to another, symbolizing the flow of change in our lives.',
      meta: { author: 'grace', participants: 5 }
    }
  ];

  // Cluster 3: Fire & Purification theme
  const fireEvents = [
    {
      communityId: community1.id,
      sourceType: SourceType.RITUAL,
      sourceRef: 'ritual-003',
      timestamp: new Date('2025-11-20T18:30:00Z'),
      text: 'Fire ceremony: We burned what no longer serves us. The flames transformed our written intentions into smoke and ash, creating space for new growth.',
      meta: { author: 'henry', participants: 12 }
    },
    {
      communityId: community1.id,
      sourceType: SourceType.DREAM_LOG,
      sourceRef: 'dream-002',
      timestamp: new Date('2025-11-20T23:45:00Z'),
      text: 'Dreamed of a great fire consuming an old structure. Rather than frightening, it felt purifying. From the ashes, a phoenix emerged with golden flames.',
      meta: { author: 'iris' }
    }
  ];

  const allEvents = [...thresholdEvents, ...waterEvents, ...fireEvents];

  for (const event of allEvents) {
    const { symbols } = await symbolProvider.extractSymbols(event.text);

    await prisma.symbolEvent.create({
      data: {
        ...event,
        extractedSymbols: symbols,
        processingStatus: ProcessingStatus.COMPLETED
      }
    });

    // Increment usage count for defined symbols
    for (const symbol of symbols) {
      await prisma.symbolDefinition.updateMany({
        where: {
          communityId: event.communityId,
          symbol: symbol.toLowerCase()
        },
        data: {
          usageCount: { increment: 1 }
        }
      });
    }
  }

  console.log(`✓ Created ${allEvents.length} symbol events\n`);

  // 4. Create mock clusters (normally created by clustering engine)
  console.log('🔗 Creating synchronicity clusters...');

  const thresholdCluster = await prisma.synchronicityCluster.create({
    data: {
      communityId: community1.id,
      windowStart: new Date('2025-11-18T00:00:00Z'),
      windowEnd: new Date('2025-11-19T00:00:00Z'),
      themeKeywords: ['threshold', 'door', 'number:3', 'moon', 'bird', 'transformation'],
      score: 0.85,
      summary: 'Multiple community members independently experienced symbols of thresholds and doorways within 24 hours. The recurring number 3 and presence of birds suggest a collective transition or invitation to cross into new territory.'
    }
  });

  const waterCluster = await prisma.synchronicityCluster.create({
    data: {
      communityId: community1.id,
      windowStart: new Date('2025-11-19T00:00:00Z'),
      windowEnd: new Date('2025-11-20T00:00:00Z'),
      themeKeywords: ['water', 'river', 'flow', 'transformation', 'transition'],
      score: 0.78,
      summary: 'A pattern emerged around water symbolism representing flow and transformation. Three separate experiences of water ceremonies and river imagery suggest collective processing of change.'
    }
  });

  console.log(`✓ Created ${2} clusters\n`);

  // 5. Add Feedback to clusters
  console.log('💬 Adding cluster feedback...');

  await prisma.clusterFeedback.createMany({
    data: [
      {
        clusterId: thresholdCluster.id,
        feedbackType: FeedbackType.VERY_INSIGHTFUL,
        rating: 5,
        comment: 'This perfectly captured what I was experiencing! The synchronicity is undeniable.',
        userId: 'alice'
      },
      {
        clusterId: thresholdCluster.id,
        feedbackType: FeedbackType.ACCURATE,
        rating: 4,
        comment: 'Yes, I noticed these patterns too. Very meaningful.',
        userId: 'bob'
      },
      {
        clusterId: waterCluster.id,
        feedbackType: FeedbackType.SOMEWHAT_ACCURATE,
        rating: 3,
        comment: 'Interesting connections, though I experienced it differently.',
        userId: 'eve'
      }
    ]
  });

  console.log('✓ Added feedback\n');

  // 6. Create Notification Rules
  console.log('🔔 Creating notification rules...');

  await prisma.notificationRule.createMany({
    data: [
      {
        communityId: community1.id,
        name: 'High-Score Cluster Alert',
        enabled: true,
        minScore: 0.8,
        requiredSymbols: [],
        channel: NotificationChannel.WEBHOOK,
        destination: 'https://hooks.example.com/sync',
        metadata: { priority: 'high' }
      },
      {
        communityId: community1.id,
        name: 'Threshold Theme Alert',
        enabled: true,
        minScore: 0.6,
        requiredSymbols: ['threshold', 'door'],
        channel: NotificationChannel.EMAIL,
        destination: 'admin@mystic-circle.example.com',
        metadata: { theme: 'transition' }
      }
    ]
  });

  console.log('✓ Created notification rules\n');

  // 7. Create Analytics Snapshots
  console.log('📊 Creating analytics snapshots...');

  await prisma.analyticsSnapshot.create({
    data: {
      communityId: community1.id,
      snapshotDate: new Date('2025-11-18T00:00:00Z'),
      totalEvents: 4,
      totalClusters: 1,
      avgClusterScore: 0.85,
      topSymbols: ['threshold', 'door', 'moon', 'bird', 'number:3'],
      metrics: {
        activeUsers: 4,
        avgEventsPerUser: 1,
        mostActiveSourceType: 'DREAM_LOG'
      }
    }
  });

  console.log('✓ Created analytics\n');

  console.log('✅ Enhanced seeding complete!\n');
  console.log('Summary:');
  console.log('- 2 communities');
  console.log('- 7 symbol definitions');
  console.log('- 9 symbol events');
  console.log('- 2 synchronicity clusters');
  console.log('- 3 feedback entries');
  console.log('- 2 notification rules');
  console.log('- 1 analytics snapshot');
  console.log('\nNext steps:');
  console.log('1. Run clustering: npm run cli cluster run -c ' + community1.id);
  console.log('2. View in UI: http://localhost:3000/clusters');
  console.log('3. Test API: curl http://localhost:3001/api/communities');
}

main()
  .catch((e) => {
    console.error('Seeding error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
