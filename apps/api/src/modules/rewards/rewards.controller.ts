import { Controller, Get, Post, Param, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { RewardsService } from './rewards.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Public } from '../../common/decorators/public.decorator';

@ApiTags('Rewards')
@Controller('rewards')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class RewardsController {
  constructor(private readonly rewardsService: RewardsService) {}

  @Get('spin-wheel')
  @ApiOperation({ summary: 'Get spin wheel config and remaining free spins' })
  getSpinWheelConfig(@CurrentUser('id') userId: string) {
    return this.rewardsService.getSpinWheelConfig(userId);
  }

  @Post('spin-wheel/spin')
  @ApiOperation({ summary: 'Spin the wheel' })
  spin(@CurrentUser('id') userId: string) {
    return this.rewardsService.spin(userId);
  }

  @Get('treasure-boxes')
  @ApiOperation({ summary: 'List available treasure boxes' })
  getTreasureBoxes(@CurrentUser('id') userId: string) {
    return this.rewardsService.getTreasureBoxes(userId);
  }

  @Post('treasure-boxes/:id/open')
  @ApiOperation({ summary: 'Open a treasure box' })
  openTreasureBox(
    @CurrentUser('id') userId: string,
    @Param('id') treasureBoxId: string,
  ) {
    return this.rewardsService.openTreasureBox(userId, treasureBoxId);
  }

  @Get('ranks')
  @Public()
  @ApiOperation({ summary: 'List all ranks' })
  getRanks() {
    return this.rewardsService.getRanks();
  }

  @Get('my-rank')
  @ApiOperation({ summary: 'Get current user rank' })
  getMyRank(@CurrentUser('id') userId: string) {
    return this.rewardsService.getMyRank(userId);
  }

  @Get('titles')
  @ApiOperation({ summary: 'List titles' })
  getTitles(@CurrentUser('id') userId: string) {
    return this.rewardsService.getUserTitles(userId);
  }

  @Post('titles/:id/equip')
  @ApiOperation({ summary: 'Equip a title' })
  equipTitle(
    @CurrentUser('id') userId: string,
    @Param('id') titleId: string,
  ) {
    return this.rewardsService.equipTitle(userId, titleId);
  }

  @Get('earnings')
  @ApiOperation({ summary: 'Get coin/XP transaction history' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  getEarnings(
    @CurrentUser('id') userId: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.rewardsService.getEarnings(userId, page ? +page : 1, limit ? +limit : 20);
  }
}
