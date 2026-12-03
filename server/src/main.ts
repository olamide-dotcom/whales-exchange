import { NestFactory } from '@nestjs/core'
import { ValidationPipe } from '@nestjs/common'
import type { NestExpressApplication } from '@nestjs/platform-express'
import { join } from 'node:path'
import { AppModule } from './app.module'
import helmet from 'helmet'
import cookieParser from 'cookie-parser'

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule)
  const isProduction = process.env.NODE_ENV === 'production'
  const configuredOrigins = process.env.FRONTEND_ORIGINS ?? process.env.FRONTEND_ORIGIN
  const hostingOrigin = process.env.RENDER_EXTERNAL_URL
  const allowedOrigins = (configuredOrigins ?? (isProduction ? hostingOrigin ?? '' : 'http://localhost:5173'))
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean)

  if (isProduction && !allowedOrigins.length) {
    throw new Error('Set FRONTEND_ORIGINS to the deployed website origin before starting the API.')
  }

  app.enableCors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) callback(null, true)
      else callback(new Error('This website origin is not allowed by the API CORS settings.'))
    },
    credentials: true,
  })

  app.setGlobalPrefix('api')

  app.use(helmet())
  app.use(cookieParser())

  if (isProduction && process.env.SERVE_FRONTEND !== 'false') {
    const frontendDirectory = join(__dirname, '../../dist')
    app.useStaticAssets(frontendDirectory)
    app.use((request, response, next) => {
      if (request.method !== 'GET' || request.path === '/api' || request.path.startsWith('/api/')) {
        next()
        return
      }
      response.sendFile(join(frontendDirectory, 'index.html'))
    })
  }

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  )

  await app.listen(process.env.PORT ?? 4000)
}

bootstrap()
