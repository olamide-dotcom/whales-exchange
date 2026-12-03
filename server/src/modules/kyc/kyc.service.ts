import { Injectable, NotFoundException } from '@nestjs/common'
import { PrismaService } from '../../common/prisma/prisma.service'

@Injectable()
export class KycService {
  constructor(private readonly prisma: PrismaService) {}

  async getStatus(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        kycStatus: true,
        phone: true,
        profiles: {
          select: {
            fullName: true,
            country: true,
            dateOfBirth: true,
            residentialAddress: true,
          },
        },
      },
    })
    if (!user) throw new NotFoundException('User was not found')

    const profile = user.profiles
    const personalDetailsComplete = Boolean(
      user.phone?.trim() && profile?.fullName?.trim() && profile?.country?.trim() && profile?.dateOfBirth && profile?.residentialAddress?.trim(),
    )

    return {
      status: user.kycStatus,
      personalDetailsComplete,
      documentReviewAvailable: false,
      steps: [
        { label: 'Personal details', status: personalDetailsComplete ? 'Complete' : 'Incomplete' },
        { label: 'Identity documents', status: 'Not available in this simulator' },
      ],
    }
  }
}
