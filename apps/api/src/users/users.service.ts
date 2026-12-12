import { ConflictException, Injectable, NotFoundException } from '@nestjs/common'
import { InjectRepository } from '@nestjs/typeorm'
import { Repository } from 'typeorm'
import type { SessionUser, AuthProvider } from '@onlydesk/shared-types'
import { UserEntity } from './entities/user.entity'

const toSessionUser = (u: UserEntity): SessionUser => ({
  id: u.id,
  email: u.email,
  name: u.name,
  username: u.username,
  bio: u.bio,
  avatarUrl: u.avatarUrl,
  providers: u.providers as AuthProvider[],
  createdAt: u.createdAt.toISOString(),
  updatedAt: u.updatedAt.toISOString(),
})

@Injectable()
export class UsersService {
  constructor(@InjectRepository(UserEntity) private readonly repo: Repository<UserEntity>) {}

  async findById(id: string): Promise<SessionUser> {
    const u = await this.repo.findOne({ where: { id } })
    if (!u) throw new NotFoundException()
    return toSessionUser(u)
  }

  async findByEmail(email: string): Promise<UserEntity | null> {
    return this.repo.findOne({ where: { email } })
  }

  async create(input: { email: string; name: string; passwordHash?: string | null; providers: AuthProvider[]; avatarUrl?: string | null }): Promise<UserEntity> {
    const e = this.repo.create({
      email: input.email,
      name: input.name,
      passwordHash: input.passwordHash ?? null,
      providers: input.providers,
      avatarUrl: input.avatarUrl ?? null,
    })
    return this.repo.save(e)
  }

  /** Profile fields the Settings modal owns. Username collisions → 409. */
  async updateProfile(userId: string, patch: { username: string; bio?: string; name?: string; avatarUrl?: string | null }): Promise<SessionUser> {
    const u = await this.repo.findOne({ where: { id: userId } })
    if (!u) throw new NotFoundException()
    const taken = await this.repo.findOne({ where: { username: patch.username } })
    if (taken && taken.id !== userId) throw new ConflictException('That username is taken')
    u.username = patch.username
    if (patch.bio !== undefined) u.bio = patch.bio
    if (patch.name) u.name = patch.name
    if (patch.avatarUrl !== undefined) u.avatarUrl = patch.avatarUrl
    await this.repo.save(u)
    return this.findById(userId)
  }

  async addProvider(userId: string, provider: AuthProvider): Promise<void> {
    const u = await this.repo.findOne({ where: { id: userId } })
    if (!u) throw new NotFoundException()
    if (!u.providers.includes(provider)) {
      u.providers = [...u.providers, provider]
      await this.repo.save(u)
    }
  }
}
