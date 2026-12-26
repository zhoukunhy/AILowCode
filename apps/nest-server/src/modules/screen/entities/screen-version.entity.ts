import { Entity, Column, PrimaryGeneratedColumn, CreateDateColumn } from 'typeorm'

/**
 * 大屏版本快照实体
 * 每次创建 / 保存 / 恢复都会写入一条快照，用于版本历史与回滚
 */
@Entity('screen_versions')
export class ScreenVersion {
  @PrimaryGeneratedColumn('uuid')
  id!: string

  @Column({ name: 'screen_id' })
  screenId!: string

  @Column()
  version!: number

  @Column({ type: 'simple-json' })
  schema!: Record<string, any>

  @Column({ length: 255, nullable: true })
  note?: string

  @Column({ name: 'created_by', nullable: true })
  createdBy?: number

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date
}
