import { Injectable } from '@nestjs/common'
import { PrismaService } from '../../common/prisma/prisma.service'

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async findById(userId: string) {
    return this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        status: true,
        kycStatus: true,
        accountLevel: true,
        createdAt: true,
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
  }

  async saveProfile(userId: string, input: {
    fullName: string
    phone: string
    country: string
    dateOfBirth: Date
    residentialAddress: string
  }) {
    return this.prisma.$transaction(async (tx) => {
      await tx.user.update({ where: { id: userId }, data: { phone: input.phone.trim() } })
      const profile = await tx.userProfile.upsert({
        where: { userId },
        create: {
          userId,
          fullName: input.fullName.trim(),
          country: input.country.trim(),
          dateOfBirth: input.dateOfBirth,
          residentialAddress: input.residentialAddress.trim(),
        },
        update: {
          fullName: input.fullName.trim(),
          country: input.country.trim(),
          dateOfBirth: input.dateOfBirth,
          residentialAddress: input.residentialAddress.trim(),
        },
      })
      return {
        fullName: profile.fullName,
        phone: input.phone.trim(),
        country: profile.country,
        dateOfBirth: profile.dateOfBirth,
        residentialAddress: profile.residentialAddress,
      }
    })
  }
}
