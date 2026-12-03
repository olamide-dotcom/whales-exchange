import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common'
import { Prisma, type FuturesPosition, type Order } from '@prisma/client'
import { PrismaService } from '../../common/prisma/prisma.service'

const FEE_RATE = new Prisma.Decimal('0.0008')
const SYMBOLS = ['BTC', 'ETH', 'SOL', 'BNB', 'XRP', 'ADA', 'DOGE', 'AVAX']

type Side = 'BUY' | 'SELL'
type OrderInput = { symbol: string; side: Side; orderType: 'MARKET' | 'LIMIT'; amount: number; price: number }
type PositionInput = { symbol: string; side: 'LONG' | 'SHORT'; leverage: number; margin: number; price: number; takeProfit?: number; stopLoss?: number }
type PriceMap = Record<string, number>

@Injectable()
export class TradingService {
  constructor(private readonly prisma: PrismaService) {}

  async getOrderBook() {
    return {
      symbol: 'BTC/USDT',
      bids: [{ price: 68410, size: 1.27 }, { price: 68405, size: 2.1 }],
      asks: [{ price: 68420, size: 2.42 }, { price: 68425, size: 1.89 }],
    }
  }

  async getState(userId: string) {
    const wallet = await this.getWallet(userId)
    const [orders, positions, trades] = await Promise.all([
      this.prisma.order.findMany({
        where: { userId }, include: { marketPair: true }, orderBy: { createdAt: 'desc' }, take: 100,
      }),
      this.prisma.futuresPosition.findMany({
        where: { userId, status: 'OPEN' }, orderBy: { createdAt: 'asc' },
      }),
      this.prisma.trade.findMany({
        where: { userId }, include: { marketPair: true }, orderBy: { createdAt: 'desc' }, take: 100,
      }),
    ])

    const balances: Record<string, number> = {}
    wallet.balances.forEach((balance) => { balances[balance.asset.code] = Number(balance.available) })
    const usdt = balances.USDT ?? 0

    return {
      usdt,
      balances: Object.fromEntries(Object.entries(balances).filter(([code]) => code !== 'USDT')),
      spotOrders: orders.map((order) => this.mapOrder(order)),
      positions: positions.map((position) => this.mapPosition(position)),
      trades: trades.map((trade) => ({
        id: trade.product === 'FUTURES' ? `FX-${trade.id}` : trade.id,
        pair: trade.marketPair.symbol,
        symbol: trade.marketPair.symbol.split('/')[0],
        side: trade.side.toLowerCase(),
        type: 'market',
        price: Number(trade.price),
        amount: Number(trade.quantity),
        filled: Number(trade.quantity),
        status: 'filled',
        time: trade.createdAt.getTime(),
      })),
    }
  }

