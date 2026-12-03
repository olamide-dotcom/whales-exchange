import { Controller, Get, UseGuards } from '@nestjs/common'
import { AuthGuard } from '../auth/auth.guard'
import { AuthenticatedUser } from '../auth/auth.service'
import { CurrentUser } from '../auth/current-user.decorator'
import { KycService } from './kyc.service'

@Controller('kyc')
@UseGuards(AuthGuard)
export class KycController {
  constructor(private readonly kycService: KycService) {}

  @Get('status')
  async status(@CurrentUser() user: AuthenticatedUser) {
    return this.kycService.getStatus(user.id)
  }
}
