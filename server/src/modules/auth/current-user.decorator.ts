import { createParamDecorator, ExecutionContext } from '@nestjs/common'
import type { Request } from 'express'
import { AuthenticatedUser } from './auth.service'

export const CurrentUser = createParamDecorator((_data: unknown, context: ExecutionContext) => {
  return context.switchToHttp().getRequest<Request & { user: AuthenticatedUser }>().user
})
