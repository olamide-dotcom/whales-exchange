import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common'
import { Prisma } from '@prisma/client'
import { PrismaService } from '../../common/prisma/prisma.service'

@Injectable()
export class AdminService {
  constructor(private readonly prisma: PrismaService) {}

  async getAuditSummary() {
    const [totalUsers, pendingKyc, pendingDeposits, rejectedDeposits] = await Promise.all([
      this.prisma.user.count({ where: { deletedAt: null } }),
      this.prisma.user.count({ where: { deletedAt: null, kycStatus: 'PENDING' } }),
      this.prisma.deposit.count({ where: { status: 'PENDING' } }),
      this.prisma.deposit.count({ where: { status: 'REJECTED' } }),
    ])
    return { totalUsers, pendingKyc, pendingDeposits, rejectedDeposits }
  }

  async getUsers(search = '') {
    const query = search.trim()
    const users = await this.prisma.user.findMany({
      where: {
        deletedAt: null,
        ...(query ? {
          OR: [
            { email: { contains: query, mode: 'insensitive' } },
            { profiles: { is: { fullName: { contains: query, mode: 'insensitive' } } } },
          ],
        } : {}),
      },
      select: {
        id: true,
        email: true,
        status: true,
        kycStatus: true,
        createdAt: true,
        profiles: { select: { fullName: true, country: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    })
    return users.map(({ profiles, ...user }) => ({ ...user, profile: profiles }))
  }

  async getPendingDeposits() {
    const deposits = await this.prisma.deposit.findMany({
      where: { status: 'PENDING' },
      include: {
        asset: { select: { code: true, name: true } },
        wallet: { include: { user: { select: { id: true, email: true, profiles: { select: { fullName: true } } } } } },
      },
      orderBy: { createdAt: 'asc' },
    })
    return deposits.map((deposit) => ({
      id: deposit.id,
      userId: deposit.wallet.user.id,
      userEmail: deposit.wallet.user.email,
      fullName: deposit.wallet.user.profiles?.fullName ?? null,
      assetCode: deposit.asset.code,
      assetName: deposit.asset.name,
      amount: deposit.amount.toString(),
      network: deposit.network,
      depositAddress: deposit.addressSnapshot,
      txHash: deposit.txHash,
      createdAt: deposit.createdAt,
    }))
  }

  async getPendingWalletSetups() {
    const requests = await this.prisma.walletSetupRequest.findMany({
      where: { status: 'PENDING' },
      include: {
        asset: { select: { code: true, name: true } },
        user: { select: { id: true, email: true, profiles: { select: { fullName: true } } } },
      },
      orderBy: { requestedAt: 'asc' },
    })
    return requests.map((request) => ({
      id: request.id,
      userId: request.user.id,
      userEmail: request.user.email,
      fullName: request.user.profiles?.fullName ?? null,
      assetCode: request.asset.code,
      assetName: request.asset.name,
      requestedAt: request.requestedAt,
    }))
  }

  async decideDeposit(adminId: string, depositId: string, decision: 'APPROVE' | 'REJECT', note?: string) {
    return this.prisma.$transaction(async (tx) => {
      const deposit = await tx.deposit.findFirst({
        where: { id: depositId, status: 'PENDING' },
        include: { asset: true, wallet: { include: { user: true } } },
      })
      if (!deposit) throw new NotFoundException('Pending deposit was not found')

      const status = decision === 'APPROVE' ? 'CONFIRMED' : 'REJECTED'
      const updated = await tx.deposit.updateMany({
        where: { id: deposit.id, status: 'PENDING' },
        data: { status, reviewedBy: adminId, reviewedAt: new Date(), reviewNote: note?.trim() || null },
      })
      if (!updated.count) throw new BadRequestException('Deposit has already been reviewed')

      if (decision === 'APPROVE') {
        const balance = await tx.walletBalance.upsert({
          where: { walletId_assetId: { walletId: deposit.walletId, assetId: deposit.assetId } },
          create: { walletId: deposit.walletId, assetId: deposit.assetId, available: deposit.amount, locked: 0 },
          update: { available: { increment: deposit.amount } },
        })
        await tx.ledgerEntry.create({
          data: {
            walletId: deposit.walletId,
            assetId: deposit.assetId,
            entryType: 'DEPOSIT',
            direction: 'CREDIT',
            amount: deposit.amount,
            balanceAfter: balance.available,
            referenceType: 'DEPOSIT',
            referenceId: deposit.id,
            description: 'Deposit approved by administrator',
            actorUserId: adminId,
            idempotencyKey: `admin-approved-deposit:${deposit.id}`,
          },
        })
      }

      await tx.notification.create({
        data: {
          userId: deposit.wallet.userId,
          type: `DEPOSIT_${status}`,
          title: decision === 'APPROVE' ? 'Deposit approved' : 'Deposit rejected',
          body: note?.trim() || (decision === 'APPROVE'
            ? `${deposit.amount.toString()} ${deposit.asset.code} was added to your wallet.`
            : `Your ${deposit.asset.code} deposit request was rejected.`),
        },
      })
      await tx.auditLog.create({
        data: {
          actorUserId: adminId,
          action: decision === 'APPROVE' ? 'DEPOSIT_APPROVED' : 'DEPOSIT_REJECTED',
          entityType: 'Deposit',
          entityId: deposit.id,
          metadata: { amount: deposit.amount.toString(), assetCode: deposit.asset.code, note: note?.trim() ?? null },
        },
      })

      return { id: deposit.id, status, message: decision === 'APPROVE' ? 'Deposit approved and credited' : 'Deposit rejected' }
    })
  }

  async getUserDepositAddresses(userId: string) {
    await this.requireUser(userId)
    return this.prisma.userDepositAddress.findMany({
      where: { userId },
      include: { asset: { select: { code: true, name: true } } },
      orderBy: [{ asset: { code: 'asc' } }, { network: 'asc' }],
    }).then((items) => items.map((item) => ({
      id: item.id,
      assetCode: item.asset.code,
      assetName: item.asset.name,
      network: item.network,
      address: item.address,
      updatedAt: item.updatedAt,
    })))
  }

  async setUserDepositAddress(adminId: string, userId: string, assetCode: string, network: string, address: string) {
    return this.prisma.$transaction(async (tx) => {
      await this.requireUser(userId, tx)
      const asset = await tx.asset.findFirst({ where: { code: assetCode.toUpperCase(), status: 'ACTIVE' } })
      if (!asset) throw new BadRequestException('Unsupported asset')
      const item = await tx.userDepositAddress.upsert({
        where: { userId_assetId_network: { userId, assetId: asset.id, network } },
        create: { userId, assetId: asset.id, network, address: address.trim() },
        update: { address: address.trim() },
      })
      await tx.walletSetupRequest.updateMany({
        where: { userId, assetId: asset.id, status: 'PENDING' },
        data: { status: 'READY', completedAt: new Date() },
      })
      await tx.auditLog.create({
        data: {
          actorUserId: adminId,
          action: 'DEPOSIT_ADDRESS_UPDATED',
          entityType: 'UserDepositAddress',
          entityId: item.id,
          metadata: { userId, assetCode: asset.code, network },
        },
      })
      return { id: item.id, assetCode: asset.code, assetName: asset.name, network: item.network, address: item.address, updatedAt: item.updatedAt }
    })
  }

  async getUserPriceOverrides(userId: string) {
    await this.requireUser(userId)
    const prices = await this.prisma.userAssetPrice.findMany({
      where: { userId },
      include: { asset: { select: { code: true } } },
    })
    return prices.map((item) => ({ assetCode: item.asset.code, price: item.price.toString(), updatedAt: item.updatedAt }))
  }

  async setUserPriceOverride(adminId: string, userId: string, assetCode: string, priceInput: number) {
    if (!Number.isFinite(priceInput) || priceInput <= 0 || priceInput > 1000000000000) {
      throw new BadRequestException('Enter a valid positive price')
    }
    return this.prisma.$transaction(async (tx) => {
      await this.requireUser(userId, tx)
      const asset = await tx.asset.findFirst({ where: { code: assetCode.toUpperCase(), status: 'ACTIVE' } })
      if (!asset) throw new BadRequestException('Unsupported asset')
      const item = await tx.userAssetPrice.upsert({
        where: { userId_assetId: { userId, assetId: asset.id } },
        create: { userId, assetId: asset.id, price: new Prisma.Decimal(priceInput), updatedByUserId: adminId },
        update: { price: new Prisma.Decimal(priceInput), updatedByUserId: adminId },
      })
      await tx.auditLog.create({
        data: {
          actorUserId: adminId,
          action: 'USER_ASSET_PRICE_UPDATED',
          entityType: 'UserAssetPrice',
          entityId: item.id,
          metadata: { userId, assetCode: asset.code, price: item.price.toString() },
        },
      })
      return { assetCode: asset.code, price: item.price.toString(), updatedAt: item.updatedAt }
    })
  }

  async clearUserPriceOverride(adminId: string, userId: string, assetCode: string) {
    await this.requireUser(userId)
    const asset = await this.prisma.asset.findFirst({ where: { code: assetCode.toUpperCase() } })
    if (!asset) throw new BadRequestException('Unsupported asset')
    await this.prisma.$transaction(async (tx) => {
      const existing = await tx.userAssetPrice.findUnique({ where: { userId_assetId: { userId, assetId: asset.id } } })
      if (!existing) return
      await tx.userAssetPrice.delete({ where: { id: existing.id } })
      await tx.auditLog.create({
        data: {
          actorUserId: adminId,
          action: 'USER_ASSET_PRICE_RESET',
          entityType: 'UserAssetPrice',
          entityId: existing.id,
          metadata: { userId, assetCode: asset.code },
        },
      })
    })
    return { assetCode: asset.code, message: 'Live market price restored for this user' }
  }

  private async requireUser(userId: string, client: Prisma.TransactionClient | PrismaService = this.prisma) {
    const user = await client.user.findFirst({ where: { id: userId, deletedAt: null }, select: { id: true } })
    if (!user) throw new NotFoundException('User was not found')
    return user
  }
}