  async placeSpotOrder(userId: string, input: OrderInput) {
    this.assertSymbol(input.symbol)
    this.assertPrice(input.price)
    if (!(input.amount > 0) || input.amount > 10000000) throw new BadRequestException('Enter a valid order amount')

    const quantity = new Prisma.Decimal(input.amount)
    const side = input.side

    const order = await this.prisma.$transaction(async (tx) => {
      const { wallet, baseAsset, quoteAsset, pair } = await this.getMarketContext(tx, userId, input.symbol)
      const override = await tx.userAssetPrice.findUnique({
        where: { userId_assetId: { userId, assetId: baseAsset.id } },
      })
      const price = input.orderType === 'MARKET' && override
        ? override.price
        : new Prisma.Decimal(input.price)
      const gross = quantity.mul(price)
      const fee = gross.mul(FEE_RATE)
      let orderRecord: Order

      if (input.orderType === 'LIMIT') {
        const reserve = side === 'BUY' ? gross.add(fee) : quantity
        const reserveAsset = side === 'BUY' ? quoteAsset : baseAsset
        await this.ensureBalance(tx, wallet.id, reserveAsset.id)
        await this.moveAvailableToLocked(tx, wallet.id, reserveAsset.id, reserve)
        const updatedBalance = await this.getBalance(tx, wallet.id, reserveAsset.id)
        orderRecord = await tx.order.create({
          data: {
            userId,
            marketPairId: pair.id,
            orderSide: side,
            orderType: 'LIMIT',
            status: 'OPEN',
            quantity,
            price,
            total: gross,
            remainingQuantity: quantity,
            feeRate: FEE_RATE,
          },
        })
        await tx.ledgerEntry.create({
          data: {
            walletId: wallet.id,
            assetId: reserveAsset.id,
            entryType: 'TRADE',
            direction: 'DEBIT',
            amount: reserve,
            balanceAfter: updatedBalance.available,
            referenceType: 'ORDER_RESERVE',
            referenceId: orderRecord.id,
            description: `Funds reserved for ${side.toLowerCase()} limit order`,
            actorUserId: userId,
            idempotencyKey: `order-reserve:${orderRecord.id}`,
          },
        })
        return orderRecord
      }

      await this.ensureBalance(tx, wallet.id, baseAsset.id)
      if (side === 'BUY') {
        const cost = gross.add(fee)
        const debit = await tx.walletBalance.updateMany({
          where: { walletId: wallet.id, assetId: quoteAsset.id, available: { gte: cost } },
          data: { available: { decrement: cost } },
        })
        if (!debit.count) throw new BadRequestException('Insufficient USDT balance')
        await tx.walletBalance.update({
          where: { walletId_assetId: { walletId: wallet.id, assetId: baseAsset.id } },
          data: { available: { increment: quantity } },
        })
      } else {
        const debit = await tx.walletBalance.updateMany({
          where: { walletId: wallet.id, assetId: baseAsset.id, available: { gte: quantity } },
          data: { available: { decrement: quantity } },
        })
        if (!debit.count) throw new BadRequestException(`Insufficient ${baseAsset.code} balance`)
        await tx.walletBalance.update({
          where: { walletId_assetId: { walletId: wallet.id, assetId: quoteAsset.id } },
          data: { available: { increment: gross.sub(fee) } },
        })
      }

      orderRecord = await tx.order.create({
        data: {
          userId,
          marketPairId: pair.id,
          orderSide: side,
          orderType: 'MARKET',
          status: 'FILLED',
          quantity,
          price,
          total: gross,
          remainingQuantity: 0,
          feeRate: FEE_RATE,
        },
      })
      await tx.trade.create({
        data: {
          userId,
          marketPairId: pair.id,
          side,
          product: 'SPOT',
          buyerOrderId: side === 'BUY' ? orderRecord.id : null,
          sellerOrderId: side === 'SELL' ? orderRecord.id : null,
          price,
          quantity,
          fee,
        },
      })

      const quoteAfter = await this.getBalance(tx, wallet.id, quoteAsset.id)
      const baseAfter = await this.getBalance(tx, wallet.id, baseAsset.id)
      if (side === 'BUY') {
        await this.writeLedger(tx, userId, wallet.id, quoteAsset.id, orderRecord.id, 'DEBIT', gross.add(fee), quoteAfter.available, 'Spot purchase including fee')
        await this.writeLedger(tx, userId, wallet.id, baseAsset.id, orderRecord.id, 'CREDIT', quantity, baseAfter.available, 'Spot purchase')
      } else {
        await this.writeLedger(tx, userId, wallet.id, baseAsset.id, orderRecord.id, 'DEBIT', quantity, baseAfter.available, 'Spot sale')
        await this.writeLedger(tx, userId, wallet.id, quoteAsset.id, orderRecord.id, 'CREDIT', gross.sub(fee), quoteAfter.available, 'Spot sale proceeds after fee')
      }
      return orderRecord
    })

    return { ok: true, message: input.orderType === 'MARKET' ? `Market ${side.toLowerCase()} filled` : 'Limit order placed', orderId: order.id }
  }

