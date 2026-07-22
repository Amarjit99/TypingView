import { Controller, Get, Post, Put, Patch, Delete, Body, Param, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { StoriesService } from './stories.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Public } from '../../common/decorators/public.decorator';

@ApiTags('Stories')
@Controller('stories')
export class StoriesController {
  constructor(private readonly storiesService: StoriesService) {}

  @Post()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create a new story' })
  create(@Body() input: any) {
    return this.storiesService.create(input);
  }

  @Get()
  @Public()
  @ApiOperation({ summary: 'Get all published stories' })
  findAll(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('genre') genre?: string,
    @Query('difficulty') difficulty?: string,
    @Query('search') search?: string,
  ) {
    return this.storiesService.findAll({
      page: page ? parseInt(page, 10) : undefined,
      limit: limit ? parseInt(limit, 10) : undefined,
      genre,
      difficulty,
      search,
    });
  }

  @Get(':id')
  @Public()
  @ApiOperation({ summary: 'Get story by ID' })
  findById(@Param('id') id: string) {
    return this.storiesService.findById(id);
  }

  @Put(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update story' })
  update(@Param('id') id: string, @Body() input: any) {
    return this.storiesService.update(id, input);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Soft delete story' })
  remove(@Param('id') id: string) {
    return this.storiesService.remove(id);
  }

  @Post(':storyId/chapters')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Add chapter to story' })
  addChapter(@Param('storyId') storyId: string, @Body() input: any) {
    return this.storiesService.addChapter(storyId, input);
  }

  @Get(':storyId/chapters')
  @Public()
  @ApiOperation({ summary: 'Get all chapters in a story' })
  getChapters(@Param('storyId') storyId: string) {
    return this.storiesService.getChapters(storyId);
  }

  @Get(':storyId/chapters/:chapterId')
  @Public()
  @ApiOperation({ summary: 'Get a specific chapter' })
  getChapter(@Param('storyId') storyId: string, @Param('chapterId') chapterId: string) {
    return this.storiesService.getChapter(storyId, chapterId);
  }

  @Post(':storyId/start')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Start reading a story' })
  startProgress(@CurrentUser('id') userId: string, @Param('storyId') storyId: string) {
    return this.storiesService.startProgress(userId, storyId);
  }

  @Get(':storyId/progress')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get story progress for current user' })
  getProgress(@CurrentUser('id') userId: string, @Param('storyId') storyId: string) {
    return this.storiesService.getProgress(userId, storyId);
  }

  @Get('me/progress')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get all story progress for current user' })
  getUserProgress(@CurrentUser('id') userId: string) {
    return this.storiesService.getUserProgress(userId);
  }

  @Patch(':storyId/progress')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update chapter progress for a story' })
  updateChapterProgress(
    @CurrentUser('id') userId: string,
    @Param('storyId') storyId: string,
    @Body() body: { chapterNumber: number; wpm: number; accuracy: number; timeSeconds: number },
  ) {
    return this.storiesService.updateChapterProgress(userId, storyId, body);
  }
}
