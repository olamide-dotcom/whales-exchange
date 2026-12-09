import { Body, Controller, Delete, Get, Param, Post, Put, Query, UseGuards } from '@nestjs/common'
import { Type } from 'class-transformer'
import { IsIn, IsNumber, IsOptional, IsString, Max, MaxLength, Min, MinLength } from 'class-validator'
import { AuthGuard } from '../auth/auth.guard'
import { AuthenticatedUser } from '../auth/auth.service'
import { CurrentUser } from '../auth/current-user.decorator'
import { AdminGuard } from './admin.guard'
import { AdminService } from './admin.service'

class DepositDecisionDto {
  @IsIn(['APPROVE', 'REJECT'])
  decision!: 'APPROVE' | 'REJECT'

  @IsOptional()
  @IsString()
  @MaxLength(300)
  note?: string
}

class DepositAddressDto {
  @IsString()
  @MinLength(2)
  @MaxLength(12)
  assetCode!: string

  @IsString()
  @MinLength(2)
  @MaxLength(80)
  network!: string

  @IsString()
  @MinLength(3)
  @MaxLength(180)
  address!: string
}

class UserPriceDto {
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 8 })
  @Min(0.00000001)
  @Max(1000000000000)
  price!: number
}

class AdminTransactionDto {
  @IsIn(['DEMO_CREDIT', 'DEPOSIT', 'WITHDRAWAL', 'TRANSFER', 'TRADE', 'P2P_ESCROW', 'P2P_RELEASE', 'EARN', 'FEE'])
  entryType!: 'DEMO_CREDIT' | 'DEPOSIT' | 'WITHDRAWAL' | 'TRANSFER' | 'TRADE' | 'P2P_ESCROW' | 'P2P_RELEASE' | 'EARN' | 'FEE'

  @IsIn(['CREDIT', 'DEBIT'])
  direction!: 'CREDIT' | 'DEBIT'

  @IsString()
  @IsIn(['USDT', 'BTC', 'ETH', 'SOL', 'BNB', 'XRP', 'ADA', 'DOGE', 'AVAX'])
  assetCode!: string

  @IsString()
  @IsIn(['SPOT', 'FUNDING', 'FUTURES', 'P2P', 'EARN'])
  walletType!: 'SPOT' | 'FUNDING' | 'FUTURES' | 'P2P' | 'EARN'

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 8 })
  @Min(0.00000001)
  @Max(1000000000000)
  amount!: number

  @IsOptional()
  @IsString()
  @MaxLength(300)
  description?: string
}

class UserBalanceDto {
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 8 })
  @Min(0)
  @Max(1000000000000)
  amount!: number
}

@Controller('admin')
@UseGuards(AuthGuard, AdminGuard)
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get('summary')
  getSummary() {
    return this.adminService.getAuditSummary()
  }

  @Get('users')
  getUsers(@Query('search') search?: string) {
    return this.adminService.getUsers(search)
  }

  @Get('deposits/pending')
  getPendingDeposits() {
    return this.adminService.getPendingDeposits()
  }

  @Get('wallet-setup-requests')
  getPendingWalletSetups() {
    return this.adminService.getPendingWalletSetups()
  }

  @Post('deposits/:id/decision')
  decideDeposit(@CurrentUser() admin: AuthenticatedUser, @Param('id') id: string, @Body() dto: DepositDecisionDto) {
    return this.adminService.decideDeposit(admin.id, id, dto.decision, dto.note)
  }

  @Get('users/:userId/deposit-addresses')
  getUserDepositAddresses(@Param('userId') userId: string) {
    return this.adminService.getUserDepositAddresses(userId)
  }

  @Put('users/:userId/deposit-addresses')
  setUserDepositAddress(@CurrentUser() admin: AuthenticatedUser, @Param('userId') userId: string, @Body() dto: DepositAddressDto) {
    return this.adminService.setUserDepositAddress(admin.id, userId, dto.assetCode, dto.network, dto.address)
  }

  @Get('users/:userId/price-overrides')
  getUserPriceOverrides(@Param('userId') userId: string) {
    return this.adminService.getUserPriceOverrides(userId)
  }

  @Put('users/:userId/price-overrides/:assetCode')
  setUserPriceOverride(
    @CurrentUser() admin: AuthenticatedUser,
    @Param('userId') userId: string,
    @Param('assetCode') assetCode: string,
    @Body() dto: UserPriceDto,
  ) {
    return this.adminService.setUserPriceOverride(admin.id, userId, assetCode, dto.price)
  }

  @Delete('users/:userId/price-overrides/:assetCode')
  clearUserPriceOverride(@CurrentUser() admin: AuthenticatedUser, @Param('userId') userId: string, @Param('assetCode') assetCode: string) {
    return this.adminService.clearUserPriceOverride(admin.id, userId, assetCode)
  }

  @Get('users/:userId/transactions')
  getUserTransactions(@Param('userId') userId: string) {
    return this.adminService.getUserTransactions(userId)
  }

  @Post('users/:userId/transactions')
  createUserTransaction(@CurrentUser() admin: AuthenticatedUser, @Param('userId') userId: string, @Body() dto: AdminTransactionDto) {
    return this.adminService.createUserTransaction(admin.id, userId, dto)
  }

  @Put('users/:userId/transactions/:transactionId')
  updateUserTransaction(@CurrentUser() admin: AuthenticatedUser, @Param('userId') userId: string, @Param('transactionId') transactionId: string, @Body() dto: AdminTransactionDto) {
    return this.adminService.updateUserTransaction(admin.id, userId, transactionId, dto)
  }

  @Delete('users/:userId/transactions/:transactionId')
  deleteUserTransaction(@CurrentUser() admin: AuthenticatedUser, @Param('userId') userId: string, @Param('transactionId') transactionId: string) {
    return this.adminService.deleteUserTransaction(admin.id, userId, transactionId)
  }

  @Get('users/:userId/balances')
  getUserBalances(@Param('userId') userId: string) {
    return this.adminService.getUserBalances(userId)
  }

  @Put('users/:userId/balances/:assetCode')
  setUserBalance(@CurrentUser() admin: AuthenticatedUser, @Param('userId') userId: string, @Param('assetCode') assetCode: string, @Body() dto: UserBalanceDto) {
    return this.adminService.setUserBalance(admin.id, userId, assetCode, dto.amount)
  }
}