  async cancelSpotOrder(userId: string, orderId: string) {
    await this.prisma.$transaction(async (tx) => {
      const order = await tx.order.findFirst({
        where: { id: orderId, userId, status: 'OPEN', orderType: 'LIMIT' },
        include: { marketPair: { include: { baseAsset: true, quoteAsset: true } } },
      })
      if (!order) throw new NotFoundException('Open order was not found')

      const asset = order.orderSide === 'BUY' ? order.marketPair.quoteAsset : order.marketPair.baseAsset
      const reserve = order.orderSide === 'BUY'
        ? order.quantity.mul(order.price ?? 0).mul(new Prisma.Decimal(1).add(order.feeRate))
        : order.quantity
      const cancelled = await tx.order.updateMany({
        where: { id: order.id, userId, status: 'OPEN' },
        data: { status: 'CANCELLED' },
      })
      if (!cancelled.count) throw new BadRequestException('Order is no longer open')
      const wallet = await tx.wallet.findFirst({ where: { userId, walletType: 'SPOT', status: 'ACTIVE' } })
      if (!wallet) throw new NotFoundException('Simulation wallet was not found')
      const moved = await tx.walletBalance.updateMany({
        where: { walletId: wallet.id, assetId: asset.id, locked: { gte: reserve } },
        data: { available: { increment: reserve }, locked: { decrement: reserve } },
      })
      if (!moved.count) throw new BadRequestException('Reserved balance was not found')

      const balance = await this.getBalance(tx, wallet.id, asset.id)
      await tx.ledgerEntry.create({
        data: {
          walletId: wallet.id,
          assetId: asset.id,
          entryType: 'TRADE',
          direction: 'CREDIT',
          amount: reserve,
          balanceAfter: balance.available,
          referenceType: 'ORDER_CANCEL',
          referenceId: order.id,
          description: 'Released reserve for cancelled limit order',
          actorUserId: userId,
          idempotencyKey: `order-cancel:${order.id}`,
        },
      })
    })
    return { ok: true, message: 'Order cancelled and reserved balance released' }
  }

  async openPosition(userId: string, input: PositionInput) {
    this.assertSymbol(input.symbol)
    this.assertPrice(input.price)
    if (!(input.margin > 0) || input.margin > 10000000) throw new BadRequestException('Enter a valid margin')
    if (!Number.isInteger(input.leverage) || input.leverage < 1 || input.leverage > 125) throw new BadRequestException('Leverage must be between 1× and 125×')
    const margin = new Prisma.Decimal(input.margin)
    const price = new Prisma.Decimal(input.price)

    const position = await this.prisma.$transaction(async (tx) => {
      const wallet = await tx.wallet.findFirst({ where: { userId, walletType: 'SPOT', status: 'ACTIVE' } })
      if (!wallet) throw new NotFoundException('Simulation wallet was not found')
      const usdt = await tx.asset.findUnique({ where: { code: 'USDT' } })
      if (!usdt) throw new NotFoundException('USDT asset is not configured')
      const baseAsset = await tx.asset.findUnique({ where: { code: input.symbol } })
      if (!baseAsset) throw new BadRequestException('Market asset is not configured')
      const override = await tx.userAssetPrice.findUnique({
        where: { userId_assetId: { userId, assetId: baseAsset.id } },
      })
      const entryPrice = override?.price ?? price
      await this.moveAvailableToLocked(tx, wallet.id, usdt.id, margin)
      const balance = await this.getBalance(tx, wallet.id, usdt.id)
      const pair = await tx.marketPair.findUnique({ where: { symbol: `${input.symbol}/USDT` } })
      if (!pair) throw new BadRequestException('Market is not configured')

      const quantity = margin.mul(input.leverage).div(entryPrice)
      const created = await tx.futuresPosition.create({
        data: {
          userId,
          symbol: input.symbol,
          side: input.side,
          leverage: input.leverage,
          margin,
          entryPrice,
          quantity,
          takeProfit: input.takeProfit && input.takeProfit > 0 ? new Prisma.Decimal(input.takeProfit) : null,
          stopLoss: input.stopLoss && input.stopLoss > 0 ? new Prisma.Decimal(input.stopLoss) : null,
        },
      })
      await tx.ledgerEntry.create({
        data: {
          walletId: wallet.id,
          assetId: usdt.id,
          entryType: 'TRADE',
          direction: 'DEBIT',
          amount: margin,
          balanceAfter: balance.available,
          referenceType: 'FUTURES_MARGIN',
          referenceId: created.id,
          description: `Margin reserved for ${input.side.toLowerCase()} ${input.symbol} position`,
          actorUserId: userId,
          idempotencyKey: `futures-open:${created.id}`,
        },
      })
      return created
    })

    return { ok: true, message: `${input.side === 'LONG' ? 'Long' : 'Short'} opened at ${Number(position.entryPrice).toFixed(2)}`, positionId: position.id }
  }

