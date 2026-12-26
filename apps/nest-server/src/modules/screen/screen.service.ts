import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common'
import { InjectRepository } from '@nestjs/typeorm'
import { Repository } from 'typeorm'
import { Screen } from './entities/screen.entity'
import { ScreenVersion } from './entities/screen-version.entity'
import { CreateScreenDto, UpdateScreenDto } from './dto/screen.dto'

/**
 * 大屏草稿服务
 * 负责草稿持久化、版本快照与版本恢复，所有操作按 ownerId 做归属校验
 */
@Injectable()
export class ScreenService {
  constructor(
    @InjectRepository(Screen)
    private screenRepository: Repository<Screen>,
    @InjectRepository(ScreenVersion)
    private versionRepository: Repository<ScreenVersion>
  ) {}

  /** 创建草稿并写入初始版本 v1 */
  async create(dto: CreateScreenDto, userId: number) {
    const schema = dto.schema ?? {}
    const screen = this.screenRepository.create({
      name: dto.name || schema.name || '未命名大屏',
      description: dto.description ?? schema.description,
      scenario: dto.scenario ?? schema.scenario ?? '通用',
      schema,
      ownerId: userId,
      version: 1,
    })
    const saved = await this.screenRepository.save(screen)
    await this.versionRepository.save(
      this.versionRepository.create({
        screenId: saved.id,
        version: 1,
        schema,
        note: dto.note || '创建大屏',
        createdBy: userId,
      })
    )
    return this.toDetail(saved)
  }

  /** 当前用户的大屏列表（不含 schema 正文） */
  async findAll(userId: number) {
    const list = await this.screenRepository.find({
      where: { ownerId: userId },
      order: { updatedAt: 'DESC' },
    })
    return list.map((screen) => this.toSummary(screen))
  }

  /** 获取草稿详情 */
  async findOne(id: string, userId: number) {
    const screen = await this.getOwned(id, userId)
    return this.toDetail(screen)
  }

  /** 保存草稿：版本号 +1 并写入快照 */
  async update(id: string, dto: UpdateScreenDto, userId: number) {
    const screen = await this.getOwned(id, userId)

    if (dto.schema) {
      screen.schema = dto.schema
      if (typeof dto.schema.name === 'string' && dto.schema.name) screen.name = dto.schema.name
      if (typeof dto.schema.description === 'string') screen.description = dto.schema.description
      if (typeof dto.schema.scenario === 'string' && dto.schema.scenario) screen.scenario = dto.schema.scenario
    }
    if (dto.name !== undefined) screen.name = dto.name
    if (dto.description !== undefined) screen.description = dto.description
    if (dto.scenario !== undefined) screen.scenario = dto.scenario

    screen.version = (screen.version ?? 0) + 1
    const saved = await this.screenRepository.save(screen)
    await this.versionRepository.save(
      this.versionRepository.create({
        screenId: saved.id,
        version: saved.version,
        schema: saved.schema,
        note: dto.note || `保存版本 v${saved.version}`,
        createdBy: userId,
      })
    )
    return this.toDetail(saved)
  }

  /** 删除草稿及其全部版本 */
  async remove(id: string, userId: number) {
    const screen = await this.getOwned(id, userId)
    await this.versionRepository.delete({ screenId: screen.id })
    await this.screenRepository.remove(screen)
    return { id: screen.id }
  }

  /** 版本历史（按版本号倒序，不含 schema 正文） */
  async listVersions(screenId: string, userId: number) {
    const screen = await this.getOwned(screenId, userId)
    const versions = await this.versionRepository.find({
      where: { screenId: screen.id },
      order: { version: 'DESC' },
    })
    return versions.map((version) => this.toVersionSummary(version))
  }

  /** 版本详情（含 schema 正文） */
  async getVersion(screenId: string, versionId: string, userId: number) {
    const screen = await this.getOwned(screenId, userId)
    const version = await this.versionRepository.findOne({
      where: { id: versionId, screenId: screen.id },
    })
    if (!version) {
      throw new NotFoundException('版本不存在')
    }
    return this.toVersionDetail(version)
  }

  /** 恢复到指定版本：覆盖当前 schema，版本号 +1 并记录恢复快照 */
  async restoreVersion(screenId: string, versionId: string, userId: number) {
    const screen = await this.getOwned(screenId, userId)
    const target = await this.versionRepository.findOne({
      where: { id: versionId, screenId: screen.id },
    })
    if (!target) {
      throw new NotFoundException('版本不存在')
    }

    screen.schema = target.schema
    if (typeof target.schema?.name === 'string' && target.schema.name) {
      screen.name = target.schema.name
    }
    if (typeof target.schema?.description === 'string') {
      screen.description = target.schema.description
    }
    if (typeof target.schema?.scenario === 'string' && target.schema.scenario) {
      screen.scenario = target.schema.scenario
    }
    screen.version = (screen.version ?? 0) + 1

    const saved = await this.screenRepository.save(screen)
    await this.versionRepository.save(
      this.versionRepository.create({
        screenId: saved.id,
        version: saved.version,
        schema: saved.schema,
        note: `恢复自 v${target.version}`,
        createdBy: userId,
      })
    )
    return this.toDetail(saved)
  }

  private async getOwned(id: string, userId: number): Promise<Screen> {
    const screen = await this.screenRepository.findOne({ where: { id } })
    if (!screen) {
      throw new NotFoundException('大屏不存在')
    }
    if (screen.ownerId !== userId) {
      throw new ForbiddenException('无权访问该大屏')
    }
    return screen
  }

  private toSummary(screen: Screen) {
    return {
      id: screen.id,
      schemaId: screen.schema?.id,
      name: screen.name,
      description: screen.description,
      scenario: screen.scenario,
      version: screen.version,
      ownerId: screen.ownerId,
      createdAt: screen.createdAt,
      updatedAt: screen.updatedAt,
    }
  }

  private toDetail(screen: Screen) {
    return { ...this.toSummary(screen), schema: screen.schema }
  }

  private toVersionSummary(version: ScreenVersion) {
    return {
      id: version.id,
      screenId: version.screenId,
      version: version.version,
      note: version.note,
      createdBy: version.createdBy,
      createdAt: version.createdAt,
    }
  }

  private toVersionDetail(version: ScreenVersion) {
    return { ...this.toVersionSummary(version), schema: version.schema }
  }
}
