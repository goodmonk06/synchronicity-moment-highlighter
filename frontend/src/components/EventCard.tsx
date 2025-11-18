import { ClusterEvent } from '@/types';

interface EventCardProps {
  event: ClusterEvent;
}

const sourceTypeLabels: Record<string, string> = {
  POST: 'Post',
  RITUAL: 'Ritual',
  DREAM_LOG: 'Dream Log',
  OTHER: 'Other'
};

const sourceTypeColors: Record<string, string> = {
  POST: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200',
  RITUAL: 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200',
  DREAM_LOG: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900 dark:text-indigo-200',
  OTHER: 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200'
};

export function EventCard({ event }: EventCardProps) {
  const timestamp = new Date(event.timestamp).toLocaleString();
  const contributionPercent = (event.contributionScore * 100).toFixed(0);

  return (
    <div className="p-4 bg-white dark:bg-slate-800 rounded-lg border border-gray-200 dark:border-slate-700">
      <div className="flex justify-between items-start mb-3">
        <div className="flex items-center gap-2">
          <span className={`px-2 py-1 text-xs font-medium rounded ${sourceTypeColors[event.sourceType]}`}>
            {sourceTypeLabels[event.sourceType]}
          </span>
          <span className="text-xs text-gray-500 dark:text-gray-400">
            {timestamp}
          </span>
        </div>
        <div className="text-sm font-medium text-sync-purple">
          {contributionPercent}% contribution
        </div>
      </div>

      <p className="text-gray-800 dark:text-gray-200 mb-3 leading-relaxed">
        {event.text}
      </p>

      <div className="flex flex-wrap gap-2">
        {event.symbols.map((symbol, idx) => (
          <span
            key={idx}
            className="px-2 py-1 bg-gray-100 dark:bg-slate-700 text-gray-700 dark:text-gray-300 text-xs rounded"
          >
            {symbol}
          </span>
        ))}
      </div>
    </div>
  );
}
