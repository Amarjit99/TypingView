import { Controller, Get, Post, Param, Body, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { TradeService } from '../services/trade.service';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';

@ApiTags('Trades')
@Controller('game/trades')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class TradeController {
  constructor(private readonly tradeService: TradeService) {}

  @Post()
  @ApiOperation({ summary: 'Create a trade offer' })
  createOffer(
    @CurrentUser('id') userId: string,
    @Body() data: {
      toUserId: string;
      offer: { gold?: number; gems?: number; powerUpId?: string; powerUpQty?: number; skinId?: string };
      request: { gold?: number; gems?: number; powerUpId?: string; powerUpQty?: number; skinId?: string };
      message?: string;
    },
  ) {
    return this.tradeService.createOffer(userId, data.toUserId, data.offer, data.request, data.message);
  }

  @Post(':id/accept')
  @ApiOperation({ summary: 'Accept a trade offer' })
  acceptOffer(@CurrentUser('id') userId: string, @Param('id') offerId: string) {
    return this.tradeService.acceptOffer(userId, offerId);
  }

  @Post(':id/decline')
  @ApiOperation({ summary: 'Decline a trade offer' })
  declineOffer(@CurrentUser('id') userId: string, @Param('id') offerId: string) {
    return this.tradeService.declineOffer(userId, offerId);
  }

  @Get()
  @ApiOperation({ summary: 'Get my sent/received offers and history' })
  getMyOffers(@CurrentUser('id') userId: string) {
    return this.tradeService.getMyOffers(userId);
  }

  @Post(':id/cancel')
  @ApiOperation({ summary: 'Cancel a pending offer' })
  cancelOffer(@CurrentUser('id') userId: string, @Param('id') offerId: string) {
    return this.tradeService.cancelOffer(userId, offerId);
  }
}