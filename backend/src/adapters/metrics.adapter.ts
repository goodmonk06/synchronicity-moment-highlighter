export interface MetricLabels {
  [key: string]: string | number;
}

export interface IMetricsAdapter {
  recordCounter(name: string, value: number, labels?: MetricLabels): void;
  recordGauge(name: string, value: number, labels?: MetricLabels): void;
  recordHistogram(name: string, value: number, labels?: MetricLabels): void;
  flush?(): Promise<void>;
}

/**
 * In-memory metrics adapter (for development/testing)
 */
export class InMemoryMetricsAdapter implements IMetricsAdapter {
  private counters: Map<string, number> = new Map();
  private gauges: Map<string, number> = new Map();
  private histograms: Map<string, number[]> = new Map();

  recordCounter(name: string, value: number, labels?: MetricLabels): void {
    const key = this.makeKey(name, labels);
    this.counters.set(key, (this.counters.get(key) || 0) + value);
  }

  recordGauge(name: string, value: number, labels?: MetricLabels): void {
    const key = this.makeKey(name, labels);
    this.gauges.set(key, value);
  }

  recordHistogram(name: string, value: number, labels?: MetricLabels): void {
    const key = this.makeKey(name, labels);
    const values = this.histograms.get(key) || [];
    values.push(value);
    this.histograms.set(key, values);
  }

  private makeKey(name: string, labels?: MetricLabels): string {
    if (!labels) return name;
    const labelStr = Object.entries(labels)
      .map(([k, v]) => `${k}="${v}"`)
      .join(',');
    return `${name}{${labelStr}}`;
  }

  getMetrics() {
    return {
      counters: Object.fromEntries(this.counters),
      gauges: Object.fromEntries(this.gauges),
      histograms: Object.fromEntries(
        Array.from(this.histograms.entries()).map(([k, values]) => [
          k,
          {
            count: values.length,
            sum: values.reduce((a, b) => a + b, 0),
            avg: values.reduce((a, b) => a + b, 0) / values.length,
            min: Math.min(...values),
            max: Math.max(...values)
          }
        ])
      )
    };
  }

  reset(): void {
    this.counters.clear();
    this.gauges.clear();
    this.histograms.clear();
  }
}

/**
 * Logging metrics adapter (logs to console/file)
 */
export class LoggingMetricsAdapter implements IMetricsAdapter {
  recordCounter(name: string, value: number, labels?: MetricLabels): void {
    console.log(`[METRIC:COUNTER] ${name}=${value}`, labels || {});
  }

  recordGauge(name: string, value: number, labels?: MetricLabels): void {
    console.log(`[METRIC:GAUGE] ${name}=${value}`, labels || {});
  }

  recordHistogram(name: string, value: number, labels?: MetricLabels): void {
    console.log(`[METRIC:HISTOGRAM] ${name}=${value}`, labels || {});
  }
}

/**
 * Prometheus-compatible metrics adapter (stub - implement with prom-client)
 */
export class PrometheusMetricsAdapter implements IMetricsAdapter {
  // In production, initialize prometheus client here

  recordCounter(name: string, value: number, labels?: MetricLabels): void {
    // Use prometheus counter
    console.log(`[PROMETHEUS:COUNTER] ${name}=${value}`, labels);
  }

  recordGauge(name: string, value: number, labels?: MetricLabels): void {
    // Use prometheus gauge
    console.log(`[PROMETHEUS:GAUGE] ${name}=${value}`, labels);
  }

  recordHistogram(name: string, value: number, labels?: MetricLabels): void {
    // Use prometheus histogram
    console.log(`[PROMETHEUS:HISTOGRAM] ${name}=${value}`, labels);
  }
}

/**
 * Global metrics instance
 */
export class Metrics {
  private static adapter: IMetricsAdapter = new InMemoryMetricsAdapter();

  static setAdapter(adapter: IMetricsAdapter): void {
    this.adapter = adapter;
  }

  static counter(name: string, value: number = 1, labels?: MetricLabels): void {
    this.adapter.recordCounter(name, value, labels);
  }

  static gauge(name: string, value: number, labels?: MetricLabels): void {
    this.adapter.recordGauge(name, value, labels);
  }

  static histogram(name: string, value: number, labels?: MetricLabels): void {
    this.adapter.recordHistogram(name, value, labels);
  }

  static async flush(): Promise<void> {
    if (this.adapter.flush) {
      await this.adapter.flush();
    }
  }

  static timing(name: string, fn: () => Promise<any>, labels?: MetricLabels): Promise<any> {
    return async () => {
      const start = Date.now();
      try {
        const result = await fn();
        this.histogram(`${name}_duration_ms`, Date.now() - start, labels);
        this.counter(`${name}_success`, 1, labels);
        return result;
      } catch (error) {
        this.histogram(`${name}_duration_ms`, Date.now() - start, labels);
        this.counter(`${name}_error`, 1, labels);
        throw error;
      }
    };
  }
}
