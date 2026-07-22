import { Controller, Get, Put, Post, Body, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { GameSettingsService } from '../services/game-settings.service';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';

@ApiTags('Game Settings')
@Controller('game')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class GameSettingsController {
  constructor(private readonly gameSettingsService: GameSettingsService) {}

  @Get('settings')
  @ApiOperation({ summary: 'Get user game settings' })
  getSettings(@CurrentUser('id') userId: string) {
    return this.gameSettingsService.getSettings(userId);
  }

  @Put('settings')
  @ApiOperation({ summary: 'Update game settings' })
  updateSettings(@CurrentUser('id') userId: string, @Body() settings: Record<string, any>) {
    return this.gameSettingsService.updateSettings(userId, settings);
  }

  @Post('settings/reset')
  @ApiOperation({ summary: 'Reset game settings to defaults' })
  resetSettings(@CurrentUser('id') userId: string) {
    return this.gameSettingsService.resetSettings(userId);
  }

  @Get('difficulty')
  @ApiOperation({ summary: 'Get difficulty configurations' })
  getDifficultyConfig() {
    return this.gameSettingsService.getDifficultyConfig();
  }
}
