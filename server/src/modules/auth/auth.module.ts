import { Module } from '@nestjs/common'
import { ConfigModule, ConfigService } from '@nestjs/config'
import { JwtModule } from '@nestjs/jwt'
import { PrismaModule } from '../../common/prisma/prisma.module'
import { AuthGuard } from './auth.guard'
import { AuthService } from './auth.service'
import { AuthController } from './auth.controller'

@Module({
  imports: [
    PrismaModule,
    ConfigModule,
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const secret = config.get<string>('JWT_SECRET')
        if (process.env.NODE_ENV === 'production' && (!secret || secret.length < 32 || secret.includes('replace-this'))) {
          throw new Error('Set JWT_SECRET to a private random value of at least 32 characters in production.')
        }
        return {
          secret: secret ?? 'local-simulation-secret-change-before-deploying',
          signOptions: { expiresIn: '12h' },
        }
      },
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService, AuthGuard],
  exports: [AuthGuard],
})
export class AuthModule {}
