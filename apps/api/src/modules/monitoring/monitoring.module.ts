import { Module } from '@nestjs/common';
import { PrometheusController } from './prometheus.controller';
import { MetricsService } from './metrics.service';
import { PrometheusModule } from '@willsoto/nestjs-prometheus';
import { makeCounterProvider, makeGaugeProvider, makeHistogramProvider } from '@willsoto/nestjs-prometheus';

const metricProviders = [
  makeCounterProvider({
    name: 'typequest_typing_sessions_total',
    help: 'Total number of typing sessions completed',
    labelNames: ['game_type'],
  }),
  makeGaugeProvider({
    name: 'typequest_active_users',
    help: 'Number of currently active users',
  }),
  makeCounterProvider({
    name: 'typequest_arena_matches_total',
    help: 'Total number of arena matches played',
    labelNames: ['mode'],
  }),
  makeCounterProvider({
    name: 'typequest_api_requests_total',
    help: 'Total number of API requests',
    labelNames: ['method', 'path', 'status'],
  }),
  makeHistogramProvider({
    name: 'typequest_api_duration_seconds',
    help: 'API request duration in seconds',
    labelNames: ['method', 'path', 'status'],
    buckets: [0.01, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5, 10],
  }),
  makeGaugeProvider({
    name: 'typequest_ws_connections_active',
    help: 'Number of active WebSocket connections',
  }),
  makeCounterProvider({
    name: 'typequest_gold_earned_total',
    help: 'Total gold earned through various sources',
    labelNames: ['source'],
  }),
  makeCounterProvider({
    name: 'typequest_games_completed_total',
    help: 'Total number of games completed by type',
    labelNames: ['game_type'],
  }),
];

@Module({
  imports: [
    PrometheusModule.register({
      path: '/metrics',
      defaultMetrics: {
        enabled: true,
      },
    }),
  ],
  controllers: [PrometheusController],
  providers: [MetricsService, ...metricProviders],
  exports: [MetricsService],
})
export class MonitoringModule {}
