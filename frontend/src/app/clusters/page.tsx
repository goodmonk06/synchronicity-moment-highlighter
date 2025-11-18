'use client';

import { useEffect, useState } from 'react';
import { fetchClusters } from '@/lib/api';
import { Cluster } from '@/types';
import { ClusterCard } from '@/components/ClusterCard';

export default function ClustersPage() {
  const [clusters, setClusters] = useState<Cluster[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [minScore, setMinScore] = useState(0);

  useEffect(() => {
    loadClusters();
  }, [minScore]);

  async function loadClusters() {
    try {
      setLoading(true);
      setError(null);
      const data = await fetchClusters({ limit: 50, minScore });
      setClusters(data.clusters);
    } catch (err) {
      setError('Failed to load clusters. Make sure the backend is running.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-4">
          Synchronicity Clusters
        </h1>
        <p className="text-gray-600 dark:text-gray-400 mb-6">
          Explore detected patterns and meaningful overlaps across community content
        </p>

        <div className="flex items-center gap-4">
          <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
            Minimum Score:
          </label>
          <input
            type="range"
            min="0"
            max="1"
            step="0.1"
            value={minScore}
            onChange={(e) => setMinScore(parseFloat(e.target.value))}
            className="w-64"
          />
          <span className="text-sm text-gray-600 dark:text-gray-400">
            {(minScore * 100).toFixed(0)}%
          </span>
        </div>
      </div>

      {loading && (
        <div className="text-center py-12">
          <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-sync-purple border-r-transparent"></div>
          <p className="mt-4 text-gray-600 dark:text-gray-400">Loading clusters...</p>
        </div>
      )}

      {error && (
        <div className="p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
          <p className="text-red-800 dark:text-red-200">{error}</p>
        </div>
      )}

      {!loading && !error && clusters.length === 0 && (
        <div className="text-center py-12 bg-white dark:bg-slate-800 rounded-lg border border-gray-200 dark:border-slate-700">
          <p className="text-gray-600 dark:text-gray-400 mb-4">
            No clusters found. Try running the clustering job first.
          </p>
          <p className="text-sm text-gray-500 dark:text-gray-500">
            Run: <code className="px-2 py-1 bg-gray-100 dark:bg-slate-700 rounded">npm run db:seed</code> to create sample data
          </p>
        </div>
      )}

      {!loading && !error && clusters.length > 0 && (
        <div className="grid gap-6 md:grid-cols-2">
          {clusters.map((cluster) => (
            <ClusterCard key={cluster.id} cluster={cluster} />
          ))}
        </div>
      )}
    </div>
  );
}
