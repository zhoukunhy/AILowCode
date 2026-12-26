import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import {
  IsArray,
  IsDefined,
  IsNotEmpty,
  IsNumber,
  IsObject,
  IsOptional,
  IsString,
} from 'class-validator'

/**
 * 数据网关 HTTP 代理请求 DTO
 * 服务端代发请求，规避浏览器跨域并统一收敛外部接口
 */
export class ProxyRequestDto {
  @ApiProperty({ description: '上游接口地址（仅支持 http / https）' })
  @IsString()
  @IsNotEmpty()
  url!: string

  @ApiPropertyOptional({ description: '请求方法，默认 GET' })
  @IsString()
  @IsOptional()
  method?: string

  @ApiPropertyOptional({ description: '自定义请求头' })
  @IsObject()
  @IsOptional()
  headers?: Record<string, string>

  @ApiPropertyOptional({ description: '请求参数：GET 拼 query，其余作为 JSON body' })
  @IsObject()
  @IsOptional()
  params?: Record<string, any>

  @ApiPropertyOptional({ description: '响应取值路径，如 data.list' })
  @IsString()
  @IsOptional()
  dataPath?: string

  @ApiPropertyOptional({ description: '超时时间（ms），默认 10000' })
  @IsNumber()
  @IsOptional()
  timeout?: number
}

/**
 * Mock 数据生成 DTO
 */
export class MockRequestDto {
  @ApiPropertyOptional({ description: '随机种子，相同种子结果稳定' })
  @IsString()
  @IsOptional()
  seed?: string

  @ApiPropertyOptional({ description: '分类列表' })
  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  categories?: string[]

  @ApiPropertyOptional({ description: '系列列表' })
  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  series?: string[]

  @ApiPropertyOptional({ description: '最小值，默认 20' })
  @IsNumber()
  @IsOptional()
  min?: number

  @ApiPropertyOptional({ description: '最大值，默认 100' })
  @IsNumber()
  @IsOptional()
  max?: number

  @ApiPropertyOptional({ description: '小数位数，默认 0' })
  @IsNumber()
  @IsOptional()
  precision?: number
}

/**
 * 频道推送 DTO
 */
export class PublishDto {
  @ApiProperty({ description: '推送给订阅端的数据' })
  @IsDefined()
  data!: any
}
