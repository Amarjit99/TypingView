import { Controller, Get, Post, Body, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { AiService } from './ai.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { AILessonGeneratorRequest } from '@typingmaster/types';

@ApiTags('AI')
@Controller('ai')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class AiController {
  constructor(private readonly aiService: AiService) {}

  @Get('coach/session')
  @ApiOperation({ summary: 'Get or create AI coach session' })
  getCoachSession(@CurrentUser('id') userId: string) {
    return this.aiService.getCoachSession(userId);
  }

  @Post('coach/message')
  @ApiOperation({ summary: 'Send message to AI coach' })
  sendMessage(
    @CurrentUser('id') userId: string,
    @Body('message') message: string,
  ) {
    return this.aiService.sendMessage(userId, message);
  }

  @Post('generate-lesson')
  @ApiOperation({ summary: 'Generate AI custom lesson' })
  generateLesson(
    @CurrentUser('id') _userId: string,
    @Body() request: AILessonGeneratorRequest,
  ) {
    return this.aiService.generateLesson(request);
  }

  @Get('recommendations')
  @ApiOperation({ summary: 'Get personalized AI recommendations' })
  getRecommendations(@CurrentUser('id') userId: string) {
    return this.aiService.getRecommendations(userId);
  }

  @Get('roadmap')
  @ApiOperation({ summary: 'Get personalized learning roadmap' })
  getPersonalizedRoadmap(@CurrentUser('id') userId: string) {
    return this.aiService.getPersonalizedRoadmap(userId);
  }

  @Get('weakness-analysis')
  @ApiOperation({ summary: 'Get weakness analysis from typing history' })
  getWeaknessAnalysis(@CurrentUser('id') userId: string) {
    return this.aiService.getWeaknessAnalysis(userId);
  }

  @Get('progress-prediction')
  @ApiOperation({ summary: 'Get AI progress prediction' })
  getProgressPrediction(@CurrentUser('id') userId: string) {
    return this.aiService.getProgressPrediction(userId);
  }

  @Get('daily-plan')
  @ApiOperation({ summary: 'Get daily practice plan' })
  getDailyPlan(@CurrentUser('id') userId: string) {
    return this.aiService.getDailyPlan(userId);
  }
}
