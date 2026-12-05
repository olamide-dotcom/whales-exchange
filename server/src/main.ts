import { NestFactory } from '@nestjs/core'
import { ValidationPipe } from '@nestjs/common'
import { AppModule } from './app.module'
import helmet from 'helmet'
import cookieParser from 'cookie-parser'

async function bootstrap() {
  const app = await NestFactory.create(AppModule)
  const isProduction = process.env.NODE_ENV === 'production'
  const configuredOrigins = process.env.FRONTEND_ORIGINS ?? process.env.FRONTEND_ORIGIN
  const allowedOrigins = (configuredOrigins ?? (isProduction ? '' : 'http://localhost:5173'))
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
