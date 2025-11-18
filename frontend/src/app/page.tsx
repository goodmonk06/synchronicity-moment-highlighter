import Link from 'next/link';

export default function HomePage() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="text-center mb-12">
        <h1 className="text-4xl font-bold text-gray-900 dark:text-white mb-4">
          Discover Synchronicity Moments
        </h1>
        <p className="text-xl text-gray-600 dark:text-gray-400">
          Uncover meaningful patterns and uncanny overlaps across community content
        </p>
      </div>

      <div className="grid md:grid-cols-2 gap-6 mb-12">
        <div className="p-6 bg-white dark:bg-slate-800 rounded-lg shadow-md border border-gray-200 dark:border-slate-700">
          <div className="text-3xl mb-3">🌙</div>
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
            Pattern Detection
          </h3>
          <p className="text-gray-600 dark:text-gray-400">
            Automatically identifies recurring symbols, themes, and archetypes across posts, dreams, and rituals.
          </p>
        </div>

        <div className="p-6 bg-white dark:bg-slate-800 rounded-lg shadow-md border border-gray-200 dark:border-slate-700">
          <div className="text-3xl mb-3">🔗</div>
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
            Temporal Clustering
          </h3>
          <p className="text-gray-600 dark:text-gray-400">
            Groups events within time windows to reveal synchronistic moments when similar themes emerge.
          </p>
        </div>

        <div className="p-6 bg-white dark:bg-slate-800 rounded-lg shadow-md border border-gray-200 dark:border-slate-700">
          <div className="text-3xl mb-3">✨</div>
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
            Synchronicity Scoring
          </h3>
          <p className="text-gray-600 dark:text-gray-400">
            Each cluster receives a score based on symbol density, variety, and temporal proximity.
          </p>
        </div>

        <div className="p-6 bg-white dark:bg-slate-800 rounded-lg shadow-md border border-gray-200 dark:border-slate-700">
          <div className="text-3xl mb-3">🎯</div>
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
            AI-Powered Insights
          </h3>
          <p className="text-gray-600 dark:text-gray-400">
            Pluggable AI providers for symbol extraction and similarity analysis (OpenAI, Anthropic, or simple patterns).
          </p>
        </div>
      </div>

      <div className="text-center">
        <Link
          href="/clusters"
          className="inline-block px-6 py-3 bg-sync-purple hover:bg-sync-indigo text-white font-medium rounded-lg transition-colors"
        >
          Explore Clusters
        </Link>
      </div>

      <div className="mt-16 p-6 bg-sync-indigo/5 dark:bg-sync-indigo/10 rounded-lg border border-sync-indigo/20">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">
          What are Synchronicity Moments?
        </h3>
        <p className="text-gray-700 dark:text-gray-300 leading-relaxed">
          Synchronicity moments are uncanny overlaps in themes, symbols, and timing between different members&apos;
          posts or events. This service doesn&apos;t require mystical interpretation - it&apos;s pattern-oriented analysis
          looking for repeated symbols, similar phrases, and same themes within short time windows. When multiple
          community members independently share content with overlapping archetypal elements, it may indicate
          collective themes worth exploring.
        </p>
      </div>
    </div>
  );
}
