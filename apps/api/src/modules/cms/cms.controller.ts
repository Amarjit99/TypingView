import { Controller, Get, Post, Put, Patch, Delete, Body, Param, Query, UseGuards, HttpCode, HttpStatus } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { CmsService } from './cms.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Public } from '../../common/decorators/public.decorator';

@ApiTags('CMS')
@Controller('cms')
export class CmsController {
  constructor(private readonly cmsService: CmsService) {}

  @Post('pages')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create a content page' })
  @HttpCode(HttpStatus.CREATED)
  createPage(@CurrentUser('id') userId: string, @Body() input: any) {
    return this.cmsService.createPage({ ...input, authorId: userId });
  }

  @Get('pages')
  @Public()
  @ApiOperation({ summary: 'Get all content pages' })
  getPages(@Query('page') page?: string, @Query('limit') limit?: string) {
    return this.cmsService.getPages(page ? +page : 1, limit ? +limit : 20);
  }

  @Get('pages/slug/:slug')
  @Public()
  @ApiOperation({ summary: 'Get page by slug' })
  getPageBySlug(@Param('slug') slug: string) {
    return this.cmsService.getPageBySlug(slug);
  }

  @Get('pages/:id')
  @Public()
  @ApiOperation({ summary: 'Get page by ID' })
  getPageById(@Param('id') id: string) {
    return this.cmsService.getPageById(id);
  }

  @Put('pages/:id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update a content page' })
  updatePage(@Param('id') id: string, @Body() input: any) {
    return this.cmsService.updatePage(id, input);
  }

  @Delete('pages/:id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Delete a content page' })
  deletePage(@Param('id') id: string) {
    return this.cmsService.deletePage(id);
  }

  @Get('settings')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get all system settings' })
  getSettings() {
    return this.cmsService.getSystemSettings();
  }

  @Get('settings/:key')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get a system setting by key' })
  getSetting(@Param('key') key: string) {
    return this.cmsService.getSetting(key);
  }

  @Put('settings/:key')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update a system setting' })
  updateSetting(@Param('key') key: string, @Body('value') value: string) {
    return this.cmsService.updateSetting(key, value);
  }

  @Post('settings')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create a system setting' })
  @HttpCode(HttpStatus.CREATED)
  createSetting(@Body() input: any) {
    return this.cmsService.createSetting(input);
  }

  @Get('feature-flags')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get all feature flags' })
  getFeatureFlags() {
    return this.cmsService.getFeatureFlags();
  }

  @Patch('feature-flags/:key')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Toggle a feature flag' })
  toggleFeatureFlag(@Param('key') key: string, @Body('enabled') enabled: boolean) {
    return this.cmsService.toggleFeatureFlag(key, enabled);
  }
}
