'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { fetchClusterDetail } from '@/lib/api';
import { ClusterDetail } from '@/types';
import { EventCard } from '@/components/EventCard';

export default function ClusterDetailPage() {
  const params = useParams();
  const router = useRouter();
  const [cluster, setCluster] = useState<ClusterDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadCluster();
  }, [params.id]);

  async function loadCluster() {
    try {
      setLoading(true);
      setError(null);
      const data = await fetchClusterDetail(params.id as string);
      setCluster(data);
    } catch (err) {
      setError('Failed to load cluster details.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="text-center py-12">
          <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-sync-purple border-r-transparent"></div>
          <p className="mt-4 text-gray-600 dark:text-gray-400">Loading cluster...</p>
        </div>
      </div>
    );
  }

  if (error || !cluster) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
          <p className="text-red-800 dark:text-red-200">{error || 'Cluster not found'}</p>
        </div>
      </div>
    );
  }

  const windowStart = new Date(cluster.windowStart).toLocaleString();
  const windowEnd = new Date(cluster.windowEnd).toLocaleString();
  const scorePercent = (cluster.score * 100).toFixed(0);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <button
        onClick={() => router.back()}
        className="mb-6 text-sync-blue hover:text-sync-indigo transition-colors"
      >
        ← Back to clusters
      </button>

      <div className="bg-white dark:bg-slate-800 rounded-lg shadow-md border border-gray-200 dark:border-slate-700 p-6 mb-8">
        <div className="flex justify-between items-start mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
              Synchronicity Cluster
            </h1>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              {windowStart} → {windowEnd}
            </p>
          </div>
          <div className="text-right">
            <div className="text-3xl font-bold text-sync-purple">
              {scorePercent}%
            </div>
            <div className="text-xs text-gray-500 dark:text-gray-400">
              synchronicity score
            </div>
          </div>
        </div>

        {cluster.summary && (
          <div className="mb-6 p-4 bg-sync-indigo/5 dark:bg-sync-indigo/10 rounded-lg border border-sync-indigo/20">
            <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-2">
              Summary
            </h3>
            <p className="text-gray-700 dark:text-gray-300">{cluster.summary}</p>
          </div>
        )}

        <div className="mb-4">
          <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-3">
            Recurring Themes & Symbols
          </h3>
          <div className="flex flex-wrap gap-2">
            {cluster.themeKeywords.map((keyword, idx) => (
              <span
                key={idx}
                className="px-3 py-1.5 bg-sync-indigo/10 text-sync-indigo dark:bg-sync-indigo/20 dark:text-sync-purple text-sm font-medium rounded-full"
              >
                {keyword}
              </span>
            ))}
          </div>
        </div>

        <div className="text-sm text-gray-500 dark:text-gray-400">
          {cluster.events.length} contributing events
        </div>
      </div>

      <div className="mb-4">
        <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
          Contributing Events
        </h2>
        <p className="text-sm text-gray-600 dark:text-gray-400">
          Ordered by contribution to the cluster
        </p>
      </div>

      <div className="space-y-4">
        {cluster.events.map((event) => (
          <EventCard key={event.id} event={event} />
        ))}
      </div>
    </div>
  );
}
