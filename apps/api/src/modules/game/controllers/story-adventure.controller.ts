import { Controller, Get, Post, Param, Body, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { StoryAdventureService } from '../services/story-adventure.service';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';

@ApiTags('Story Adventure')
@Controller('adventure')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class StoryAdventureController {
  constructor(private readonly storyAdventureService: StoryAdventureService) {}

  @Get('map')
  @ApiOperation({ summary: 'Get adventure map with story tree and progress' })
  getAdventureMap(@CurrentUser('id') userId: string) {
    return this.storyAdventureService.getAdventureMap(userId);
  }

  @Get('stories/:id')
  @ApiOperation({ summary: 'Get story details with chapters and progress' })
  getStoryChapters(@Param('id') id: string, @CurrentUser('id') userId: string) {
    return this.storyAdventureService.getStoryChapters(id, userId);
  }

  @Post('chapters/:id/submit')
  @ApiOperation({ summary: 'Submit chapter typing result' })
  submitChapter(
    @CurrentUser('id') userId: string,
    @Param('id') chapterId: string,
    @Body() data: { wpm: number; accuracy: number; completed: boolean },
  ) {
    return this.storyAdventureService.submitChapterResult(userId, chapterId, data.wpm, data.accuracy, data.completed);
  }
}