  async closePosition(userId: string, positionId: string, price: number, reason = 'Manual close') {
    this.assertPrice(price)
    const closed = await this.prisma.$transaction((tx) => this.closePositionInTransaction(tx, userId, positionId, new Prisma.Decimal(price), reason))
    return {
      ok: true,
      message: `${reason === 'Manual close' ? 'Position closed' : reason} · PnL ${Number(closed.realizedPnl).toFixed(2)} USDT`,
    }
  }

  async processMarketTick(userId: string, prices: PriceMap) {
    await this.prisma.$transaction(async (tx) => {
      const overrides = await tx.userAssetPrice.findMany({ where: { userId }, include: { asset: { select: { code: true } } } })
      const effectivePrices = { ...prices }
      overrides.forEach((item) => { effectivePrices[item.asset.code] = Number(item.price) })
      const orders = await tx.order.findMany({
        where: { userId, status: 'OPEN', orderType: 'LIMIT' },
        include: { marketPair: { include: { baseAsset: true, quoteAsset: true } } },
      })
      for (const order of orders) {
        const symbol = order.marketPair.symbol.split('/')[0]
        const mark = effectivePrices[symbol]
        if (!Number.isFinite(mark) || mark <= 0 || mark > 1000000000) continue
        const hit = order.orderSide === 'BUY' ? mark <= Number(order.price) : mark >= Number(order.price)
        if (hit) await this.fillLimitOrder(tx, userId, order, new Prisma.Decimal(order.price ?? mark))
      }

      const positions = await tx.futuresPosition.findMany({ where: { userId, status: 'OPEN' } })
      for (const position of positions) {
        const markNumber = effectivePrices[position.symbol]
        if (!Number.isFinite(markNumber) || markNumber <= 0 || markNumber > 1000000000) continue
        const mark = new Prisma.Decimal(markNumber)
        const pnl = this.positionPnl(position, mark)
        const equity = new Prisma.Decimal(position.margin).add(pnl)
        const positionValue = new Prisma.Decimal(position.quantity).mul(mark)
        const hitStop = position.stopLoss && (position.side === 'LONG' ? mark.lte(position.stopLoss) : mark.gte(position.stopLoss))
        const hitTake = position.takeProfit && (position.side === 'LONG' ? mark.gte(position.takeProfit) : mark.lte(position.takeProfit))
        const liquidated = equity.lte(positionValue.mul('0.005').div(position.leverage))
        if (hitStop) await this.closePositionInTransaction(tx, userId, position.id, mark, 'SL hit')
        else if (hitTake) await this.closePositionInTransaction(tx, userId, position.id, mark, 'TP hit')
        else if (liquidated) await this.closePositionInTransaction(tx, userId, position.id, mark, 'Liquidated')
      }
    })

    return this.getState(userId)
  }

  private async fillLimitOrder(tx: Prisma.TransactionClient, userId: string, order: Order & { marketPair: { id: string; symbol: string; baseAsset: { id: string; code: string }; quoteAsset: { id: string; code: string } } }, fillPrice: Prisma.Decimal) {
    const claimed = await tx.order.updateMany({
      where: { id: order.id, userId, status: 'OPEN' },
      data: { status: 'PARTIALLY_FILLED' },
    })
    if (!claimed.count) return
    const wallet = await tx.wallet.findFirstOrThrow({ where: { userId, walletType: 'SPOT' } })
    const quantity = new Prisma.Decimal(order.quantity)
    const gross = quantity.mul(fillPrice)
    const fee = gross.mul(order.feeRate)
    const reserveAsset = order.orderSide === 'BUY' ? order.marketPair.quoteAsset : order.marketPair.baseAsset
    const reserve = order.orderSide === 'BUY' ? gross.add(fee) : quantity

    const release = await tx.walletBalance.updateMany({
      where: { walletId: wallet.id, assetId: reserveAsset.id, locked: { gte: reserve } },
      data: { locked: { decrement: reserve } },
    })
    if (!release.count) return

    if (order.orderSide === 'BUY') {
      await this.creditAvailable(tx, wallet.id, order.marketPair.baseAsset.id, quantity)
      const baseAfter = await this.getBalance(tx, wallet.id, order.marketPair.baseAsset.id)
      await this.writeLedger(tx, userId, wallet.id, order.marketPair.baseAsset.id, order.id, 'CREDIT', quantity, baseAfter.available, 'Limit buy filled')
    } else {
      await this.creditAvailable(tx, wallet.id, order.marketPair.quoteAsset.id, gross.sub(fee))
      const quoteAfter = await this.getBalance(tx, wallet.id, order.marketPair.quoteAsset.id)
      await this.writeLedger(tx, userId, wallet.id, order.marketPair.quoteAsset.id, order.id, 'CREDIT', gross.sub(fee), quoteAfter.available, 'Limit sell filled after fee')
    }

    await tx.order.update({ where: { id: order.id }, data: { status: 'FILLED', remainingQuantity: 0, total: gross } })
    await tx.trade.create({
      data: {
        userId,
        marketPairId: order.marketPair.id,
        side: order.orderSide,
        product: 'SPOT',
        buyerOrderId: order.orderSide === 'BUY' ? order.id : null,
        sellerOrderId: order.orderSide === 'SELL' ? order.id : null,
        price: fillPrice,
        quantity,
        fee,
      },
    })
  }

