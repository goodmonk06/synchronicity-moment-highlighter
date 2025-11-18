#!/usr/bin/env node
import { Command } from 'commander';
import { PrismaClient } from '@prisma/client';
import { CommunityService } from '../services/community.service';
import { SymbolGlossaryService } from '../services/symbol-glossary.service';
import { ClusteringEngine } from '../services/clustering-engine';
import { AIProviderFactory } from '../services/ai-provider-factory';
import { ClusteringConfig } from '../types';
import dotenv from 'dotenv';

dotenv.config();

const prisma = new PrismaClient();
const program = new Command();

program
  .name('sync-cli')
  .description('Synchronicity Moment Highlighter CLI')
  .version('1.0.0');

// Community commands
const communityCmd = program.command('community').description('Manage communities');

communityCmd
  .command('create')
  .description('Create a new community')
  .requiredOption('-n, --name <name>', 'Community name')
  .requiredOption('-s, --slug <slug>', 'Community slug')
  .option('-d, --description <description>', 'Community description')
  .action(async (options) => {
    const service = new CommunityService(prisma);
    const community = await service.create({
      name: options.name,
      slug: options.slug,
      description: options.description
    });
    console.log('Community created:', community);
    await prisma.$disconnect();
  });

communityCmd
  .command('list')
  .description('List all communities')
  .action(async () => {
    const service = new CommunityService(prisma);
    const { communities } = await service.list({});
    console.table(communities.map(c => ({
      id: c.id,
      name: c.name,
      slug: c.slug,
      created: c.createdAt.toISOString()
    })));
    await prisma.$disconnect();
  });

communityCmd
  .command('stats')
  .description('Get community statistics')
  .requiredOption('-i, --id <id>', 'Community ID')
  .action(async (options) => {
    const service = new CommunityService(prisma);
    const stats = await service.getStats(options.id);
    console.log('Community Statistics:');
    console.log(JSON.stringify(stats, null, 2));
    await prisma.$disconnect();
  });

// Symbol commands
const symbolCmd = program.command('symbol').description('Manage symbol glossary');

symbolCmd
  .command('define')
  .description('Define a new symbol')
  .requiredOption('-c, --community <id>', 'Community ID')
  .requiredOption('-s, --symbol <symbol>', 'Symbol name')
  .requiredOption('-m, --meaning <meaning>', 'Symbol meaning')
  .option('--category <category>', 'Symbol category')
  .action(async (options) => {
    const service = new SymbolGlossaryService(prisma);
    const definition = await service.define({
      communityId: options.community,
      symbol: options.symbol,
      meaning: options.meaning,
      category: options.category
    });
    console.log('Symbol defined:', definition);
    await prisma.$disconnect();
  });

symbolCmd
  .command('search')
  .description('Search symbols')
  .requiredOption('-c, --community <id>', 'Community ID')
  .option('-q, --query <query>', 'Search query')
  .option('--category <category>', 'Filter by category')
  .action(async (options) => {
    const service = new SymbolGlossaryService(prisma);
    const { definitions } = await service.search({
      communityId: options.community,
      query: options.query,
      category: options.category
    });
    console.table(definitions.map(d => ({
      symbol: d.symbol,
      category: d.category,
      usage: d.usageCount,
      meaning: d.meaning.slice(0, 50) + '...'
    })));
    await prisma.$disconnect();
  });

// Clustering commands
const clusterCmd = program.command('cluster').description('Clustering operations');

clusterCmd
  .command('run')
  .description('Run clustering for a community')
  .requiredOption('-c, --community <id>', 'Community ID')
  .action(async (options) => {
    const aiProvider = AIProviderFactory.createProvider();
    const config: ClusteringConfig = {
      timeWindowHours: parseInt(process.env.CLUSTERING_TIME_WINDOW_HOURS || '24'),
      minEvents: parseInt(process.env.CLUSTERING_MIN_EVENTS || '2'),
      similarityThreshold: parseFloat(process.env.CLUSTERING_SIMILARITY_THRESHOLD || '0.6')
    };
    const engine = new ClusteringEngine(prisma, aiProvider, config);

    console.log(`Running clustering for community ${options.community}...`);
    await engine.runClustering(options.community);
    console.log('Clustering complete');
    await prisma.$disconnect();
  });

clusterCmd
  .command('list')
  .description('List clusters for a community')
  .requiredOption('-c, --community <id>', 'Community ID')
  .option('-l, --limit <limit>', 'Limit results', '10')
  .action(async (options) => {
    const clusters = await prisma.synchronicityCluster.findMany({
      where: { communityId: options.community },
      take: parseInt(options.limit),
      orderBy: { score: 'desc' }
    });
    console.table(clusters.map(c => ({
      id: c.id.slice(0, 8),
      score: (c.score * 100).toFixed(0) + '%',
      events: (c.themeKeywords as string[]).length,
      created: c.createdAt.toISOString()
    })));
    await prisma.$disconnect();
  });

// Database commands
const dbCmd = program.command('db').description('Database operations');

dbCmd
  .command('reset')
  .description('Reset database (WARNING: Deletes all data)')
  .option('--confirm', 'Confirm reset')
  .action(async (options) => {
    if (!options.confirm) {
      console.error('This will delete all data. Add --confirm to proceed.');
      process.exit(1);
    }

    console.log('Resetting database...');
    await prisma.clusterExport.deleteMany();
    await prisma.clusterTag.deleteMany();
    await prisma.clusterFeedback.deleteMany();
    await prisma.synchronicityLink.deleteMany();
    await prisma.synchronicityCluster.deleteMany();
    await prisma.symbolEvent.deleteMany();
    await prisma.symbolDefinition.deleteMany();
    await prisma.notificationRule.deleteMany();
    await prisma.analyticsSnapshot.deleteMany();
    await prisma.community.deleteMany();
    console.log('Database reset complete');
    await prisma.$disconnect();
  });

program.parseAsync(process.argv).catch(async (error) => {
  console.error('Error:', error);
  await prisma.$disconnect();
  process.exit(1);
});
