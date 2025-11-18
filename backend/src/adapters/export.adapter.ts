import { ExportFormat } from '@prisma/client';
import { ClusterWithEvents } from '../types';

export interface IExportAdapter {
  readonly format: ExportFormat;
  export(cluster: ClusterWithEvents): Promise<string>;
  getMimeType(): string;
  getFileExtension(): string;
}

/**
 * JSON export adapter
 */
export class JSONExportAdapter implements IExportAdapter {
  readonly format = ExportFormat.JSON;

  async export(cluster: ClusterWithEvents): Promise<string> {
    return JSON.stringify(cluster, null, 2);
  }

  getMimeType(): string {
    return 'application/json';
  }

  getFileExtension(): string {
    return 'json';
  }
}

/**
 * CSV export adapter
 */
export class CSVExportAdapter implements IExportAdapter {
  readonly format = ExportFormat.CSV;

  async export(cluster: ClusterWithEvents): Promise<string> {
    const lines: string[] = [];

    // Header
    lines.push('Event ID,Timestamp,Source Type,Text,Symbols,Contribution Score');

    // Events
    for (const event of cluster.events) {
      const csvLine = [
        event.id,
        event.timestamp.toISOString(),
        event.sourceType,
        `"${event.text.replace(/"/g, '""')}"`, // Escape quotes
        `"${event.symbols.join(', ')}"`,
        event.contributionScore.toFixed(3)
      ].join(',');
      lines.push(csvLine);
    }

    return lines.join('\n');
  }

  getMimeType(): string {
    return 'text/csv';
  }

  getFileExtension(): string {
    return 'csv';
  }
}

/**
 * Markdown export adapter
 */
export class MarkdownExportAdapter implements IExportAdapter {
  readonly format = ExportFormat.MARKDOWN;

  async export(cluster: ClusterWithEvents): Promise<string> {
    const lines: string[] = [];

    lines.push(`# Synchronicity Cluster\n`);
    lines.push(`**Cluster ID:** ${cluster.id}\n`);
    lines.push(`**Score:** ${(cluster.score * 100).toFixed(0)}%\n`);
    lines.push(`**Time Window:** ${cluster.windowStart.toISOString()} - ${cluster.windowEnd.toISOString()}\n`);

    if (cluster.summary) {
      lines.push(`\n## Summary\n`);
      lines.push(`${cluster.summary}\n`);
    }

    lines.push(`\n## Recurring Themes\n`);
    lines.push(cluster.themeKeywords.map(k => `- ${k}`).join('\n'));
    lines.push('\n');

    lines.push(`\n## Contributing Events (${cluster.events.length})\n`);

    for (const event of cluster.events) {
      lines.push(`\n### Event: ${event.sourceType}`);
      lines.push(`**Timestamp:** ${event.timestamp.toISOString()}`);
      lines.push(`**Contribution:** ${(event.contributionScore * 100).toFixed(0)}%`);
      lines.push(`**Symbols:** ${event.symbols.join(', ')}`);
      lines.push(`\n${event.text}\n`);
      lines.push('---\n');
    }

    return lines.join('\n');
  }

  getMimeType(): string {
    return 'text/markdown';
  }

  getFileExtension(): string {
    return 'md';
  }
}

/**
 * PDF export adapter (simplified - in production use a PDF library)
 */
export class PDFExportAdapter implements IExportAdapter {
  readonly format = ExportFormat.PDF;

  async export(cluster: ClusterWithEvents): Promise<string> {
    // In production, use a library like pdfkit, puppeteer, or jspdf
    // For now, return HTML that could be converted to PDF
    const html = `
<!DOCTYPE html>
<html>
<head>
  <title>Synchronicity Cluster ${cluster.id}</title>
  <style>
    body { font-family: Arial, sans-serif; margin: 40px; }
    h1 { color: #8B5CF6; }
    .metadata { background: #f5f5f5; padding: 15px; border-radius: 8px; margin: 20px 0; }
    .event { border-left: 3px solid #8B5CF6; padding-left: 15px; margin: 20px 0; }
    .symbols { display: flex; flex-wrap: wrap; gap: 8px; margin: 10px 0; }
    .symbol { background: #e9d5ff; padding: 4px 12px; border-radius: 12px; font-size: 14px; }
  </style>
</head>
<body>
  <h1>Synchronicity Cluster</h1>
  <div class="metadata">
    <p><strong>Score:</strong> ${(cluster.score * 100).toFixed(0)}%</p>
    <p><strong>Time Window:</strong> ${cluster.windowStart.toISOString()} - ${cluster.windowEnd.toISOString()}</p>
    <p><strong>Themes:</strong> ${cluster.themeKeywords.join(', ')}</p>
  </div>

  ${cluster.summary ? `<h2>Summary</h2><p>${cluster.summary}</p>` : ''}

  <h2>Contributing Events (${cluster.events.length})</h2>
  ${cluster.events.map(event => `
    <div class="event">
      <h3>${event.sourceType}</h3>
      <p><strong>Timestamp:</strong> ${event.timestamp.toISOString()}</p>
      <p><strong>Contribution:</strong> ${(event.contributionScore * 100).toFixed(0)}%</p>
      <div class="symbols">
        ${event.symbols.map(s => `<span class="symbol">${s}</span>`).join('')}
      </div>
      <p>${event.text}</p>
    </div>
  `).join('')}
</body>
</html>`;
    return html;
  }

  getMimeType(): string {
    return 'application/pdf';
  }

  getFileExtension(): string {
    return 'pdf';
  }
}

/**
 * Factory for creating export adapters
 */
export class ExportAdapterFactory {
  private static adapters: Map<ExportFormat, IExportAdapter> = new Map([
    [ExportFormat.JSON, new JSONExportAdapter()],
    [ExportFormat.CSV, new CSVExportAdapter()],
    [ExportFormat.MARKDOWN, new MarkdownExportAdapter()],
    [ExportFormat.PDF, new PDFExportAdapter()]
  ]);

  static getAdapter(format: ExportFormat): IExportAdapter {
    const adapter = this.adapters.get(format);
    if (!adapter) {
      throw new Error(`No adapter found for format: ${format}`);
    }
    return adapter;
  }

  static registerAdapter(format: ExportFormat, adapter: IExportAdapter): void {
    this.adapters.set(format, adapter);
  }
}
