import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common'
import { JwtService } from '@nestjs/jwt'
import type { Request } from 'express'
import { PrismaService } from '../../common/prisma/prisma.service'
import { AuthenticatedUser } from './auth.service'

type SessionRequest = Request & { user?: AuthenticatedUser }
type SessionPayload = { sub?: string; sid?: string }

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly jwt: JwtService,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<SessionRequest>()
    const cookieToken = request.cookies?.whales_session
    const header = request.headers.authorization
    const token = cookieToken ?? (header?.startsWith('Bearer ') ? header.slice(7) : undefined)

    if (!token) throw new UnauthorizedException('Please sign in to continue')

    try {
      const payload = await this.jwt.verifyAsync<SessionPayload>(token)
      if (!payload.sub || !payload.sid) throw new UnauthorizedException()

      const session = await this.prisma.userSession.findUnique({
        where: { id: payload.sid },
        include: {
          user: {
            select: {
              id: true,
              email: true,
              status: true,
              deletedAt: true,
              roles: { select: { role: { select: { name: true } } } },
            },
          },
        },
      })

      if (
        !session ||
        session.userId !== payload.sub ||
        session.revokedAt ||
        session.expiresAt <= new Date() ||
        session.user.status !== 'ACTIVE' ||
        session.user.deletedAt
      ) {
        throw new UnauthorizedException('Session has expired. Please sign in again.')
      }

      request.user = {
        id: session.user.id,
        email: session.user.email,
        sessionId: session.id,
        isAdmin: session.user.roles.some(({ role }) => role.name === 'ADMIN'),
      }
      return true
    } catch (error) {
      if (error instanceof UnauthorizedException) throw error
      throw new UnauthorizedException('Session has expired. Please sign in again.')
    }
  }
}
