import { describe, it, expect, beforeEach } from 'vitest';
import { PrismaClient, FeedbackType } from '@prisma/client';
import { FeedbackService } from '../src/services/feedback.service';
import { AppError } from '../src/middleware/error-handler';

const prisma = new PrismaClient();
const service = new FeedbackService(prisma);

describe('FeedbackService', () => {
  let testClusterId: string;

  beforeEach(async () => {
    // Clean up
    await prisma.clusterFeedback.deleteMany();
    await prisma.synchronicityLink.deleteMany();
    await prisma.synchronicityCluster.deleteMany();
    await prisma.symbolEvent.deleteMany();
    await prisma.community.deleteMany({ where: { slug: 'test-feedback' } });

    // Create test community and cluster
    const community = await prisma.community.create({
      data: {
        name: 'Test Feedback Community',
        slug: 'test-feedback'
      }
    });

    const cluster = await prisma.synchronicityCluster.create({
      data: {
        communityId: community.id,
        windowStart: new Date(),
        windowEnd: new Date(),
        themeKeywords: ['test'],
        score: 0.8
      }
    });

    testClusterId = cluster.id;
  });

  describe('submit', () => {
    it('should submit feedback', async () => {
      const feedback = await service.submit({
        clusterId: testClusterId,
        feedbackType: FeedbackType.ACCURATE,
        rating: 4,
        comment: 'Very helpful!'
      });

      expect(feedback.id).toBeDefined();
      expect(feedback.feedbackType).toBe(FeedbackType.ACCURATE);
      expect(feedback.rating).toBe(4);
      expect(feedback.comment).toBe('Very helpful!');
    });

    it('should validate rating range', async () => {
      await expect(
        service.submit({
          clusterId: testClusterId,
          feedbackType: FeedbackType.ACCURATE,
          rating: 6 // Invalid
        })
      ).rejects.toThrow(AppError);
    });

    it('should reject feedback for nonexistent cluster', async () => {
      await expect(
        service.submit({
          clusterId: 'nonexistent',
          feedbackType: FeedbackType.ACCURATE
        })
      ).rejects.toThrow(AppError);
    });
  });

  describe('getStats', () => {
    it('should calculate feedback statistics', async () => {
      // Add multiple feedback entries
      await service.submit({
        clusterId: testClusterId,
        feedbackType: FeedbackType.VERY_INSIGHTFUL,
        rating: 5,
        comment: 'Amazing!'
      });

      await service.submit({
        clusterId: testClusterId,
        feedbackType: FeedbackType.ACCURATE,
        rating: 4
      });

      const stats = await service.getStats(testClusterId);

      expect(stats.totalFeedback).toBe(2);
      expect(stats.averageRating).toBe(4.5);
      expect(stats.feedbackBreakdown[FeedbackType.VERY_INSIGHTFUL]).toBe(1);
      expect(stats.feedbackBreakdown[FeedbackType.ACCURATE]).toBe(1);
    });

    it('should handle empty feedback', async () => {
      const stats = await service.getStats(testClusterId);

      expect(stats.totalFeedback).toBe(0);
      expect(stats.averageRating).toBe(0);
    });
  });
});
