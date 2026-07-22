import { Controller, Get, Post, Body, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { ProfileCustomizationService } from '../services/profile-customization.service';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';

@ApiTags('Profile Customization')
@Controller('game/profile')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class ProfileCustomizationController {
  constructor(private readonly profileCustomizationService: ProfileCustomizationService) {}

  @Get('banners')
  @ApiOperation({ summary: 'Get available banners with unlock status' })
  getBanners(@CurrentUser('id') userId: string) {
    return this.profileCustomizationService.getAvailableBanners(userId);
  }

  @Get('frames')
  @ApiOperation({ summary: 'Get available frames with unlock status' })
  getFrames(@CurrentUser('id') userId: string) {
    return this.profileCustomizationService.getAvailableFrames(userId);
  }

  @Get('equipped')
  @ApiOperation({ summary: 'Get currently equipped banner and frame' })
  getEquipped(@CurrentUser('id') userId: string) {
    return this.profileCustomizationService.getEquippedItems(userId);
  }

  @Post('banners/equip')
  @ApiOperation({ summary: 'Equip a banner' })
  equipBanner(@CurrentUser('id') userId: string, @Body('bannerId') bannerId: string) {
    return this.profileCustomizationService.equipBanner(userId, bannerId);
  }

  @Post('frames/equip')
  @ApiOperation({ summary: 'Equip a frame' })
  equipFrame(@CurrentUser('id') userId: string, @Body('frameId') frameId: string) {
    return this.profileCustomizationService.equipFrame(userId, frameId);
  }
}
