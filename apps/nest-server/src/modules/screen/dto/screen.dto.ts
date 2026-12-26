import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import { IsObject, IsOptional, IsString } from 'class-validator'

/**
 * 创建大屏草稿 DTO
 */
export class CreateScreenDto {
  @ApiPropertyOptional({ description: '大屏名称，缺省取 schema.name' })
  @IsString()
  @IsOptional()
  name?: string

  @ApiPropertyOptional({ description: '大屏描述' })
  @IsString()
  @IsOptional()
  description?: string

  @ApiPropertyOptional({ description: '业务场景分类' })
  @IsString()
  @IsOptional()
  scenario?: string

  @ApiProperty({ description: '大屏完整 schema' })
  @IsObject()
  schema!: Record<string, any>

  @ApiPropertyOptional({ description: '版本备注' })
  @IsString()
  @IsOptional()
  note?: string
}

/**
 * 更新大屏草稿 DTO
 */
export class UpdateScreenDto {
  @ApiPropertyOptional({ description: '大屏名称' })
  @IsString()
  @IsOptional()
  name?: string

  @ApiPropertyOptional({ description: '大屏描述' })
  @IsString()
  @IsOptional()
  description?: string

  @ApiPropertyOptional({ description: '业务场景分类' })
  @IsString()
  @IsOptional()
  scenario?: string

  @ApiPropertyOptional({ description: '大屏完整 schema' })
  @IsObject()
  @IsOptional()
  schema?: Record<string, any>

  @ApiPropertyOptional({ description: '版本备注' })
  @IsString()
  @IsOptional()
  note?: string
}
