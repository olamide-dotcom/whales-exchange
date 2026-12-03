import { Module } from '@nestjs/common'
import { ConfigModule } from '@nestjs/config'
import { PrismaModule } from './common/prisma/prisma.module'
import { AuthModule } from './modules/auth/auth.module'
import { UsersModule } from './modules/users/users.module'
import { WalletsModule } from './modules/wallets/wallets.module'
import { MarketsModule } from './modules/markets/markets.module'
import { TradingModule } from './modules/trading/trading.module'
import { P2PModule } from './modules/p2p/p2p.module'
import { KycModule } from './modules/kyc/kyc.module'
import { AdminModule } from './modules/admin/admin.module'
import { HealthController } from './health.controller'

@Module({
  controllers: [HealthController],
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    PrismaModule,
    AuthModule,
    UsersModule,
    WalletsModule,
    MarketsModule,
    TradingModule,
    P2PModule,
    KycModule,
    AdminModule,
  ],
})
export class AppModule {}
