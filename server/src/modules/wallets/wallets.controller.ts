import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common'
import { Type } from 'class-transformer'
import { IsIn, IsNumber, IsOptional, IsString, Max, MaxLength, Min, MinLength } from 'class-validator'
import { AuthGuard } from '../auth/auth.guard'
import { AuthenticatedUser } from '../auth/auth.service'
import { CurrentUser } from '../auth/current-user.decorator'
import { WalletsService } from './wallets.service'

const SUPPORTED_ASSETS = ['USDT', 'BTC', 'ETH', 'SOL', 'BNB', 'XRP', 'ADA', 'DOGE', 'AVAX']

class SimulationAmountDto {
  @IsIn(SUPPORTED_ASSETS)
  assetCode!: string

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 8 })
  @Min(0.00000001)
  @Max(10000000)
  amount!: number
}

class SimulatedWithdrawalDto extends SimulationAmountDto {
  @IsString()
  @MinLength(3)
  @MaxLength(120)
  destination!: string
}

class DepositRequestDto extends SimulationAmountDto {
  @IsString()
  @MinLength(2)
  @MaxLength(80)
  network!: string

  @IsOptional()
  @IsString()
  @MaxLength(160)
  txHash?: string
}

class WalletSetupRequestDto {
  @IsIn(SUPPORTED_ASSETS)
  assetCode!: string
}

@Controller('wallets')
@UseGuards(AuthGuard)
export class WalletsController {
  constructor(private readonly walletsService: WalletsService) {}

  @Get('summary')
  getSummary(@CurrentUser() user: AuthenticatedUser) {
    return this.walletsService.getSummary(user.id)
  }

  @Get('deposit-addresses')
  getDepositAddresses(@CurrentUser() user: AuthenticatedUser) {
    return this.walletsService.getDepositAddresses(user.id)
  }

  @Post('deposit-addresses/setup-requests')
  requestDepositAddressSetup(@CurrentUser() user: AuthenticatedUser, @Body() dto: WalletSetupRequestDto) {
    return this.walletsService.requestWalletSetup(user.id, dto.assetCode)
  }

  @Post('deposits/request')
  requestDeposit(@CurrentUser() user: AuthenticatedUser, @Body() dto: DepositRequestDto) {
    return this.walletsService.requestDeposit(user.id, dto.assetCode, dto.network, dto.amount, dto.txHash)
  }

  @Post('withdrawals/simulate')
  simulateWithdrawal(@CurrentUser() user: AuthenticatedUser, @Body() dto: SimulatedWithdrawalDto) {
    return this.walletsService.simulateWithdrawal(user.id, dto.assetCode, dto.amount, dto.destination)
  }
}
