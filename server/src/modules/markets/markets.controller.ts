import { Controller, Get, UseGuards } from '@nestjs/common'
import { AuthGuard } from '../auth/auth.guard'
import { AuthenticatedUser } from '../auth/auth.service'
import { CurrentUser } from '../auth/current-user.decorator'
import { MarketsService } from './markets.service'

@Controller('markets')
export class MarketsController {
  constructor(private readonly marketsService: MarketsService) {}

  @Get()
  async findAll() {
    return this.marketsService.getMarkets()
  }

  @Get('price-overrides')
  @UseGuards(AuthGuard)
  getPriceOverrides(@CurrentUser() user: AuthenticatedUser) {
    return this.marketsService.getUserPriceOverrides(user.id)
  }
}
