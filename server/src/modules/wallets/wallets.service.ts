import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common'
import { Prisma } from '@prisma/client'
import { PrismaService } from '../../common/prisma/prisma.service'

const SIMULATED_NETWORK = 'SIMULATED'

@Injectable()
export class WalletsService {
  constructor(private readonly prisma: PrismaService) {}

  async getSummary(userId: string) {
    const wallets = await this.prisma.wallet.findMany({
      where: { userId, status: 'ACTIVE' },
      include: { balances: { include: { asset: true } } },
      orderBy: { createdAt: 'asc' },
    })

    const [deposits, withdrawals, ledgerEntries] = await Promise.all([
      this.prisma.deposit.findMany({
        where: { wallet: { is: { userId } } },
        include: { asset: true, wallet: { select: { walletType: true } } },
        orderBy: { createdAt: 'desc' },
        take: 20,
      }),
      this.prisma.withdrawal.findMany({
        where: { wallet: { is: { userId } } },
        include: { asset: true, wallet: { select: { walletType: true } } },
        orderBy: { createdAt: 'desc' },
        take: 20,
      }),
      this.prisma.ledgerEntry.findMany({
        where: { wallet: { is: { userId } }, referenceType: 'ADMIN_TRANSACTION' },
        include: { asset: true, wallet: { select: { walletType: true } } },
        orderBy: { createdAt: 'desc' },
        take: 20,
      }),
    ])

    const activity = [
      ...deposits.map((entry) => ({
        id: entry.id,
        type: 'DEPOSIT',
        assetCode: entry.asset.code,
        amount: entry.amount.toString(),
        status: entry.status,
        reviewNote: entry.reviewNote,
        walletType: entry.wallet.walletType,
        createdAt: entry.createdAt,
      })),
      ...withdrawals.map((entry) => ({
        id: entry.id,
        type: 'WITHDRAWAL',
        assetCode: entry.asset.code,
        amount: entry.amount.toString(),
        status: entry.status,
        walletType: entry.wallet.walletType,
        createdAt: entry.createdAt,
      })),
      ...ledgerEntries.map((entry) => ({
        id: entry.id,
        type: entry.entryType,
        assetCode: entry.asset.code,
        amount: entry.amount.toString(),
        status: 'COMPLETED',
        direction: entry.direction,
        reviewNote: entry.description,
        walletType: entry.wallet.walletType,
        createdAt: entry.createdAt,
      })),
    ].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime()).slice(0, 20)

