import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm'

/**
 * 大屏草稿实体
 * schema 存放大屏完整 JSON（场景、图层、数据源、联动），按用户归属隔离
 */
@Entity('screens')
export class Screen {
  @PrimaryGeneratedColumn('uuid')
  id!: string

  @Column({ length: 120 })
  name!: string

  @Column({ length: 500, nullable: true })
  description?: string

  @Column({ length: 100, default: '通用' })
  scenario!: string

  @Column({ type: 'simple-json' })
  schema!: Record<string, any>

  @Column({ name: 'owner_id' })
  ownerId!: number

  @Column({ default: 1 })
  version!: number

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt!: Date
}
