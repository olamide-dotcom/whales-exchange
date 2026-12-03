import { Body, Controller, Delete, Get, Param, Post, UseGuards } from '@nestjs/common'
import { Type } from 'class-transformer'
import { IsIn, IsInt, IsNumber, IsObject, IsOptional, Max, Min } from 'class-validator'
import { AuthGuard } from '../auth/auth.guard'
import { AuthenticatedUser } from '../auth/auth.service'
import { CurrentUser } from '../auth/current-user.decorator'
import { TradingService } from './trading.service'

const symbols = ['BTC', 'ETH', 'SOL', 'BNB', 'XRP', 'ADA', 'DOGE', 'AVAX']

class SpotOrderDto {
  @IsIn(symbols)
  symbol!: string

  @IsIn(['BUY', 'SELL'])
  side!: 'BUY' | 'SELL'

  @IsIn(['MARKET', 'LIMIT'])
  orderType!: 'MARKET' | 'LIMIT'

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 8 })
  @Min(0.00000001)
  @Max(10000000)
  amount!: number

  @Type(() => Number)
  @IsNumber()
  @Min(0.00000001)
  price!: number
}

class FuturesPositionDto {
  @IsIn(symbols)
  symbol!: string

  @IsIn(['LONG', 'SHORT'])
  side!: 'LONG' | 'SHORT'

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(125)
  leverage!: number

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 8 })
  @Min(0.00000001)
  @Max(10000000)
  margin!: number

  @Type(() => Number)
  @IsNumber()
  @Min(0.00000001)
  price!: number

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  takeProfit?: number

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  stopLoss?: number
}

class MarketTickDto {
  @IsObject()
  prices!: Record<string, number>
}

class ClosePositionDto {
  @Type(() => Number)
  @IsNumber()
  @Min(0.00000001)
  price!: number
}

@Controller('trading')
@UseGuards(AuthGuard)
export class TradingController {
  constructor(private readonly tradingService: TradingService) {}

  @Get('order-book')
  getOrderBook() {
    return this.tradingService.getOrderBook()
  }

  @Get('state')
  getState(@CurrentUser() user: AuthenticatedUser) {
    return this.tradingService.getState(user.id)
  }

  @Post('orders')
  placeOrder(@CurrentUser() user: AuthenticatedUser, @Body() dto: SpotOrderDto) {
    return this.tradingService.placeSpotOrder(user.id, dto)
  }

  @Delete('orders/:id')
  cancelOrder(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.tradingService.cancelSpotOrder(user.id, id)
  }

  @Post('positions')
  openPosition(@CurrentUser() user: AuthenticatedUser, @Body() dto: FuturesPositionDto) {
    return this.tradingService.openPosition(user.id, dto)
  }

  @Post('positions/:id/close')
  closePosition(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string, @Body() dto: ClosePositionDto) {
    return this.tradingService.closePosition(user.id, id, dto.price)
  }

  @Post('market-tick')
  processMarketTick(@CurrentUser() user: AuthenticatedUser, @Body() dto: MarketTickDto) {
    return this.tradingService.processMarketTick(user.id, dto.prices)
  }
}
