import { Injectable, Logger } from '@nestjs/common';
import { Counter, Gauge, Histogram } from 'prom-client';
import { InjectMetric } from '@willsoto/nestjs-prometheus';

@Injectable()
export class MetricsService {
  private readonly logger = new Logger(MetricsService.name);

  constructor(
    @InjectMetric('typequest_typing_sessions_total')
    private readonly typingSessionsCounter: Counter<string>,
    @InjectMetric('typequest_active_users')
    private readonly activeUsersGauge: Gauge<string>,
    @InjectMetric('typequest_arena_matches_total')
    private readonly arenaMatchesCounter: Counter<string>,
    @InjectMetric('typequest_api_requests_total')
    private readonly apiRequestsCounter: Counter<string>,
    @InjectMetric('typequest_api_duration_seconds')
    private readonly apiDurationHistogram: Histogram<string>,
    @InjectMetric('typequest_ws_connections_active')
    private readonly wsConnectionsGauge: Gauge<string>,
    @InjectMetric('typequest_gold_earned_total')
    private readonly goldEarnedCounter: Counter<string>,
    @InjectMetric('typequest_games_completed_total')
    private readonly gamesCompletedCounter: Counter<string>,
  ) {}

  incrementTypingSession(gameType: string): void {
    this.typingSessionsCounter.inc({ game_type: gameType });
  }

  setActiveUsers(count: number): void {
    this.activeUsersGauge.set(count);
  }

  incrementActiveUsers(): void {
    this.activeUsersGauge.inc();
  }

  decrementActiveUsers(): void {
    this.activeUsersGauge.dec();
  }

  incrementArenaMatch(mode: string): void {
    this.arenaMatchesCounter.inc({ mode });
  }

  incrementApiRequest(method: string, path: string, status: number): void {
    this.apiRequestsCounter.inc({ method, path, status: String(status) });
  }

  observeApiDuration(method: string, path: string, status: number, seconds: number): void {
    this.apiDurationHistogram.observe({ method, path, status: String(status) }, seconds);
  }

  incrementWsConnection(): void {
    this.wsConnectionsGauge.inc();
  }

  decrementWsConnection(): void {
    this.wsConnectionsGauge.dec();
  }

  setWsConnections(count: number): void {
    this.wsConnectionsGauge.set(count);
  }

  incrementGoldEarned(amount: number, source: string): void {
    this.goldEarnedCounter.inc({ source }, amount);
  }

  incrementGamesCompleted(gameType: string): void {
    this.gamesCompletedCounter.inc({ game_type: gameType });
  }
}
