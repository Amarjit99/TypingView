import { Controller, Get, Post, Body, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { CharacterService } from '../services/character.service';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';

@ApiTags('Game Characters & Skins')
@Controller('game')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class CharacterController {
  constructor(private readonly characterService: CharacterService) {}

  @Get('characters')
  @ApiOperation({ summary: 'List all character classes' })
  getCharacterClasses() {
    return this.characterService.getCharacterClasses();
  }

  @Get('characters/mine')
  @ApiOperation({ summary: 'Get my active character class' })
  getMyCharacter(@CurrentUser('id') userId: string) {
    return this.characterService.getMyCharacter(userId);
  }

  @Post('characters/select')
  @ApiOperation({ summary: 'Select/switch character class' })
  selectClass(
    @CurrentUser('id') userId: string,
    @Body('classId') classId: string,
  ) {
    return this.characterService.selectClass(userId, classId);
  }

  @Get('skins')
  @ApiOperation({ summary: 'List available skins' })
  @ApiQuery({ name: 'type', required: false, enum: ['KEYBOARD', 'AVATAR', 'EFFECT', 'TRAIL'] })
  getSkins(@Query('type') type?: string) {
    return this.characterService.getSkins(type);
  }

  @Get('skins/mine')
  @ApiOperation({ summary: 'Get my unlocked skins' })
  getMySkins(@CurrentUser('id') userId: string) {
    return this.characterService.getMySkins(userId);
  }

  @Post('skins/equip')
  @ApiOperation({ summary: 'Equip a skin' })
  equipSkin(
    @CurrentUser('id') userId: string,
    @Body('skinId') skinId: string,
  ) {
    return this.characterService.equipSkin(userId, skinId);
  }
}
