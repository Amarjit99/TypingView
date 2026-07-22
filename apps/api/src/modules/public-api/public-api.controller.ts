import { Controller, Get, Post, Body, Query, HttpCode, HttpStatus } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiQuery, ApiExcludeEndpoint } from '@nestjs/swagger';
import { PublicApiService } from './public-api.service';

@ApiTags('Public API')
@Controller('v1')
export class PublicApiController {
  constructor(private readonly publicApiService: PublicApiService) {}

  @Get('typing-test')
  @ApiOperation({
    summary: 'Get a random typing test text',
    description: 'Returns a random text for typing practice based on difficulty level. No authentication required.',
  })
  @ApiQuery({ name: 'difficulty', required: false, enum: ['easy', 'medium', 'hard'], description: 'Text difficulty level' })
  getTypingTest(@Query('difficulty') difficulty?: string) {
    return this.publicApiService.getTypingTest(difficulty || 'easy');
  }

  @Post('typing-result')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Submit a public typing result',
    description: 'Submit your typing test result anonymously to get performance metrics and percentile ranking.',
  })
  submitResult(
    @Body() data: { wpm: number; accuracy: number; duration: number; text: string; charsTyped?: number },
  ) {
    return this.publicApiService.submitResult(data);
  }

  @Get('stats')
  @ApiOperation({
    summary: 'Get global typing statistics',
    description: 'Returns aggregate typing statistics from all users and sessions across the platform.',
  })
  async getGlobalStats() {
    return this.publicApiService.getGlobalStats();
  }

  @Get('leaderboard')
  @ApiOperation({
    summary: 'Get public leaderboard snippet',
    description: 'Returns the top public leaderboard entries. Limited to top 100, cached for performance.',
  })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: 'Number of entries to return (max 100)' })
  async getPublicLeaderboard(@Query('limit') limit?: string) {
    return this.publicApiService.getPublicLeaderboard(limit ? Math.min(parseInt(limit, 10), 100) : 20);
  }

  @Get('health')
  @ApiOperation({
    summary: 'API health check',
    description: 'Returns the current health status of the API, including version info and server timestamp.',
  })
  getHealth() {
    return this.publicApiService.getHealth();
  }

  @Get('docs')
  @ApiExcludeEndpoint()
  async getApiDocs() {
    return this.publicApiService.getApiDocs();
  }
}