    return {
      wallets: wallets.map((wallet) => ({
        id: wallet.id,
        walletType: wallet.walletType,
        label: wallet.label,
        balances: wallet.balances.map((balance) => ({
          assetCode: balance.asset.code,
          assetName: balance.asset.name,
          available: balance.available.toString(),
          locked: balance.locked.toString(),
        })),
      })),
      activity,
    }
  }

  async getDepositAddresses(userId: string) {
    const addresses = await this.prisma.userDepositAddress.findMany({
      where: { userId },
      include: { asset: { select: { code: true, name: true } } },
      orderBy: [{ asset: { code: 'asc' } }, { network: 'asc' }],
    })
    return addresses.map((item) => ({
      id: item.id,
      assetCode: item.asset.code,
      assetName: item.asset.name,
      network: item.network,
      address: item.address,
      updatedAt: item.updatedAt,
    }))
  }

  async requestWalletSetup(userId: string, assetCode: string) {
    return this.prisma.$transaction(async (tx) => {
      const asset = await tx.asset.findFirst({ where: { code: assetCode.toUpperCase(), status: 'ACTIVE' } })
      if (!asset) throw new BadRequestException('Unsupported asset')

      const existingAddress = await tx.userDepositAddress.findFirst({ where: { userId, assetId: asset.id } })
      if (existingAddress) return { status: 'READY', message: 'A deposit address is already available for this coin.' }

      const existingRequest = await tx.walletSetupRequest.findUnique({
        where: { userId_assetId: { userId, assetId: asset.id } },
      })
      const request = await tx.walletSetupRequest.upsert({
        where: { userId_assetId: { userId, assetId: asset.id } },
        create: { userId, assetId: asset.id, status: 'PENDING', requestedAt: new Date() },
        update: existingRequest?.status === 'PENDING'
          ? {}
          : { status: 'PENDING', requestedAt: new Date(), completedAt: null },
      })

      if (existingRequest?.status !== 'PENDING') {
        const [requestingUser, adminUsers] = await Promise.all([
          tx.user.findUnique({ where: { id: userId }, select: { email: true } }),
          tx.userRole.findMany({ where: { role: { is: { name: 'ADMIN' } } }, select: { userId: true } }),
        ])
        if (adminUsers.length) {
          await tx.notification.createMany({
            data: adminUsers.map(({ userId: adminUserId }) => ({
              userId: adminUserId,
              type: 'WALLET_SETUP',
              title: 'Wallet setup needed',
              body: `${requestingUser?.email ?? userId} needs a ${asset.code} deposit address. Open Wallet setup in the admin dashboard.`,
            })),
          })
        }
      }

      return {
        id: request.id,
        status: request.status,
        assetCode: asset.code,
        message: `Waiting for an administrator to set up your ${asset.code} deposit address.`,
      }
    })
  }

  async requestDeposit(userId: string, assetCode: string, network: string, amountInput: number, txHash?: string) {
    const amount = new Prisma.Decimal(amountInput)

    return this.prisma.$transaction(async (tx) => {
      const [wallet, asset] = await Promise.all([
        tx.wallet.findFirst({ where: { userId, walletType: 'SPOT', status: 'ACTIVE' } }),
        tx.asset.findFirst({ where: { code: assetCode.toUpperCase(), status: 'ACTIVE' } }),
      ])
      if (!wallet) throw new NotFoundException('Simulation wallet was not found')
      if (!asset) throw new BadRequestException('Unsupported asset')
      const depositAddress = await tx.userDepositAddress.findUnique({
        where: { userId_assetId_network: { userId, assetId: asset.id, network } },
      })
      if (!depositAddress) throw new NotFoundException('A deposit address has not been assigned for this asset and network')

      const deposit = await tx.deposit.create({
        data: {
          walletId: wallet.id,
          assetId: asset.id,
          network,
          addressSnapshot: depositAddress.address,
          txHash: txHash?.trim() || null,
          amount,
          confirmations: 0,
          status: 'PENDING',
        },
      })

      const adminUsers = await tx.userRole.findMany({
        where: { role: { is: { name: 'ADMIN' } } },
        select: { userId: true },
      })
      if (adminUsers.length) {
        await tx.notification.createMany({
          data: adminUsers.map(({ userId: adminUserId }) => ({
            userId: adminUserId,
            type: 'DEPOSIT_REVIEW',
            title: 'Deposit needs review',
            body: `${amount.toString()} ${asset.code} on ${network} needs review. Deposit ID: ${deposit.id}.`,
          })),
        })
      }

      return {
        id: deposit.id,
        assetCode: asset.code,
        amount: amount.toString(),
        status: deposit.status,
        message: 'Deposit request sent to the admin for review. Your balance changes after approval.',
      }
    })
  }

  async simulateWithdrawal(userId: string, assetCode: string, amountInput: number, destination: string) {
    const amount = new Prisma.Decimal(amountInput)

    return this.prisma.$transaction(async (tx) => {
      const [wallet, asset] = await Promise.all([
        tx.wallet.findFirst({ where: { userId, walletType: 'SPOT', status: 'ACTIVE' } }),
        tx.asset.findFirst({ where: { code: assetCode.toUpperCase(), status: 'ACTIVE' } }),
      ])
      if (!wallet) throw new NotFoundException('Simulation wallet was not found')
      if (!asset) throw new BadRequestException('Unsupported asset')

      const debit = await tx.walletBalance.updateMany({
        where: {
          walletId: wallet.id,
          assetId: asset.id,
          available: { gte: amount },
        },
        data: { available: { decrement: amount } },
      })
      if (debit.count !== 1) throw new BadRequestException(`Insufficient available ${asset.code} balance`)

      const withdrawal = await tx.withdrawal.create({
        data: {
          walletId: wallet.id,
          assetId: asset.id,
          destination: destination.trim(),
          network: SIMULATED_NETWORK,
          amount,
          fee: 0,
          status: 'COMPLETED',
        },
      })
      const balance = await tx.walletBalance.findUniqueOrThrow({
        where: { walletId_assetId: { walletId: wallet.id, assetId: asset.id } },
      })
      await tx.ledgerEntry.create({
        data: {
          walletId: wallet.id,
          assetId: asset.id,
          entryType: 'WITHDRAWAL',
          direction: 'DEBIT',
          amount,
          balanceAfter: balance.available,
          referenceType: 'WITHDRAWAL',
          referenceId: withdrawal.id,
          description: 'Simulated withdrawal',
          actorUserId: userId,
          idempotencyKey: `simulated-withdrawal:${withdrawal.id}`,
        },
      })

      return {
        id: withdrawal.id,
        assetCode: asset.code,
        amount: amount.toString(),
        status: withdrawal.status,
        message: 'Simulated withdrawal completed. No real assets were sent.',
      }
    })
  }
}
