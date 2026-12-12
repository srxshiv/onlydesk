import { Body, Controller, Get, Headers, Post, Req, Res, UnauthorizedException } from '@nestjs/common'
import { IsEmail, IsIn, IsOptional, IsString } from 'class-validator'
import { Request, Response } from 'express'
import type { AuthProvider } from '@onlydesk/shared-types'

class OAuthSyncDto {
  @IsIn(['google', 'facebook', 'github'])
  provider!: AuthProvider

  @IsEmail()
  email!: string

  @IsString()
  name!: string

  @IsOptional()
  @IsString()
  avatarUrl?: string
}
import { AuthService } from './auth.service'
import { SignInDto, SignUpDto } from './dto/auth.dto'
import { Public } from '../common/decorators/public.decorator'
import { CurrentUser } from '../common/decorators/current-user.decorator'
import type { RequestUser } from '../common/decorators/current-user.decorator'
import { UsersService } from '../users/users.service'
import { env } from '../env'

const cookieOpts = {
  httpOnly: true,
  secure: env.NODE_ENV === 'production',
  sameSite: 'lax' as const,
  domain: env.COOKIE_DOMAIN,
  path: '/',
}

@Controller('auth')
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly users: UsersService,
  ) {}

  @Public()
  @Post('sign-up')
  async signUp(@Body() dto: SignUpDto, @Res({ passthrough: true }) res: Response) {
    const { user, tokens } = await this.auth.signUp(dto)
    res.cookie('access_token', tokens.accessToken, cookieOpts)
    res.cookie('refresh_token', tokens.refreshToken, cookieOpts)
    return { user, tokens }
  }

  @Public()
  @Post('sign-in')
  async signIn(@Body() dto: SignInDto, @Res({ passthrough: true }) res: Response) {
    const { user, tokens } = await this.auth.signIn(dto)
    res.cookie('access_token', tokens.accessToken, cookieOpts)
    res.cookie('refresh_token', tokens.refreshToken, cookieOpts)
    return { user, tokens }
  }

  @Post('sign-out')
  signOut(@Res({ passthrough: true }) res: Response) {
    res.clearCookie('access_token', cookieOpts)
    res.clearCookie('refresh_token', cookieOpts)
    return { ok: true as const }
  }

  /**
   * Server-to-server bridge for NextAuth OAuth sign-ins: upserts the user and
   * returns NestJS tokens. Guarded by a shared secret — never callable from
   * browsers.
   */
  @Public()
  @Post('oauth-sync')
  async oauthSync(@Body() dto: OAuthSyncDto, @Headers('x-auth-sync-secret') secret: string) {
    if (!secret || secret !== env.AUTH_SYNC_SECRET) throw new UnauthorizedException()
    return this.auth.upsertOAuth({ provider: dto.provider, email: dto.email, name: dto.name, avatarUrl: dto.avatarUrl ?? null })
  }

  @Public()
  @Post('refresh')
  async refresh(@Req() req: Request, @Res({ passthrough: true }) res: Response, @Body() body?: { refreshToken?: string }) {
    // Browser flows carry the cookie; the NextAuth server bridge sends a body.
    const token = (req.cookies as Record<string, string> | undefined)?.refresh_token ?? body?.refreshToken
    if (!token) throw new UnauthorizedException()
    const tokens = await this.auth.refresh(token)
    res.cookie('access_token', tokens.accessToken, cookieOpts)
    res.cookie('refresh_token', tokens.refreshToken, cookieOpts)
    return tokens
  }

  @Get('me')
  me(@CurrentUser() user: RequestUser) {
    return this.users.findById(user.id)
  }
}
