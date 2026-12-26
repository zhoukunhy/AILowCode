import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Param,
  Body,
  Request,
} from '@nestjs/common'
import { ApiTags, ApiOperation, ApiBearerAuth, ApiResponse, ApiParam } from '@nestjs/swagger'
import { ScreenService } from './screen.service'
import { CreateScreenDto, UpdateScreenDto } from './dto/screen.dto'

/**
 * 大屏草稿控制器
 * 提供草稿 CRUD、版本历史与版本恢复接口，数据按登录用户隔离
 */
@ApiTags('screens')
@ApiBearerAuth('JWT-auth')
@Controller('screens')
export class ScreenController {
  constructor(private readonly screenService: ScreenService) {}

  @Post()
  @ApiOperation({ summary: '创建大屏草稿（生成 v1 版本）' })
  @ApiResponse({ status: 201, description: '创建成功' })
  create(@Body() dto: CreateScreenDto, @Request() req: any) {
    return this.screenService.create(dto, req.user.userId)
  }

  @Get()
  @ApiOperation({ summary: '获取当前用户的大屏草稿列表' })
  @ApiResponse({ status: 200, description: '查询成功' })
  findAll(@Request() req: any) {
    return this.screenService.findAll(req.user.userId)
  }

  @Get(':id')
  @ApiOperation({ summary: '获取大屏草稿详情' })
  @ApiParam({ name: 'id', description: '大屏ID' })
  @ApiResponse({ status: 200, description: '查询成功' })
  findOne(@Param('id') id: string, @Request() req: any) {
    return this.screenService.findOne(id, req.user.userId)
  }

  @Put(':id')
  @ApiOperation({ summary: '保存大屏草稿（版本号 +1 并生成快照）' })
  @ApiParam({ name: 'id', description: '大屏ID' })
  @ApiResponse({ status: 200, description: '保存成功' })
  update(@Param('id') id: string, @Body() dto: UpdateScreenDto, @Request() req: any) {
    return this.screenService.update(id, dto, req.user.userId)
  }

  @Delete(':id')
  @ApiOperation({ summary: '删除大屏草稿及其版本' })
  @ApiParam({ name: 'id', description: '大屏ID' })
  @ApiResponse({ status: 200, description: '删除成功' })
  remove(@Param('id') id: string, @Request() req: any) {
    return this.screenService.remove(id, req.user.userId)
  }

  @Get(':id/versions')
  @ApiOperation({ summary: '获取大屏版本历史' })
  @ApiParam({ name: 'id', description: '大屏ID' })
  @ApiResponse({ status: 200, description: '查询成功' })
  listVersions(@Param('id') id: string, @Request() req: any) {
    return this.screenService.listVersions(id, req.user.userId)
  }

  @Get(':id/versions/:versionId')
  @ApiOperation({ summary: '获取指定版本详情（含 schema）' })
  @ApiParam({ name: 'id', description: '大屏ID' })
  @ApiParam({ name: 'versionId', description: '版本ID' })
  @ApiResponse({ status: 200, description: '查询成功' })
  getVersion(
    @Param('id') id: string,
    @Param('versionId') versionId: string,
    @Request() req: any
  ) {
    return this.screenService.getVersion(id, versionId, req.user.userId)
  }

  @Post(':id/versions/:versionId/restore')
  @ApiOperation({ summary: '恢复大屏到指定版本' })
  @ApiParam({ name: 'id', description: '大屏ID' })
  @ApiParam({ name: 'versionId', description: '版本ID' })
  @ApiResponse({ status: 201, description: '恢复成功' })
  restoreVersion(
    @Param('id') id: string,
    @Param('versionId') versionId: string,
    @Request() req: any
  ) {
    return this.screenService.restoreVersion(id, versionId, req.user.userId)
  }
}
