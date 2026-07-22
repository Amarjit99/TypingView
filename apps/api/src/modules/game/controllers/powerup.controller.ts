import { Controller, Get, Post, Body, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { PowerUpService } from '../services/power-up.service';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';

@ApiTags('Game Power-Ups')
@Controller('game')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class PowerUpController {
  constructor(private readonly powerUpService: PowerUpService) {}

  @Get('power-ups')
  @ApiOperation({ summary: 'List all power-ups' })
  getPowerUps() {
    return this.powerUpService.getPowerUps();
  }

  @Get('power-ups/mine')
  @ApiOperation({ summary: 'Get my power-up inventory' })
  getMyPowerUps(@CurrentUser('id') userId: string) {
    return this.powerUpService.getMyPowerUps(userId);
  }

  @Post('power-ups/activate')
  @ApiOperation({ summary: 'Activate a power-up' })
  activatePowerUp(
    @CurrentUser('id') userId: string,
    @Body('powerUpId') powerUpId: string,
  ) {
    return this.powerUpService.activatePowerUp(userId, powerUpId);
  }

  @Post('power-ups/purchase')
  @ApiOperation({ summary: 'Purchase power-up(s)' })
  purchasePowerUp(
    @CurrentUser('id') userId: string,
    @Body('powerUpId') powerUpId: string,
    @Body('quantity') quantity?: number,
  ) {
    return this.powerUpService.purchasePowerUp(userId, powerUpId, quantity || 1);
  }
}
