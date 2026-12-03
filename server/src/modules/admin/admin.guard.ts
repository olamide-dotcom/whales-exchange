import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common'
import type { Request } from 'express'
import { PrismaService } from '../../common/prisma/prisma.service'
import { AuthenticatedUser } from '../auth/auth.service'

@Injectable()
export class AdminGuard implements CanActivate {
  constructor(private readonly prisma: PrismaService) {}

  async canActivate(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest<Request & { user?: AuthenticatedUser }>()
    if (!request.user) throw new ForbiddenException('Administrator access required')

    const adminRole = await this.prisma.userRole.findFirst({
      where: { userId: request.user.id, role: { is: { name: 'ADMIN' } } },
      select: { id: true },
    })
    if (!adminRole) throw new ForbiddenException('Administrator access required')
    return true
  }
}
