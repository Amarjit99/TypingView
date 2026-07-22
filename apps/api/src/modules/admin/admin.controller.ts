import { Controller, Get, Put, Post, Delete, Body, Param, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { AdminService } from './admin.service';
import { GameAdminService } from './services/game-admin.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { UserRole } from '@typingmaster/types';

@ApiTags('Admin')
@Controller('admin')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
export class AdminController {
  constructor(
    private readonly adminService: AdminService,
    private readonly gameAdminService: GameAdminService,
  ) {}

  @Get('dashboard')
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiOperation({ summary: 'Get dashboard statistics' })
  getDashboardStats() {
    return this.adminService.getDashboardStats();
  }

  @Get('users')
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiOperation({ summary: 'List all users' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'search', required: false, type: String })
  @ApiQuery({ name: 'role', required: false, enum: UserRole })
  listUsers(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('search') search?: string,
    @Query('role') role?: UserRole,
  ) {
    return this.adminService.listUsers(page ? +page : 1, limit ? +limit : 20, search, role);
  }

  @Get('users/:userId')
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiOperation({ summary: 'Get user details' })
  getUserDetail(@Param('userId') userId: string) {
    return this.adminService.getUserDetail(userId);
  }

  @Put('users/:userId/role')
  @Roles(UserRole.SUPER_ADMIN)
  @ApiOperation({ summary: 'Update user role' })
  updateUserRole(@Param('userId') userId: string, @Body('role') role: UserRole) {
    return this.adminService.updateUserRole(userId, role);
  }

  @Post('users/:userId/ban')
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiOperation({ summary: 'Ban a user' })
  banUser(@Param('userId') userId: string, @Body('reason') reason?: string) {
    return this.adminService.banUser(userId, reason);
  }

  @Delete('users/:userId')
  @Roles(UserRole.SUPER_ADMIN)
  @ApiOperation({ summary: 'Delete a user' })
  deleteUser(@Param('userId') userId: string) {
    return this.adminService.deleteUser(userId);
  }

  @Get('settings')
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiOperation({ summary: 'Get system settings' })
  @ApiQuery({ name: 'category', required: false, type: String })
  getSystemSettings(@Query('category') category?: string) {
    return this.adminService.getSystemSettings(category);
  }

  @Put('settings/:key')
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiOperation({ summary: 'Update system setting' })
  updateSystemSetting(@Param('key') key: string, @Body('value') value: string) {
    return this.adminService.updateSystemSetting(key, value);
  }

  @Post('settings')
  @Roles(UserRole.SUPER_ADMIN)
  @ApiOperation({ summary: 'Create system setting' })
  createSystemSetting(
    @Body('key') key: string,
    @Body('value') value: string,
    @Body('type') type: string,
    @Body('category') category: string,
  ) {
    return this.adminService.createSystemSetting(key, value, type, category);
  }

  @Delete('settings/:key')
  @Roles(UserRole.SUPER_ADMIN)
  @ApiOperation({ summary: 'Delete system setting' })
  deleteSystemSetting(@Param('key') key: string) {
    return this.adminService.deleteSystemSetting(key);
  }

  @Get('feature-flags')
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiOperation({ summary: 'List feature flags' })
  getFeatureFlags() {
    return this.adminService.getFeatureFlags();
  }

  @Put('feature-flags/:flagId')
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiOperation({ summary: 'Toggle feature flag' })
  updateFeatureFlag(@Param('flagId') flagId: string, @Body('enabled') enabled: boolean) {
    return this.adminService.updateFeatureFlag(flagId, enabled);
  }

  @Post('feature-flags')
  @Roles(UserRole.SUPER_ADMIN)
  @ApiOperation({ summary: 'Create feature flag' })
  createFeatureFlag(
    @Body('key') key: string,
    @Body('name') name: string,
    @Body('enabled') enabled?: boolean,
  ) {
    return this.adminService.createFeatureFlag(key, name, enabled);
  }

  @Delete('feature-flags/:flagId')
  @Roles(UserRole.SUPER_ADMIN)
  @ApiOperation({ summary: 'Delete feature flag' })
  deleteFeatureFlag(@Param('flagId') flagId: string) {
    return this.adminService.deleteFeatureFlag(flagId);
  }

  @Get('audit-logs')
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiOperation({ summary: 'View audit logs' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'action', required: false, type: String })
  @ApiQuery({ name: 'entity', required: false, type: String })
  getAuditLogs(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('action') action?: string,
    @Query('entity') entity?: string,
  ) {
    return this.adminService.getAuditLogs(page ? +page : 1, limit ? +limit : 50, action, entity);
  }

  @Get('content-pages')
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiOperation({ summary: 'List content pages' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  getContentPages(@Query('page') page?: string, @Query('limit') limit?: string) {
    return this.adminService.getContentPages(page ? +page : 1, limit ? +limit : 20);
  }

  @Get('content-pages/:slug')
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiOperation({ summary: 'Get content page by slug' })
  getContentPage(@Param('slug') slug: string) {
    return this.adminService.getContentPage(slug);
  }

  @Post('content-pages')
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiOperation({ summary: 'Create content page' })
  createContentPage(
    @Body('slug') slug: string,
    @Body('title') title: string,
    @Body('content') content: string,
    @Body('isPublished') isPublished?: boolean,
    @CurrentUser('id') authorId?: string,
  ) {
    return this.adminService.createContentPage({ slug, title, content, isPublished, authorId });
  }

  @Put('content-pages/:slug')
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiOperation({ summary: 'Update content page' })
  updateContentPage(
    @Param('slug') slug: string,
    @Body() data: { title?: string; content?: string; isPublished?: boolean },
  ) {
    return this.adminService.updateContentPage(slug, data);
  }

  @Delete('content-pages/:slug')
  @Roles(UserRole.SUPER_ADMIN)
  @ApiOperation({ summary: 'Delete content page' })
  deleteContentPage(@Param('slug') slug: string) {
    return this.adminService.deleteContentPage(slug);
  }

  // ════════════════════════════════════════════════════════════
  // GAME MANAGEMENT
  // ════════════════════════════════════════════════════════════

  // ── Bosses ─────────────────────────────────────────────────
  @Get('game/bosses')
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiOperation({ summary: 'List all bosses with stats' })
  getGameBosses() {
    return this.gameAdminService.getBosses();
  }

  @Post('game/bosses')
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiOperation({ summary: 'Create a boss' })
  createGameBoss(@Body() data: any) {
    return this.gameAdminService.createBoss(data);
  }

  @Put('game/bosses/:id')
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiOperation({ summary: 'Update a boss' })
  updateGameBoss(@Param('id') id: string, @Body() data: any) {
    return this.gameAdminService.updateBoss(id, data);
  }

  @Delete('game/bosses/:id')
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiOperation({ summary: 'Delete a boss' })
  deleteGameBoss(@Param('id') id: string) {
    return this.gameAdminService.deleteBoss(id);
  }

  // ── Power-Ups ──────────────────────────────────────────────
  @Get('game/power-ups')
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiOperation({ summary: 'List all power-ups' })
  getGamePowerUps() {
    return this.gameAdminService.getPowerUps();
  }

  @Post('game/power-ups')
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiOperation({ summary: 'Create a power-up' })
  createGamePowerUp(@Body() data: any) {
    return this.gameAdminService.createPowerUp(data);
  }

  @Put('game/power-ups/:id')
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiOperation({ summary: 'Update a power-up' })
  updateGamePowerUp(@Param('id') id: string, @Body() data: any) {
    return this.gameAdminService.updatePowerUp(id, data);
  }

  @Delete('game/power-ups/:id')
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiOperation({ summary: 'Delete a power-up' })
  deleteGamePowerUp(@Param('id') id: string) {
    return this.gameAdminService.deletePowerUp(id);
  }

  // ── Skins ──────────────────────────────────────────────────
  @Get('game/skins')
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiOperation({ summary: 'List all skins' })
  getGameSkins() {
    return this.gameAdminService.getSkins();
  }

  @Post('game/skins')
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiOperation({ summary: 'Create a skin' })
  createGameSkin(@Body() data: any) {
    return this.gameAdminService.createSkin(data);
  }

  @Put('game/skins/:id')
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiOperation({ summary: 'Update a skin' })
  updateGameSkin(@Param('id') id: string, @Body() data: any) {
    return this.gameAdminService.updateSkin(id, data);
  }

  @Delete('game/skins/:id')
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiOperation({ summary: 'Delete a skin' })
  deleteGameSkin(@Param('id') id: string) {
    return this.gameAdminService.deleteSkin(id);
  }

  // ── Daily Challenges ──────────────────────────────────────
  @Get('game/challenges')
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiOperation({ summary: 'List daily challenges' })
  getGameChallenges() {
    return this.gameAdminService.getChallenges();
  }

  @Put('game/challenges/:id')
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiOperation({ summary: 'Update a daily challenge' })
  updateGameChallenge(@Param('id') id: string, @Body() data: any) {
    return this.gameAdminService.updateChallenge(id, data);
  }

  // ── Events ─────────────────────────────────────────────────
  @Get('game/events')
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiOperation({ summary: 'List all events' })
  getGameEvents() {
    return this.gameAdminService.getEvents();
  }

  @Post('game/events')
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiOperation({ summary: 'Create an event' })
  createGameEvent(@Body() data: any) {
    return this.gameAdminService.createEvent(data);
  }

  @Put('game/events/:id')
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiOperation({ summary: 'Update an event' })
  updateGameEvent(@Param('id') id: string, @Body() data: any) {
    return this.gameAdminService.updateEvent(id, data);
  }

  @Delete('game/events/:id')
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiOperation({ summary: 'Delete an event' })
  deleteGameEvent(@Param('id') id: string) {
    return this.gameAdminService.deleteEvent(id);
  }

  // ── Tournaments ────────────────────────────────────────────
  @Get('game/tournaments')
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiOperation({ summary: 'List all tournaments' })
  getGameTournaments() {
    return this.gameAdminService.getTournaments();
  }

  @Put('game/tournaments/:id')
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiOperation({ summary: 'Update a tournament' })
  updateGameTournament(@Param('id') id: string, @Body() data: any) {
    return this.gameAdminService.updateTournament(id, data);
  }

  // ── Analytics ──────────────────────────────────────────────
  @Get('game/analytics')
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiOperation({ summary: 'Game analytics overview' })
  getGameAnalytics() {
    return this.gameAdminService.getGameAnalytics();
  }
}
