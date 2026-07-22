import { Controller, Get, Post, Body, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { OnboardingService } from '../services/onboarding.service';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';

@ApiTags('Onboarding')
@Controller('onboarding')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class OnboardingController {
  constructor(private readonly onboardingService: OnboardingService) {}

  @Get()
  @ApiOperation({ summary: 'Get onboarding status' })
  getStatus(@CurrentUser('id') userId: string) {
    return this.onboardingService.getStatus(userId);
  }

  @Post('step')
  @ApiOperation({ summary: 'Update onboarding step' })
  updateStep(@CurrentUser('id') userId: string, @Body('step') step: number) {
    return this.onboardingService.updateStep(userId, step);
  }

  @Post('complete')
  @ApiOperation({ summary: 'Complete onboarding and claim rewards' })
  complete(@CurrentUser('id') userId: string) {
    return this.onboardingService.complete(userId);
  }

  @Post('skip')
  @ApiOperation({ summary: 'Skip onboarding' })
  skip(@CurrentUser('id') userId: string) {
    return this.onboardingService.skip(userId);
  }
}
