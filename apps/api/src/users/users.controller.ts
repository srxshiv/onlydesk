import { Body, Controller, Patch } from '@nestjs/common'
import { IsOptional, IsString, Matches, MaxLength } from 'class-validator'
import { UsersService } from './users.service'
import { CurrentUser } from '../common/decorators/current-user.decorator'
import type { RequestUser } from '../common/decorators/current-user.decorator'

class UpdateProfileDto {
  @IsString()
  @Matches(/^[a-z0-9_.-]{3,32}$/i, { message: 'username must be 3-32 chars: letters, numbers, _ . -' })
  username!: string

  @IsOptional()
  @IsString()
  @MaxLength(600)
  bio?: string

  @IsOptional()
  @IsString()
  @MaxLength(128)
  name?: string

  @IsOptional()
  @IsString()
  avatarUrl?: string
}

@Controller('users')
export class UsersController {
  constructor(private readonly users: UsersService) {}

  /** The Settings modal's save target. */
  @Patch('me')
  updateMe(@CurrentUser() user: RequestUser, @Body() dto: UpdateProfileDto) {
    return this.users.updateProfile(user.id, dto)
  }
}
