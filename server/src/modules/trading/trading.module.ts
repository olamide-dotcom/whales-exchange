import { Module } from '@nestjs/common'
import { AuthModule } from '../auth/auth.module'
import { TradingController } from './trading.controller'
import { TradingService } from './trading.service'

@Module({
  imports: [AuthModule],
  controllers: [TradingController],
  providers: [TradingService],
})
export class TradingModule {}
