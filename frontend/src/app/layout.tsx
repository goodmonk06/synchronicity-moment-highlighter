import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Synchronicity Moment Highlighter',
  description: 'Discover meaningful patterns and synchronicities across community content',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-gray-50 dark:bg-slate-900">
        <nav className="bg-white dark:bg-slate-800 shadow-sm border-b border-gray-200 dark:border-slate-700">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex justify-between items-center h-16">
              <div className="flex items-center">
                <a href="/" className="text-xl font-bold text-sync-purple">
                  ✨ Synchronicity Highlighter
                </a>
              </div>
              <div className="flex items-center gap-6">
                <a
                  href="/clusters"
                  className="text-gray-700 dark:text-gray-300 hover:text-sync-indigo transition-colors"
                >
                  Clusters
                </a>
              </div>
            </div>
          </div>
        </nav>
        <main>{children}</main>
      </body>
    </html>
  );
}
