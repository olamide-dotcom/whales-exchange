import { Controller, Get } from '@nestjs/common'
import { P2PService } from './p2p.service'

@Controller('p2p')
export class P2PController {
  constructor(private readonly p2pService: P2PService) {}

  @Get('marketplace')
  async getMarketplace() {
    return this.p2pService.getMarketplace()
  }
}
