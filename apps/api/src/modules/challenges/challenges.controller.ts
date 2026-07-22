import { Controller, Get, Post, Param, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { ChallengesService } from './challenges.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@ApiTags('Challenges')
@Controller('challenges')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class ChallengesController {
  constructor(private readonly challengesService: ChallengesService) {}

  @Get('active')
  @ApiOperation({ summary: 'Get active daily/weekly challenges' })
  getActive(@CurrentUser('id') userId: string) {
    return this.challengesService.getActiveChallenges(userId);
  }

  @Get('my')
  @ApiOperation({ summary: 'Get user challenge progress' })
  getMyChallenges(@CurrentUser('id') userId: string) {
    return this.challengesService.getUserChallenges(userId);
  }

  @Post(':id/claim')
  @ApiOperation({ summary: 'Claim challenge reward' })
  claimReward(@CurrentUser('id') userId: string, @Param('id') challengeId: string) {
    return this.challengesService.claimReward(userId, challengeId);
  }
}
