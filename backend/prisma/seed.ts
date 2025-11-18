import { PrismaClient, SourceType } from '@prisma/client';
import { SimplePatternProvider } from '../src/services/simple-pattern-provider';

const prisma = new PrismaClient();
const symbolProvider = new SimplePatternProvider();

async function main() {
  console.log('Seeding database...');

  const communityId = 'community-alpha';

  // Sample events showing synchronicity around "threshold" and "door" themes
  const sampleEvents = [
    {
      communityId,
      sourceType: SourceType.POST,
      sourceRef: 'post-001',
      timestamp: new Date('2025-11-18T10:30:00Z'),
      text: 'I had the strangest dream last night. I was standing at a threshold, looking through an open door into a room filled with moonlight. A black bird sat on the doorframe, watching me.',
      meta: { author: 'user123' }
    },
    {
      communityId,
      sourceType: SourceType.DREAM_LOG,
      sourceRef: 'dream-001',
      timestamp: new Date('2025-11-18T11:15:00Z'),
      text: 'Recurring dream: I keep seeing the number 3 everywhere. Three doors, three birds, three moons in the sky. Each time I approach a door, a guide appears.',
      meta: { author: 'user456' }
    },
    {
      communityId,
      sourceType: SourceType.POST,
      sourceRef: 'post-002',
      timestamp: new Date('2025-11-18T14:20:00Z'),
      text: 'Today during my morning walk, I saw three crows sitting on a gate. When I got home, I opened my book at random and it was a page about thresholds and liminal spaces. Feeling synchronistic!',
      meta: { author: 'user789' }
    },
    {
      communityId,
      sourceType: SourceType.RITUAL,
      sourceRef: 'ritual-001',
      timestamp: new Date('2025-11-18T16:45:00Z'),
      text: 'Full moon ritual: We stood at the threshold between the old and new, symbolically crossing through a doorway marked with three candles. The intention was transformation.',
      meta: { author: 'user123', participants: 7 }
    },
    {
      communityId,
      sourceType: SourceType.POST,
      sourceRef: 'post-003',
      timestamp: new Date('2025-11-18T19:00:00Z'),
      text: 'Has anyone else been noticing doors lately? I swear every book I pick up, every movie I watch, features a significant doorway or threshold moment. It feels meaningful.',
      meta: { author: 'user456' }
    },
    {
      communityId,
      sourceType: SourceType.DREAM_LOG,
      sourceRef: 'dream-002',
      timestamp: new Date('2025-11-18T20:30:00Z'),
      text: 'In my dream, I was guided by a bird through multiple doorways. Each door led to a different moon phase. The third door opened to the full moon and I woke up.',
      meta: { author: 'user999' }
    },
    // Different theme cluster: water and transformation
    {
      communityId,
      sourceType: SourceType.POST,
      sourceRef: 'post-004',
      timestamp: new Date('2025-11-18T09:00:00Z'),
      text: 'I was by the river this morning and watched the water flow. It reminded me that transformation is constant, like the river that never stops moving.',
      meta: { author: 'user111' }
    },
    {
      communityId,
      sourceType: SourceType.POST,
      sourceRef: 'post-005',
      timestamp: new Date('2025-11-18T12:00:00Z'),
      text: 'Interesting how water appears in my meditation today. I saw myself crossing a river, symbolic of a major life transition I am going through.',
      meta: { author: 'user222' }
    },
    {
      communityId,
      sourceType: SourceType.RITUAL,
      sourceRef: 'ritual-002',
      timestamp: new Date('2025-11-18T18:00:00Z'),
      text: 'Water ceremony for transformation. We each poured water from one vessel to another, symbolizing the flow of change in our lives.',
      meta: { author: 'user333', participants: 5 }
    }
  ];

  console.log('Creating symbol events...');

  for (const event of sampleEvents) {
    // Extract symbols
    const { symbols } = await symbolProvider.extractSymbols(event.text);

    await prisma.symbolEvent.create({
      data: {
        ...event,
        extractedSymbols: symbols
      }
    });

    console.log(`Created event: ${event.sourceRef} with symbols:`, symbols);
  }

  console.log('Seed data created successfully!');
  console.log('\nYou can now run clustering with:');
  console.log('curl -X POST http://localhost:3001/api/clustering/trigger -H "Content-Type: application/json" -d \'{"communityId":"community-alpha"}\'');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
