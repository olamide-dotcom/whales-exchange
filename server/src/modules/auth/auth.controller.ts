import { Body, Controller, Get, Post, Res, UseGuards } from '@nestjs/common'
import { IsEmail, IsNotEmpty, MaxLength, MinLength } from 'class-validator'
import type { Response } from 'express'
import { CurrentUser } from './current-user.decorator'
import { AuthGuard } from './auth.guard'
import { AuthenticatedUser, AuthService } from './auth.service'

class RegisterDto {
  @IsEmail()
  email!: string

  @IsNotEmpty()
  @MinLength(8)
  @MaxLength(128)
  password!: string
}

class LoginDto {
  @IsEmail()
  email!: string

  @IsNotEmpty()
  @MaxLength(128)
  password!: string
}

const COOKIE_NAME = 'whales_session'
const COOKIE_MAX_AGE = 12 * 60 * 60 * 1000

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('register')
  async register(@Body() dto: RegisterDto, @Res({ passthrough: true }) response: Response) {
    const session = await this.authService.register(dto.email, dto.password)
    this.setSessionCookie(response, session.token)
    return { user: session.user }
  }

  @Post('login')
  async login(@Body() dto: LoginDto, @Res({ passthrough: true }) response: Response) {
    const session = await this.authService.login(dto.email, dto.password)
    this.setSessionCookie(response, session.token)
    return { user: session.user }
  }

  @Get('me')
  @UseGuards(AuthGuard)
  me(@CurrentUser() user: AuthenticatedUser) {
    return { id: user.id, email: user.email, isAdmin: user.isAdmin }
  }

  @Post('logout')
  @UseGuards(AuthGuard)
  async logout(@CurrentUser() user: AuthenticatedUser, @Res({ passthrough: true }) response: Response) {
    await this.authService.revokeSession(user.sessionId, user.id)
    response.clearCookie(COOKIE_NAME, this.cookieOptions())
    return { ok: true }
  }

  private setSessionCookie(response: Response, token: string) {
    response.cookie(COOKIE_NAME, token, {
      ...this.cookieOptions(),
      maxAge: COOKIE_MAX_AGE,
    })
  }

  private cookieOptions() {
    const sameSite = process.env.COOKIE_SAME_SITE === 'none' ? 'none' : 'lax'
    return {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production' || sameSite === 'none',
      sameSite: sameSite as 'lax' | 'none',
      path: '/',
    }
  }
}
