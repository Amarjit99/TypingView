import { Controller, Get, Post, Body, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { TypingService } from './typing.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { SubmitTypingResultInput } from '@typingmaster/validation';
import { LessonType, Difficulty } from '@typingmaster/types';

@ApiTags('Typing')
@Controller('typing')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class TypingController {
  constructor(private readonly typingService: TypingService) {}

  @Post('results')
  @ApiOperation({ summary: 'Submit a typing test result' })
  submitResult(@CurrentUser('id') userId: string, @Body() input: SubmitTypingResultInput) {
    return this.typingService.submitResult(userId, input);
  }

  @Get('results')
  @ApiOperation({ summary: 'Get typing test history' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'lessonType', required: false, enum: LessonType })
  @ApiQuery({ name: 'difficulty', required: false, enum: Difficulty })
  @ApiQuery({ name: 'startDate', required: false, type: String })
  @ApiQuery({ name: 'endDate', required: false, type: String })
  @ApiQuery({ name: 'sort', required: false, type: String })
  @ApiQuery({ name: 'order', required: false, enum: ['asc', 'desc'] })
  getHistory(
    @CurrentUser('id') userId: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('lessonType') lessonType?: LessonType,
    @Query('difficulty') difficulty?: Difficulty,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
    @Query('sort') sort?: string,
    @Query('order') order?: 'asc' | 'desc',
  ) {
    return this.typingService.getHistory(userId, {
      page: page ? parseInt(page, 10) : undefined,
      limit: limit ? parseInt(limit, 10) : undefined,
      lessonType,
      difficulty,
      startDate,
      endDate,
      sort,
      order,
    });
  }

  @Get('stats')
  @ApiOperation({ summary: 'Get overall typing statistics' })
  getStats(@CurrentUser('id') userId: string) {
    return this.typingService.getStats(userId);
  }

  @Get('text')
  @ApiOperation({ summary: 'Get typing text by type and difficulty' })
  @ApiQuery({ name: 'type', required: false, enum: LessonType })
  @ApiQuery({ name: 'difficulty', required: false, enum: Difficulty })
  @ApiQuery({ name: 'language', required: false, type: String })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  getTypingText(
    @Query('type') type?: LessonType,
    @Query('difficulty') difficulty?: Difficulty,
    @Query('language') language?: string,
    @Query('limit') limit?: string,
  ) {
    return this.typingService.getTypingText({
      type,
      difficulty,
      language,
      limit: limit ? parseInt(limit, 10) : undefined,
    });
  }

  @Get('weak-keys')
  @ApiOperation({ summary: 'Get weak keys analysis' })
  getWeakKeys(@CurrentUser('id') userId: string) {
    return this.typingService.getWeakKeys(userId);
  }

  @Get('weak-fingers')
  @ApiOperation({ summary: 'Get weak fingers analysis' })
  getWeakFingers(@CurrentUser('id') userId: string) {
    return this.typingService.getWeakFingers(userId);
  }
}
