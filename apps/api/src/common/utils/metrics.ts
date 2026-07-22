import { Injectable } from '@nestjs/common';

interface LabelPair {
  name: string;
  value: string;
}

interface CounterMetric {
  name: string;
  help: string;
  labels: LabelPair[];
  value: number;
}

interface HistogramBucket {
  le: number;
  count: number;
}

interface HistogramMetric {
  name: string;
  help: string;
  labels: LabelPair[];
  buckets: HistogramBucket[];
  sum: number;
  count: number;
}

interface GaugeMetric {
  name: string;
  help: string;
  labels: LabelPair[];
  value: number;
}

const DEFAULT_BUCKETS = [50, 100, 200, 500, 1000, 2000, 5000];

@Injectable()
export class MetricsService {
  private counters: Map<string, CounterMetric> = new Map();
  private histograms: Map<string, HistogramMetric> = new Map();
  private gauges: Map<string, GaugeMetric> = new Map();

  private counterKeys = new Set<string>();
  private histogramKeys = new Set<string>();
  private gaugeKeys = new Set<string>();

  private labelsToString(labels: LabelPair[]): string {
    if (!labels || labels.length === 0) return '';
    const parts = labels.map((l) => `${l.name}="${this.escapeLabel(l.value)}"`);
    return `{${parts.join(',')}}`;
  }

  private escapeLabel(value: string): string {
    return String(value).replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, '\\n');
  }

  private key(name: string, labels: LabelPair[]): string {
    return name + this.labelsToString(labels);
  }

  incrementRequestCount(method: string, path: string, statusCode: number): void {
    const statusGroup = `${Math.floor(statusCode / 100)}xx`;
    const labels: LabelPair[] = [
      { name: 'method', value: method },
      { name: 'path', value: path },
      { name: 'status', value: String(statusCode) },
      { name: 'status_group', value: statusGroup },
    ];
    const key = this.key('http_requests_total', labels);

    if (!this.counterKeys.has(key)) {
      this.counterKeys.add(key);
      this.counters.set(key, {
        name: 'http_requests_total',
        help: 'Total number of HTTP requests',
        labels,
        value: 0,
      });
    }

    const metric = this.counters.get(key)!;
    metric.value += 1;
  }

  recordLatency(method: string, path: string, latencyMs: number): void {
    const labels: LabelPair[] = [
      { name: 'method', value: method },
      { name: 'path', value: path },
    ];
    const key = this.key('http_request_duration_ms', labels);

    if (!this.histogramKeys.has(key)) {
      this.histogramKeys.add(key);
      this.histograms.set(key, {
        name: 'http_request_duration_ms',
        help: 'HTTP request latency in milliseconds',
        labels,
        buckets: DEFAULT_BUCKETS.map((le) => ({ le, count: 0 })),
        sum: 0,
        count: 0,
      });
    }

    const metric = this.histograms.get(key)!;
    metric.count += 1;
    metric.sum += latencyMs;

    for (const bucket of metric.buckets) {
      if (latencyMs <= bucket.le) {
        bucket.count += 1;
      }
    }
  }

  setActiveUsers(count: number): void {
    const labels: LabelPair[] = [];
    const key = this.key('active_users', labels);

    if (!this.gaugeKeys.has(key)) {
      this.gaugeKeys.add(key);
      this.gauges.set(key, {
        name: 'active_users',
        help: 'Current number of active users',
        labels,
        value: 0,
      });
    }

    this.gauges.get(key)!.value = count;
  }

  incrementTypingSessions(count: number = 1): void {
    const labels: LabelPair[] = [];
    const key = this.key('typing_sessions_total', labels);

    if (!this.counterKeys.has(key)) {
      this.counterKeys.add(key);
      this.counters.set(key, {
        name: 'typing_sessions_total',
        help: 'Total number of typing sessions started',
        labels,
        value: 0,
      });
    }

    this.counters.get(key)!.value += count;
  }

  getMetrics(): string {
    const lines: string[] = [];

    // Counters
    for (const metric of this.counters.values()) {
      lines.push(`# HELP ${metric.name} ${metric.help}`);
      lines.push(`# TYPE ${metric.name} counter`);
      lines.push(`${metric.name}${this.labelsToString(metric.labels)} ${metric.value}`);
      lines.push('');
    }

    // Histograms
    for (const metric of this.histograms.values()) {
      lines.push(`# HELP ${metric.name} ${metric.help}`);
      lines.push(`# TYPE ${metric.name} histogram`);

      const labelsStr = this.labelsToString(metric.labels);

      for (const bucket of metric.buckets) {
        const bucketLabels = labelsStr
          ? `{${metric.labels.map((l) => `${l.name}="${this.escapeLabel(l.value)}"`).join(',')},le="${bucket.le}"}`
          : `{le="${bucket.le}"}`;
        lines.push(`${metric.name}_bucket${bucketLabels} ${bucket.count}`);
      }

      lines.push(`${metric.name}_sum${labelsStr} ${metric.sum}`);
      lines.push(`${metric.name}_count${labelsStr} ${metric.count}`);
      lines.push('');
    }

    // Gauges
    for (const metric of this.gauges.values()) {
      lines.push(`# HELP ${metric.name} ${metric.help}`);
      lines.push(`# TYPE ${metric.name} gauge`);
      lines.push(`${metric.name}${this.labelsToString(metric.labels)} ${metric.value}`);
      lines.push('');
    }

    return lines.join('\n');
  }

  reset(): void {
    this.counters.clear();
    this.histograms.clear();
    this.gauges.clear();
    this.counterKeys.clear();
    this.histogramKeys.clear();
    this.gaugeKeys.clear();
  }
}

let globalMetricsService: MetricsService | null = null;

export function getMetricsService(): MetricsService {
  if (!globalMetricsService) {
    globalMetricsService = new MetricsService();
  }
  return globalMetricsService;
}
