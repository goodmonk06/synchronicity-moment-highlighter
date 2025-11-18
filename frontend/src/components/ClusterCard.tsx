import Link from 'next/link';
import { Cluster } from '@/types';

interface ClusterCardProps {
  cluster: Cluster;
}

export function ClusterCard({ cluster }: ClusterCardProps) {
  const windowStart = new Date(cluster.windowStart).toLocaleString();
  const windowEnd = new Date(cluster.windowEnd).toLocaleString();
  const scorePercent = (cluster.score * 100).toFixed(0);

  return (
    <Link
      href={`/clusters/${cluster.id}`}
      className="block p-6 bg-white dark:bg-slate-800 rounded-lg shadow-md hover:shadow-xl transition-shadow border border-gray-200 dark:border-slate-700"
    >
      <div className="flex justify-between items-start mb-4">
        <div className="flex-1">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
            Synchronicity Cluster
          </h3>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            {windowStart} → {windowEnd}
          </p>
        </div>
        <div className="flex flex-col items-end">
          <div className="text-2xl font-bold text-sync-purple">
            {scorePercent}%
          </div>
          <div className="text-xs text-gray-500 dark:text-gray-400">
            score
          </div>
        </div>
      </div>

      <div className="mb-3">
        <div className="flex flex-wrap gap-2">
          {cluster.themeKeywords.slice(0, 8).map((keyword, idx) => (
            <span
              key={idx}
              className="px-3 py-1 bg-sync-indigo/10 text-sync-indigo dark:bg-sync-indigo/20 dark:text-sync-purple text-sm rounded-full"
            >
              {keyword}
            </span>
          ))}
        </div>
      </div>

      {cluster.summary && (
        <p className="text-sm text-gray-700 dark:text-gray-300 line-clamp-2 mb-3">
          {cluster.summary}
        </p>
      )}

      <div className="flex justify-between items-center text-sm text-gray-500 dark:text-gray-400">
        <span>{cluster.eventCount} events</span>
        <span className="text-sync-blue hover:text-sync-indigo">
          View details →
        </span>
      </div>
    </Link>
  );
}
