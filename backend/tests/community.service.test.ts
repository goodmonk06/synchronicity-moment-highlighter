import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { PrismaClient } from '@prisma/client';
import { CommunityService } from '../src/services/community.service';
import { AppError } from '../src/middleware/error-handler';

const prisma = new PrismaClient();
const service = new CommunityService(prisma);

describe('CommunityService', () => {
  beforeEach(async () => {
    // Clean up test data
    await prisma.community.deleteMany({
      where: { slug: { startsWith: 'test-' } }
    });
  });

  afterEach(async () => {
    await prisma.community.deleteMany({
      where: { slug: { startsWith: 'test-' } }
    });
  });

  describe('create', () => {
    it('should create a new community', async () => {
      const community = await service.create({
        name: 'Test Community',
        slug: 'test-community',
        description: 'A test community'
      });

      expect(community.id).toBeDefined();
      expect(community.name).toBe('Test Community');
      expect(community.slug).toBe('test-community');
      expect(community.description).toBe('A test community');
    });

    it('should reject duplicate slugs', async () => {
      await service.create({
        name: 'Test Community',
        slug: 'test-dup',
        description: 'First'
      });

      await expect(
        service.create({
          name: 'Test Community 2',
          slug: 'test-dup',
          description: 'Second'
        })
      ).rejects.toThrow(AppError);
    });

    it('should accept custom settings', async () => {
      const community = await service.create({
        name: 'Test Community',
        slug: 'test-settings',
        settings: { customKey: 'customValue' }
      });

      expect(community.settings).toEqual({ customKey: 'customValue' });
    });
  });

  describe('findBySlug', () => {
    it('should find community by slug', async () => {
      const created = await service.create({
        name: 'Test Find',
        slug: 'test-find'
      });

      const found = await service.findBySlug('test-find');

      expect(found.id).toBe(created.id);
      expect(found.name).toBe('Test Find');
    });

    it('should throw AppError when not found', async () => {
      await expect(
        service.findBySlug('nonexistent')
      ).rejects.toThrow(AppError);
    });
  });

  describe('list', () => {
    it('should list all communities', async () => {
      await service.create({ name: 'Test 1', slug: 'test-list-1' });
      await service.create({ name: 'Test 2', slug: 'test-list-2' });

      const { communities, total } = await service.list({});

      expect(total).toBeGreaterThanOrEqual(2);
      expect(communities.length).toBeGreaterThanOrEqual(2);
    });

    it('should support pagination', async () => {
      await service.create({ name: 'Test 1', slug: 'test-page-1' });
      await service.create({ name: 'Test 2', slug: 'test-page-2' });

      const { communities } = await service.list({ limit: 1, offset: 0 });

      expect(communities.length).toBe(1);
    });

    it('should support search', async () => {
      await service.create({ name: 'Unique Name', slug: 'test-unique' });
      await service.create({ name: 'Other Name', slug: 'test-other' });

      const { communities } = await service.list({ search: 'Unique' });

      expect(communities.length).toBeGreaterThanOrEqual(1);
      expect(communities[0].name).toContain('Unique');
    });
  });

  describe('update', () => {
    it('should update community fields', async () => {
      const community = await service.create({
        name: 'Original',
        slug: 'test-update'
      });

      const updated = await service.update(community.id, {
        name: 'Updated Name',
        description: 'New description'
      });

      expect(updated.name).toBe('Updated Name');
      expect(updated.description).toBe('New description');
    });
  });

  describe('delete', () => {
    it('should delete a community', async () => {
      const community = await service.create({
        name: 'Test Delete',
        slug: 'test-delete'
      });

      await service.delete(community.id);

      await expect(
        service.findById(community.id)
      ).rejects.toThrow(AppError);
    });
  });

  describe('getStats', () => {
    it('should return community statistics', async () => {
      const community = await service.create({
        name: 'Test Stats',
        slug: 'test-stats'
      });

      const stats = await service.getStats(community.id);

      expect(stats.totalEvents).toBeDefined();
      expect(stats.totalClusters).toBeDefined();
      expect(stats.avgClusterScore).toBeDefined();
      expect(Array.isArray(stats.recentActivity)).toBe(true);
    });
  });
});
