import { Controller, Get, Post, Body, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { ShopService } from '../services/shop.service';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';

@ApiTags('Game Shop')
@Controller('game')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class ShopController {
  constructor(private readonly shopService: ShopService) {}

  @Get('shop')
  @ApiOperation({ summary: 'List shop items' })
  @ApiQuery({ name: 'type', required: false, enum: ['SKIN', 'POWER_UP', 'CHARACTER_CLASS', 'BOOSTER'] })
  @ApiQuery({ name: 'rarity', required: false })
  getShopItems(
    @Query('type') type?: string,
    @Query('rarity') rarity?: string,
  ) {
    return this.shopService.getShopItems(type, rarity);
  }

  @Get('shop/featured')
  @ApiOperation({ summary: 'Get featured/limited items' })
  getFeaturedItems() {
    return this.shopService.getFeaturedItems();
  }

  @Post('shop/purchase')
  @ApiOperation({ summary: 'Purchase a shop item' })
  purchaseItem(
    @CurrentUser('id') userId: string,
    @Body('itemId') itemId: string,
  ) {
    return this.shopService.purchaseItem(userId, itemId);
  }
}
