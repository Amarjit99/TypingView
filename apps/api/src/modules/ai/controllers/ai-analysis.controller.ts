import { Controller, Get, Post, Body, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { AiAnalysisService } from '../services/ai-analysis.service';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';

@ApiTags('AI Analysis')
@Controller('ai/analysis')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class AiAnalysisController {
  constructor(private readonly aiAnalysisService: AiAnalysisService) {}

  @Get('weak-keys')
  @ApiOperation({ summary: 'Get weak keys and finger analysis' })
  getWeakKeys(@CurrentUser('id') userId: string) {
    return this.aiAnalysisService.analyzeWeakKeys(userId);
  }

  @Get('drills')
  @ApiOperation({ summary: 'Generate practice drills' })
  getDrills(@CurrentUser('id') userId: string) {
    return this.aiAnalysisService.generateDrills(userId);
  }

  @Get('tips')
  @ApiOperation({ summary: 'Get personalized tips' })
  getTips(@CurrentUser('id') userId: string) {
    return this.aiAnalysisService.getPersonalizedTips(userId);
  }

  @Post('feedback')
  @ApiOperation({ summary: 'Submit feedback on AI suggestion' })
  submitFeedback(
    @CurrentUser('id') userId: string,
    @Body('suggestionId') suggestionId: string,
    @Body('rating') rating: number,
    @Body('comment') comment?: string,
  ) {
    return { message: 'Feedback received', userId, suggestionId, rating };
  }
}
