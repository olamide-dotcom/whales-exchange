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

  async getUserTransactions(userId: string) {
    await this.requireUser(userId)
    const entries = await this.prisma.ledgerEntry.findMany({
      where: { wallet: { is: { userId } } },
      include: { asset: { select: { code: true, name: true } }, wallet: { select: { walletType: true } } },
      orderBy: { createdAt: 'desc' },
      take: 100,
    })
    return entries.map((entry) => ({
      id: entry.id,
      entryType: entry.entryType,
      direction: entry.direction,
      assetCode: entry.asset.code,
      assetName: entry.asset.name,
      walletType: entry.wallet.walletType,
      amount: entry.amount.toString(),
      description: entry.description,
      balanceAfter: entry.balanceAfter.toString(),
      createdAt: entry.createdAt,
    }))
  }

  async createUserTransaction(adminId: string, userId: string, dto: {
    entryType: 'DEMO_CREDIT' | 'DEPOSIT' | 'WITHDRAWAL' | 'TRANSFER' | 'TRADE' | 'P2P_ESCROW' | 'P2P_RELEASE' | 'EARN' | 'FEE'
    direction: 'CREDIT' | 'DEBIT'
    assetCode: string
    walletType: 'SPOT' | 'FUNDING' | 'FUTURES' | 'P2P' | 'EARN'
    amount: number
    description?: string
  }) {
    return this.prisma.$transaction(async (tx) => {
      await this.requireUser(userId, tx)
      const amount = new Prisma.Decimal(dto.amount)
      const [asset, wallet] = await Promise.all([
        tx.asset.findFirst({ where: { code: dto.assetCode.toUpperCase(), status: 'ACTIVE' } }),
        tx.wallet.findFirst({ where: { userId, walletType: dto.walletType, status: 'ACTIVE' } }),
      ])
      if (!asset) throw new BadRequestException('Unsupported asset')
      if (!wallet) throw new NotFoundException(`${dto.walletType} wallet was not found`)

      let balance = await tx.walletBalance.findUnique({ where: { walletId_assetId: { walletId: wallet.id, assetId: asset.id } } })
      if (!balance) balance = await tx.walletBalance.create({ data: { walletId: wallet.id, assetId: asset.id, available: 0, locked: 0 } })

      if (dto.direction === 'CREDIT') {
        balance = await tx.walletBalance.update({ where: { id: balance.id }, data: { available: { increment: amount } } })
      } else {
        const debit = await tx.walletBalance.updateMany({ where: { id: balance.id, available: { gte: amount } }, data: { available: { decrement: amount } } })
        if (!debit.count) throw new BadRequestException(`Insufficient available ${asset.code} balance`)
        balance = await tx.walletBalance.findUniqueOrThrow({ where: { id: balance.id } })
      }

      const entry = await tx.ledgerEntry.create({
        data: {
          walletId: wallet.id,
          assetId: asset.id,
          entryType: dto.entryType,
          direction: dto.direction,
          amount,
          balanceAfter: balance.available,
          referenceType: 'ADMIN_TRANSACTION',
          referenceId: `admin:${adminId}:${Date.now()}`,
          description: dto.description?.trim() || `${dto.entryType.replace('_', ' ')} adjusted by administrator`,
          actorUserId: adminId,
        },
      })
      await tx.auditLog.create({ data: { actorUserId: adminId, action: 'WALLET_TRANSACTION_CREATED', entityType: 'LedgerEntry', entityId: entry.id, metadata: { userId, assetCode: asset.code, walletType: dto.walletType, direction: dto.direction, amount: amount.toString() } } })
      return { id: entry.id, message: 'Transaction added to wallet history' }
    })
  }

  async updateUserTransaction(adminId: string, userId: string, transactionId: string, dto: {
    entryType: 'DEMO_CREDIT' | 'DEPOSIT' | 'WITHDRAWAL' | 'TRANSFER' | 'TRADE' | 'P2P_ESCROW' | 'P2P_RELEASE' | 'EARN' | 'FEE'
    direction: 'CREDIT' | 'DEBIT'
    assetCode: string
    walletType: 'SPOT' | 'FUNDING' | 'FUTURES' | 'P2P' | 'EARN'
    amount: number
    description?: string
  }) {
    return this.prisma.$transaction(async (tx) => {
      const old = await tx.ledgerEntry.findFirst({ where: { id: transactionId, wallet: { is: { userId } } }, include: { wallet: true, asset: true } })
      if (!old) throw new NotFoundException('Transaction was not found')

      if (old.direction === 'CREDIT') {
        const reverse = await tx.walletBalance.updateMany({ where: { walletId: old.walletId, assetId: old.assetId, available: { gte: old.amount } }, data: { available: { decrement: old.amount } } })
        if (!reverse.count) throw new BadRequestException('The old credit cannot be reversed from the current balance')
      } else {
        await tx.walletBalance.updateMany({ where: { walletId: old.walletId, assetId: old.assetId }, data: { available: { increment: old.amount } } })
      }

      const [asset, wallet] = await Promise.all([
        tx.asset.findFirst({ where: { code: dto.assetCode.toUpperCase(), status: 'ACTIVE' } }),
        tx.wallet.findFirst({ where: { userId, walletType: dto.walletType, status: 'ACTIVE' } }),
      ])
      if (!asset) throw new BadRequestException('Unsupported asset')
      if (!wallet) throw new NotFoundException(`${dto.walletType} wallet was not found`)
      let balance = await tx.walletBalance.findUnique({ where: { walletId_assetId: { walletId: wallet.id, assetId: asset.id } } })
      if (!balance) balance = await tx.walletBalance.create({ data: { walletId: wallet.id, assetId: asset.id, available: 0, locked: 0 } })
      const amount = new Prisma.Decimal(dto.amount)
      if (dto.direction === 'CREDIT') {
        balance = await tx.walletBalance.update({ where: { id: balance.id }, data: { available: { increment: amount } } })
      } else {
        const debit = await tx.walletBalance.updateMany({ where: { id: balance.id, available: { gte: amount } }, data: { available: { decrement: amount } } })
        if (!debit.count) throw new BadRequestException(`Insufficient available ${asset.code} balance`)
        balance = await tx.walletBalance.findUniqueOrThrow({ where: { id: balance.id } })
      }

      const updated = await tx.ledgerEntry.update({ where: { id: old.id }, data: { walletId: wallet.id, assetId: asset.id, entryType: dto.entryType, direction: dto.direction, amount, balanceAfter: balance.available, description: dto.description?.trim() || null } })
      await tx.auditLog.create({ data: { actorUserId: adminId, action: 'WALLET_TRANSACTION_UPDATED', entityType: 'LedgerEntry', entityId: old.id, metadata: { userId, amount: amount.toString(), assetCode: asset.code } } })
      return { id: updated.id, message: 'Transaction history updated' }
    })
  }

  async deleteUserTransaction(adminId: string, userId: string, transactionId: string) {
    return this.prisma.$transaction(async (tx) => {
      const entry = await tx.ledgerEntry.findFirst({ where: { id: transactionId, wallet: { is: { userId } } }, include: { asset: { select: { code: true } } } })
      if (!entry) throw new NotFoundException('Transaction was not found')
      if (entry.direction === 'CREDIT') {
        const reverse = await tx.walletBalance.updateMany({ where: { walletId: entry.walletId, assetId: entry.assetId, available: { gte: entry.amount } }, data: { available: { decrement: entry.amount } } })
        if (!reverse.count) throw new BadRequestException('The credit transaction cannot be reversed from the current balance')
      } else {
        await tx.walletBalance.updateMany({ where: { walletId: entry.walletId, assetId: entry.assetId }, data: { available: { increment: entry.amount } } })
      }
      await tx.ledgerEntry.delete({ where: { id: transactionId } })
      await tx.auditLog.create({ data: { actorUserId: adminId, action: 'WALLET_TRANSACTION_DELETED', entityType: 'LedgerEntry', entityId: transactionId, metadata: { userId, assetCode: entry.asset.code } } })
      return { id: transactionId, message: 'Transaction removed from wallet history' }
    })
  }

  async getUserBalances(userId: string) {
    await this.requireUser(userId)
    const wallet = await this.prisma.wallet.findFirst({ where: { userId, walletType: 'SPOT', status: 'ACTIVE' } })
    if (!wallet) return []
    const balances = await this.prisma.walletBalance.findMany({ where: { walletId: wallet.id }, include: { asset: { select: { code: true, name: true } } }, orderBy: { asset: { code: 'asc' } } })
    return balances.map((item) => ({ assetCode: item.asset.code, assetName: item.asset.name, available: item.available.toString(), locked: item.locked.toString() }))
  }

  async setUserBalance(adminId: string, userId: string, assetCode: string, amountInput: number) {
    if (!Number.isFinite(amountInput) || amountInput < 0) throw new BadRequestException('Enter a valid balance')
    return this.prisma.$transaction(async (tx) => {
      await this.requireUser(userId, tx)
      const [asset, wallet] = await Promise.all([
        tx.asset.findFirst({ where: { code: assetCode.toUpperCase(), status: 'ACTIVE' } }),
        tx.wallet.findFirst({ where: { userId, walletType: 'SPOT', status: 'ACTIVE' } }),
      ])
      if (!asset) throw new BadRequestException('Unsupported asset')
      if (!wallet) throw new NotFoundException('Spot wallet was not found')
      const balance = await tx.walletBalance.upsert({
        where: { walletId_assetId: { walletId: wallet.id, assetId: asset.id } },
        create: { walletId: wallet.id, assetId: asset.id, available: new Prisma.Decimal(amountInput), locked: 0 },
        update: { available: new Prisma.Decimal(amountInput) },
      })
      await tx.ledgerEntry.create({
        data: { walletId: wallet.id, assetId: asset.id, entryType: 'DEMO_CREDIT', direction: 'CREDIT', amount: new Prisma.Decimal(amountInput), balanceAfter: balance.available, referenceType: 'ADMIN_BALANCE', referenceId: `admin-balance:${wallet.id}:${asset.id}:${Date.now()}`, description: 'Available balance adjusted by administrator', actorUserId: adminId },
      })
      await tx.auditLog.create({ data: { actorUserId: adminId, action: 'USER_BALANCE_UPDATED', entityType: 'WalletBalance', entityId: balance.id, metadata: { userId, assetCode: asset.code, amount: amountInput } } })
      return { assetCode: asset.code, assetName: asset.name, available: balance.available.toString(), locked: balance.locked.toString() }
    })
  }

  private async requireUser(userId: string, client: Prisma.TransactionClient | PrismaService = this.prisma) {
    const user = await client.user.findFirst({ where: { id: userId, deletedAt: null }, select: { id: true } })
    if (!user) throw new NotFoundException('User was not found')
    return user
  }
}
