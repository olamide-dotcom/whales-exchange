import { Module } from '@nestjs/common'
import { AuthModule } from '../auth/auth.module'
import { PrismaModule } from '../../common/prisma/prisma.module'
import { KycController } from './kyc.controller'
import { KycService } from './kyc.service'

@Module({
  imports: [AuthModule, PrismaModule],
  controllers: [KycController],
  providers: [KycService],
})
export class KycModule {}
