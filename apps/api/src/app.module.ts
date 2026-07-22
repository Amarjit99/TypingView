import { Module, NestModule, MiddlewareConsumer } from '@nestjs/common';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ThrottlerModule } from '@nestjs/throttler';
import { BullModule } from '@nestjs/bullmq';
import { CacheModule } from '@nestjs/cache-manager';
import { ScheduleModule } from '@nestjs/schedule';
import { GraphQLModule } from '@nestjs/graphql';
import { ApolloDriver, ApolloDriverConfig } from '@nestjs/apollo';
import * as redisStore from 'cache-manager-ioredis';
import { PrismaModule } from './common/modules/prisma.module';
import { AuthModule } from './modules/auth/auth.module';
import { UploadsModule } from './modules/uploads/uploads.module';
import { UsersModule } from './modules/users/users.module';
import { TypingModule } from './modules/typing/typing.module';
import { CoursesModule } from './modules/courses/courses.module';
import { LessonsModule } from './modules/lessons/lessons.module';
import { StoriesModule } from './modules/stories/stories.module';
import { MultiplayerModule } from './modules/multiplayer/multiplayer.module';
import { AiModule } from './modules/ai/ai.module';
import { AchievementsModule } from './modules/achievements/achievements.module';
import { LeaderboardModule } from './modules/leaderboard/leaderboard.module';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { SubscriptionsModule } from './modules/subscriptions/subscriptions.module';
import { CertificatesModule } from './modules/certificates/certificates.module';
import { HealthModule } from './modules/health/health.module';
import { ChatModule } from './modules/chat/chat.module';
import { OrganizationsModule } from './modules/organizations/organizations.module';
import { AdminModule } from './modules/admin/admin.module';
import { AnalyticsModule } from './modules/analytics/analytics.module';
import { MonitoringModule } from './modules/monitoring/monitoring.module';
import { MetricsInterceptor } from './modules/monitoring/metrics.interceptor';
import { ChallengesModule } from './modules/challenges/challenges.module';
import { PaymentsModule } from './modules/payments/payments.module';
import { SearchModule } from './modules/search/search.module';
import { AuditModule } from './modules/audit/audit.module';
import { CmsModule } from './modules/cms/cms.module';
import { ContentModule } from './modules/content/content.module';
import { MissionsModule } from './modules/missions/missions.module';
import { RewardsModule } from './modules/rewards/rewards.module';
import { GameModule } from './modules/game/game.module';
import { EventsModule } from './modules/events/events.module';
import { SupportModule } from './modules/support/support.module';
import { PublicApiModule } from './modules/public-api/public-api.module';
import { ChatGateway } from './gateways/chat.gateway';
import { TypingGateway } from './gateways/typing.gateway';
import { NotificationGateway } from './gateways/notification.gateway';
import { ApiKeyMiddleware } from './common/middleware/api-key.middleware';
import { config } from './config/app.config';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, load: [() => config] }),
    ThrottlerModule.forRoot([{ ttl: config.rateLimit.ttl * 1000, limit: config.rateLimit.limit }]),
    BullModule.forRoot({
      connection: { url: config.redis.url, password: config.redis.password },
      defaultJobOptions: { attempts: 3, backoff: { type: 'exponential', delay: 1000 } },
    }),
    CacheModule.registerAsync({
      isGlobal: true,
      useFactory: (configService: ConfigService) => ({
        store: redisStore as any,
        host: configService.get('redis.host', 'localhost'),
        port: configService.get('redis.port', 6379),
        password: configService.get('redis.password'),
        ttl: configService.get('cache.ttl', 60),
        max: 1000,
      }),
      inject: [ConfigService],
    }),
    ScheduleModule.forRoot(),
    GraphQLModule.forRoot<ApolloDriverConfig>({
      driver: ApolloDriver,
      autoSchemaFile: 'schema.gql',
      playground: config.nodeEnv !== 'production',
      context: ({ req, res }) => ({ req, res }),
      cors: { origin: config.cors.origins, credentials: true },
    }),
    PrismaModule,
    UploadsModule,
    AuthModule,
    UsersModule,
    TypingModule,
    CoursesModule,
    LessonsModule,
    StoriesModule,
    MultiplayerModule,
    AiModule,
    AchievementsModule,
    LeaderboardModule,
    NotificationsModule,
    SubscriptionsModule,
    CertificatesModule,
    HealthModule,
    ChatModule,
    OrganizationsModule,
    AdminModule,
    AnalyticsModule,
    MonitoringModule,
    ChallengesModule,
    PaymentsModule,
    SearchModule,
    AuditModule,
    CmsModule,
    ContentModule,
    MissionsModule,
    RewardsModule,
    GameModule,
    EventsModule,
    SupportModule,
    PublicApiModule,
  ],
  providers: [
    ChatGateway,
    TypingGateway,
    NotificationGateway,
    {
      provide: 'APP_INTERCEPTOR',
      useClass: MetricsInterceptor,
    },
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer
      .apply(ApiKeyMiddleware)
      .forRoutes('discord');
  }
}