  private async closePositionInTransaction(tx: Prisma.TransactionClient, userId: string, positionId: string, exitPrice: Prisma.Decimal, reason: string): Promise<FuturesPosition> {
    const position = await tx.futuresPosition.findFirst({ where: { id: positionId, userId, status: 'OPEN' } })
    if (!position) throw new NotFoundException('Open position was not found')

    const pnl = this.positionPnl(position, exitPrice)
    const fee = new Prisma.Decimal(position.quantity).mul(exitPrice).mul(FEE_RATE)
    const payoutValue = new Prisma.Decimal(position.margin).add(pnl).sub(fee)
    const payout = payoutValue.gt(0) ? payoutValue : new Prisma.Decimal(0)
    const closedAt = new Date()
    const claimed = await tx.futuresPosition.updateMany({
      where: { id: position.id, userId, status: 'OPEN' },
      data: { status: 'CLOSED', closeReason: reason, exitPrice, realizedPnl: pnl, closedAt },
    })
    if (!claimed.count) throw new NotFoundException('Open position was not found')
    const usdt = await tx.asset.findUniqueOrThrow({ where: { code: 'USDT' } })
    const wallet = await tx.wallet.findFirst({ where: { userId, walletType: 'SPOT', status: 'ACTIVE' } })
    if (!wallet) throw new NotFoundException('Simulation wallet was not found')
    const marginRelease = await tx.walletBalance.updateMany({
      where: { walletId: wallet.id, assetId: usdt.id, locked: { gte: position.margin } },
      data: { locked: { decrement: position.margin }, available: { increment: payout } },
    })
    if (!marginRelease.count) throw new BadRequestException('Reserved futures margin was not found')

    const closed = await tx.futuresPosition.findUniqueOrThrow({ where: { id: position.id } })
    const pair = await tx.marketPair.findUniqueOrThrow({ where: { symbol: `${position.symbol}/USDT` } })
    await tx.trade.create({
      data: {
        userId,
        marketPairId: pair.id,
        side: position.side === 'LONG' ? 'SELL' : 'BUY',
        product: 'FUTURES',
        price: exitPrice,
        quantity: position.quantity,
        fee,
      },
    })
    const balance = await this.getBalance(tx, wallet.id, usdt.id)
    if (payout.gt(0)) {
      await this.writeLedger(tx, userId, wallet.id, usdt.id, position.id, 'CREDIT', payout, balance.available, `Futures close: ${reason}`)
    }
    return closed
  }

  private positionPnl(position: FuturesPosition, mark: Prisma.Decimal) {
    const delta = position.side === 'LONG' ? mark.sub(position.entryPrice) : new Prisma.Decimal(position.entryPrice).sub(mark)
    return delta.mul(position.quantity)
  }

