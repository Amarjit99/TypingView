import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { AdminAnalyticsService } from '../services/admin-analytics.service';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../../common/guards/roles.guard';
import { Roles } from '../../../common/decorators/roles.decorator';
import { UserRole } from '@typingmaster/types';

@ApiTags('Admin Analytics')
@Controller('admin/analytics')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
export class AdminAnalyticsController {
  constructor(private readonly analyticsService: AdminAnalyticsService) {}

  @Get('overview')
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiOperation({ summary: 'Dashboard overview stats' })
  getOverview() {
    return this.analyticsService.getDashboardOverview();
  }

  @Get('daily')
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiOperation({ summary: 'Daily sessions and performance stats' })
  @ApiQuery({ name: 'days', required: false, type: Number })
  getDailyStats(@Query('days') days?: string) {
    return this.analyticsService.getDailyStats(days ? +days : 30);
  }

  @Get('growth')
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiOperation({ summary: 'User growth over time' })
  @ApiQuery({ name: 'days', required: false, type: Number })
  getUserGrowth(@Query('days') days?: string) {
    return this.analyticsService.getUserGrowth(days ? +days : 30);
  }

  @Get('game-modes')
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiOperation({ summary: 'Game mode distribution' })
  getGameModes() {
    return this.analyticsService.getGameModeStats();
  }

  @Get('top-users')
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiOperation({ summary: 'Top users by XP' })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  getTopUsers(@Query('limit') limit?: string) {
    return this.analyticsService.getTopUsers(limit ? +limit : 10);
  }

  @Get('revenue')
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiOperation({ summary: 'Monthly revenue stats' })
  @ApiQuery({ name: 'months', required: false, type: Number })
  getRevenue(@Query('months') months?: string) {
    return this.analyticsService.getRevenueStats(months ? +months : 6);
  }

  @Get('health')
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiOperation({ summary: 'System health check' })
  getHealth() {
    return this.analyticsService.getSystemHealth();
  }
}
