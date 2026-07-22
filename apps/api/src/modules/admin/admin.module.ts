import { Module } from '@nestjs/common';
import { AdminController } from './admin.controller';
import { AdminAnalyticsController } from './controllers/admin-analytics.controller';
import { AdminService } from './admin.service';
import { AdminAnalyticsService } from './services/admin-analytics.service';
import { GameAdminService } from './services/game-admin.service';

@Module({
  controllers: [AdminController, AdminAnalyticsController],
  providers: [AdminService, AdminAnalyticsService, GameAdminService],
  exports: [AdminService, AdminAnalyticsService, GameAdminService],
})
export class AdminModule {}
