import { ConflictException, Injectable, UnauthorizedException } from '@nestjs/common'
import { JwtService } from '@nestjs/jwt'
import { Prisma } from '@prisma/client'
import * as argon2 from 'argon2'
import { PrismaService } from '../../common/prisma/prisma.service'

const SESSION_DURATION_MS = 12 * 60 * 60 * 1000

export type AuthenticatedUser = {
  id: string
  email: string
  sessionId: string
  isAdmin: boolean
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
  ) {}

  async hashPassword(password: string): Promise<string> {
    return argon2.hash(password)
  }

  async verifyPassword(password: string, hash: string): Promise<boolean> {
    return argon2.verify(hash, password)
  }

  async register(emailInput: string, password: string) {
    const email = emailInput.trim().toLowerCase()
    const passwordHash = await this.hashPassword(password)

    try {
      const user = await this.prisma.$transaction(async (tx) => {
        const createdUser = await tx.user.create({
          data: { email, passwordHash },
          select: { id: true, email: true, createdAt: true },
        })

        const usdt = await tx.asset.upsert({
          where: { code: 'USDT' },
          update: {},
          create: { code: 'USDT', name: 'Tether USD', type: 'STABLECOIN', decimals: 6 },
        })

        for (const asset of [
          { code: 'BTC', name: 'Bitcoin' },
          { code: 'ETH', name: 'Ethereum' },
          { code: 'SOL', name: 'Solana' },
          { code: 'BNB', name: 'BNB' },
          { code: 'XRP', name: 'XRP' },
          { code: 'ADA', name: 'Cardano' },
          { code: 'DOGE', name: 'Dogecoin' },
          { code: 'AVAX', name: 'Avalanche' },
        ]) {
          await tx.asset.upsert({
            where: { code: asset.code },
            update: {},
            create: { ...asset, type: 'CRYPTO', decimals: 8 },
          })
        }

        const marketAssets = await tx.asset.findMany({
          where: { code: { in: ['BTC', 'ETH', 'SOL', 'BNB', 'XRP', 'ADA', 'DOGE', 'AVAX'] } },
        })
        for (const baseAsset of marketAssets) {
          const symbol = `${baseAsset.code}/USDT`
          await tx.marketPair.upsert({
            where: { symbol },
            update: {},
            create: {
              symbol,
              baseAssetId: baseAsset.id,
              quoteAssetId: usdt.id,
              minTradeAmount: '0.000001',
              tickSize: '0.01',
              pricePrecision: 2,
              quantityPrecision: 8,
            },
          })
        }

        const wallet = await tx.wallet.create({
          data: {
            userId: createdUser.id,
            walletType: 'SPOT',
            label: 'Simulation wallet',
          },
        })
        await tx.walletBalance.create({
          data: { walletId: wallet.id, assetId: usdt.id, available: '0', locked: '0' },
        })

        return createdUser
      })

      return this.createSession(user)
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException('An account with this email already exists')
      }
      throw error
    }
  }

  async login(emailInput: string, password: string) {
    const user = await this.prisma.user.findUnique({
      where: { email: emailInput.trim().toLowerCase() },
    })

    if (!user || user.deletedAt || user.status !== 'ACTIVE' || !(await this.verifyPassword(password, user.passwordHash))) {
      throw new UnauthorizedException('Email or password is incorrect')
    }

    return this.createSession({ id: user.id, email: user.email, createdAt: user.createdAt })
  }

  async revokeSession(sessionId: string, userId: string) {
    await this.prisma.userSession.updateMany({
      where: { id: sessionId, userId, revokedAt: null },
      data: { revokedAt: new Date() },
    })
  }

  private async createSession(user: { id: string; email: string; createdAt: Date }) {
    await this.resetLegacyDemoCredit(user.id)

    const adminRole = await this.prisma.userRole.findFirst({
      where: { userId: user.id, role: { is: { name: 'ADMIN' } } },
      select: { id: true },
    })
    const session = await this.prisma.userSession.create({
      data: {
        userId: user.id,
        expiresAt: new Date(Date.now() + SESSION_DURATION_MS),
      },
    })
    const token = await this.jwt.signAsync({ sub: user.id, email: user.email, sid: session.id })

    return {
      token,
      user: { id: user.id, email: user.email, createdAt: user.createdAt, isAdmin: Boolean(adminRole) },
      sessionId: session.id,
    }
  }

  private async resetLegacyDemoCredit(userId: string) {
    await this.prisma.$transaction(async (tx) => {
      const legacy = await tx.ledgerEntry.findFirst({
        where: { referenceType: 'DEMO_ACCOUNT', wallet: { is: { userId } } },
        include: { wallet: true },
      })
      if (!legacy) return

      const balance = await tx.walletBalance.findUnique({
        where: { walletId_assetId: { walletId: legacy.walletId, assetId: legacy.assetId } },
      })
      if (balance) {
        const remaining = balance.available.minus(legacy.amount)
        await tx.walletBalance.update({
          where: { id: balance.id },
          data: { available: remaining.isNegative() ? new Prisma.Decimal(0) : remaining },
        })
      }
      await tx.ledgerEntry.delete({ where: { id: legacy.id } })
    })
  }
}
