import { Injectable } from '@nestjs/common'
import { PrismaService } from '../../common/prisma/prisma.service'

@Injectable()
export class MarketsService {
  constructor(private readonly prisma: PrismaService) {}

  async getMarkets() {
    const pairs = await this.prisma.marketPair.findMany({
      where: { status: 'ACTIVE' },
      include: {
        baseAsset: { select: { code: true, name: true } },
        quoteAsset: { select: { code: true, name: true } },
      },
      orderBy: { symbol: 'asc' },
    })
    return pairs.map(({ symbol, baseAsset, quoteAsset }) => ({
      symbol,
      baseAsset,
      quoteAsset,
      price: null,
      change24h: null,
      priceSource: 'browser market feed',
    }))
  }

  async getUserPriceOverrides(userId: string) {
    const prices = await this.prisma.userAssetPrice.findMany({
      where: { userId },
      include: { asset: { select: { code: true } } },
    })
    return Object.fromEntries(prices.map((item) => [item.asset.code, Number(item.price)]))
  }
}
