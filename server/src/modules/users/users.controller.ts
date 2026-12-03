import { BadRequestException, Body, Controller, Get, Patch, UseGuards } from '@nestjs/common'
import { IsDateString, IsString, MaxLength, MinLength } from 'class-validator'
import { AuthGuard } from '../auth/auth.guard'
import { AuthenticatedUser } from '../auth/auth.service'
import { CurrentUser } from '../auth/current-user.decorator'
import { UsersService } from './users.service'

class ProfileDto {
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  fullName!: string

  @IsString()
  @MinLength(5)
  @MaxLength(32)
  phone!: string

  @IsString()
  @MinLength(2)
  @MaxLength(80)
  country!: string

  @IsDateString()
  dateOfBirth!: string

  @IsString()
  @MinLength(5)
  @MaxLength(240)
  residentialAddress!: string
}

@Controller('users')
@UseGuards(AuthGuard)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get('me')
  async findMe(@CurrentUser() user: AuthenticatedUser) {
    return this.usersService.findById(user.id)
  }

  @Patch('me/profile')
  saveProfile(@CurrentUser() user: AuthenticatedUser, @Body() dto: ProfileDto) {
    const dateOfBirth = new Date(dto.dateOfBirth)
    if ([dto.fullName, dto.phone, dto.country, dto.residentialAddress].some((value) => !value.trim())) {
      throw new BadRequestException('Complete each required profile field')
    }
    if (!Number.isFinite(dateOfBirth.getTime()) || dateOfBirth > new Date()) {
      throw new BadRequestException('Enter a valid date of birth')
    }
    return this.usersService.saveProfile(user.id, { ...dto, dateOfBirth })
  }
}
