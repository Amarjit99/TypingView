import { Controller, Get, Post, Put, Delete, Param, Body, UseGuards, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { StoryCreatorService } from '../services/story-creator.service';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';

@ApiTags('Story Creator')
@Controller('game/stories')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class StoryCreatorController {
  constructor(private readonly storyCreatorService: StoryCreatorService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new user story' })
  createStory(
    @CurrentUser('id') userId: string,
    @Body() data: { title: string; description: string; genre?: string; difficulty?: string; content: string; tags?: string[]; wpmGoal?: number; accuracyGoal?: number },
  ) {
    return this.storyCreatorService.createStory(userId, data);
  }

  @Get('mine')
  @ApiOperation({ summary: 'Get my stories' })
  getMyStories(@CurrentUser('id') userId: string) {
    return this.storyCreatorService.getMyStories(userId);
  }

  @Get('published')
  @ApiOperation({ summary: 'Browse published stories' })
  getPublishedStories(
    @Query('genre') genre?: string,
    @Query('difficulty') difficulty?: string,
    @Query('sort') sort?: 'newest' | 'popular' | 'top_rated',
    @Query('page') page?: number,
    @Query('limit') limit?: number,
    @Query('search') search?: string,
  ) {
    return this.storyCreatorService.getPublishedStories({ genre, difficulty, sort, page: page ? +page : 1, limit: limit ? +limit : 12, search });
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get story detail' })
  getStoryDetail(@Param('id') id: string) {
    return this.storyCreatorService.getStoryDetail(id);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update own story' })
  updateStory(
    @CurrentUser('id') userId: string,
    @Param('id') id: string,
    @Body() data: { title?: string; description?: string; genre?: string; difficulty?: string; content?: string; tags?: string[]; wpmGoal?: number; accuracyGoal?: number },
  ) {
    return this.storyCreatorService.updateStory(userId, id, data);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete own story' })
  deleteStory(@CurrentUser('id') userId: string, @Param('id') id: string) {
    return this.storyCreatorService.deleteStory(userId, id);
  }

  @Post(':id/publish')
  @ApiOperation({ summary: 'Publish a story' })
  publishStory(@CurrentUser('id') userId: string, @Param('id') id: string) {
    return this.storyCreatorService.publishStory(userId, id);
  }

  @Post(':id/like')
  @ApiOperation({ summary: 'Toggle like on a story' })
  likeStory(@CurrentUser('id') userId: string, @Param('id') id: string) {
    return this.storyCreatorService.likeStory(userId, id);
  }

  @Post(':id/rate')
  @ApiOperation({ summary: 'Rate a story' })
  rateStory(
    @CurrentUser('id') userId: string,
    @Param('id') id: string,
    @Body() data: { rating: number },
  ) {
    return this.storyCreatorService.rateStory(userId, id, data.rating);
  }

  @Post(':id/comments')
  @ApiOperation({ summary: 'Add a comment to a story' })
  addComment(
    @CurrentUser('id') userId: string,
    @Param('id') id: string,
    @Body() data: { content: string },
  ) {
    return this.storyCreatorService.addComment(userId, id, data.content);
  }

  @Post(':id/plays')
  @ApiOperation({ summary: 'Increment play count' })
  incrementPlays(@Param('id') id: string) {
    return this.storyCreatorService.incrementPlays(id);
  }
}
