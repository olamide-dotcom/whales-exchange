import { Injectable } from '@nestjs/common'

@Injectable()
export class P2PService {
  async getMarketplace() {
    return {
      buys: [],
      sells: [],
      status: 'not-implemented',
    }
  }
}
