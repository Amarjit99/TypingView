import { Controller, Get, Post, Put, Delete, Body, Param, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { OrganizationsService } from './organizations.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Public } from '../../common/decorators/public.decorator';
import { UserRole } from '@typingmaster/types';

@ApiTags('Organizations')
@Controller('organizations')
export class OrganizationsController {
  constructor(private readonly organizationsService: OrganizationsService) {}

  @Post()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create an organization' })
  create(
    @CurrentUser('id') userId: string,
    @Body('name') name: string,
    @Body('slug') slug: string,
    @Body('description') description: string,
    @Body('domain') domain?: string,
    @Body('logoUrl') logoUrl?: string,
    @Body('website') website?: string,
    @Body('industry') industry?: string,
    @Body('size') size?: string,
  ) {
    return this.organizationsService.create({ name, slug, description, domain, logoUrl, website, industry, size }, userId);
  }

  @Get()
  @Public()
  @ApiOperation({ summary: 'List organizations' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'search', required: false, type: String })
  findAll(@Query('page') page?: string, @Query('limit') limit?: string, @Query('search') search?: string) {
    return this.organizationsService.findAll(page ? +page : 1, limit ? +limit : 20, search);
  }

  @Get('my')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get my organizations' })
  getMyOrganizations(@CurrentUser('id') userId: string) {
    return this.organizationsService.getMyOrganizations(userId);
  }

  @Get(':slug')
  @Public()
  @ApiOperation({ summary: 'Get organization by slug' })
  findBySlug(@Param('slug') slug: string) {
    return this.organizationsService.findBySlug(slug);
  }

  @Put(':orgId')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update organization' })
  update(
    @Param('orgId') orgId: string,
    @CurrentUser('id') userId: string,
    @Body() data: { name?: string; description?: string; domain?: string; logoUrl?: string; website?: string; industry?: string; size?: string },
  ) {
    return this.organizationsService.update(orgId, userId, data);
  }

  @Delete(':orgId')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Delete organization' })
  delete(@Param('orgId') orgId: string, @CurrentUser('id') userId: string) {
    return this.organizationsService.delete(orgId, userId);
  }

  @Post(':orgId/invite')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Invite a member' })
  inviteMember(
    @Param('orgId') orgId: string,
    @CurrentUser('id') userId: string,
    @Body('email') email: string,
    @Body('role') role: 'TEACHER' | 'STUDENT',
  ) {
    return this.organizationsService.inviteMember(orgId, userId, email, role);
  }

  @Post(':orgId/accept')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Accept invitation' })
  acceptInvitation(@Param('orgId') orgId: string, @CurrentUser('id') userId: string) {
    return this.organizationsService.acceptInvitation(orgId, userId);
  }

  @Post(':orgId/reject')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Reject invitation' })
  rejectInvitation(@Param('orgId') orgId: string, @CurrentUser('id') userId: string) {
    return this.organizationsService.rejectInvitation(orgId, userId);
  }

  @Delete(':orgId/members/:memberId')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Remove a member' })
  removeMember(@Param('orgId') orgId: string, @CurrentUser('id') userId: string, @Param('memberId') memberId: string) {
    return this.organizationsService.removeMember(orgId, userId, memberId);
  }

  @Put(':orgId/members/:memberId/role')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update member role' })
  updateMemberRole(
    @Param('orgId') orgId: string,
    @CurrentUser('id') userId: string,
    @Param('memberId') memberId: string,
    @Body('role') role: 'ADMIN' | 'TEACHER' | 'STUDENT',
  ) {
    return this.organizationsService.updateMemberRole(orgId, userId, memberId, role);
  }

  @Get(':orgId/dashboard')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get teacher dashboard' })
  getTeacherDashboard(@Param('orgId') orgId: string, @CurrentUser('id') userId: string) {
    return this.organizationsService.getTeacherDashboard(orgId, userId);
  }
}