  private mapOrder(order: Order & { marketPair: { symbol: string } }) {
    return {
      id: order.id,
      pair: order.marketPair.symbol,
      symbol: order.marketPair.symbol.split('/')[0],
      side: order.orderSide.toLowerCase(),
      type: order.orderType.toLowerCase(),
      price: Number(order.price ?? 0),
      amount: Number(order.quantity),
      filled: Number(order.quantity.sub(order.remainingQuantity)),
      status: order.status === 'OPEN' || order.status === 'PARTIALLY_FILLED' ? 'open' : order.status === 'CANCELLED' ? 'cancelled' : 'filled',
      time: order.createdAt.getTime(),
    }
  }

  private mapPosition(position: FuturesPosition) {
    return {
      id: position.id,
      symbol: position.symbol,
      side: position.side.toLowerCase(),
      leverage: position.leverage,
      margin: Number(position.margin),
      entryPrice: Number(position.entryPrice),
      size: Number(position.quantity),
      tp: position.takeProfit ? Number(position.takeProfit) : undefined,
      sl: position.stopLoss ? Number(position.stopLoss) : undefined,
      time: position.createdAt.getTime(),
    }
  }

  private async getMarketContext(tx: Prisma.TransactionClient, userId: string, symbol: string) {
    const wallet = await tx.wallet.findFirst({ where: { userId, walletType: 'SPOT', status: 'ACTIVE' } })
    if (!wallet) throw new NotFoundException('Simulation wallet was not found')
    const pair = await tx.marketPair.findUnique({
      where: { symbol: `${symbol}/USDT` },
      include: { baseAsset: true, quoteAsset: true },
    })
    if (!pair) throw new BadRequestException('Market is not configured')
    return { wallet, pair, baseAsset: pair.baseAsset, quoteAsset: pair.quoteAsset }
  }

  private async getWallet(userId: string) {
    const wallet = await this.prisma.wallet.findFirst({
      where: { userId, walletType: 'SPOT', status: 'ACTIVE' },
      include: { balances: { include: { asset: true } } },
    })
    if (!wallet) throw new NotFoundException('Simulation wallet was not found')
    return wallet
  }

  private async ensureBalance(tx: Prisma.TransactionClient, walletId: string, assetId: string) {
    return tx.walletBalance.upsert({
      where: { walletId_assetId: { walletId, assetId } },
      create: { walletId, assetId, available: 0, locked: 0 },
      update: {},
    })
  }

  private async getBalance(tx: Prisma.TransactionClient, walletId: string, assetId: string) {
    return tx.walletBalance.findUniqueOrThrow({ where: { walletId_assetId: { walletId, assetId } } })
  }

  private async moveAvailableToLocked(tx: Prisma.TransactionClient, walletId: string, assetId: string, amount: Prisma.Decimal) {
    const result = await tx.walletBalance.updateMany({
      where: { walletId, assetId, available: { gte: amount } },
      data: { available: { decrement: amount }, locked: { increment: amount } },
    })
    if (!result.count) throw new BadRequestException('Insufficient available balance')
  }

  private async creditAvailable(tx: Prisma.TransactionClient, walletId: string, assetId: string, amount: Prisma.Decimal) {
    return tx.walletBalance.upsert({
      where: { walletId_assetId: { walletId, assetId } },
      create: { walletId, assetId, available: amount, locked: 0 },
      update: { available: { increment: amount } },
    })
  }

  private async writeLedger(
    tx: Prisma.TransactionClient,
    userId: string,
    walletId: string,
    assetId: string,
    referenceId: string,
    direction: 'CREDIT' | 'DEBIT',
    amount: Prisma.Decimal,
    balanceAfter: Prisma.Decimal,
    description: string,
  ) {
    await tx.ledgerEntry.create({
      data: {
        walletId,
        assetId,
        entryType: 'TRADE',
        direction,
        amount,
        balanceAfter,
        referenceType: 'TRADE',
        referenceId,
        description,
        actorUserId: userId,
        idempotencyKey: `trade:${referenceId}:${assetId}:${direction}`,
      },
    })
  }

  private assertSymbol(symbol: string) {
    if (!SYMBOLS.includes(symbol)) throw new BadRequestException('Unsupported market')
  }

  private assertPrice(price: number) {
    if (!Number.isFinite(price) || price <= 0 || price > 1000000000) throw new BadRequestException('Enter a valid market price')
  }
}
