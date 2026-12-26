import { Body, Controller, Get, Param, Post } from '@nestjs/common'
import { ApiTags, ApiOperation, ApiBearerAuth, ApiResponse, ApiParam } from '@nestjs/swagger'
import { ScreenGatewayService } from './screen-gateway.service'
import { MockRequestDto, ProxyRequestDto, PublishDto } from './dto/screen-gateway.dto'

/**
 * 大屏数据网关控制器
 * HTTP 代理 / Mock 生成 / 频道推送；WebSocket 订阅由 ScreenGatewayService 挂载
 */
@ApiTags('screen-gateway')
@ApiBearerAuth('JWT-auth')
@Controller('screen-gateway')
export class ScreenGatewayController {
  constructor(private readonly gatewayService: ScreenGatewayService) {}

  @Post('proxy')
  @ApiOperation({ summary: '代理转发外部 HTTP 数据接口' })
  @ApiResponse({ status: 201, description: '转发成功' })
  proxy(@Body() dto: ProxyRequestDto) {
    return this.gatewayService.proxy(dto)
  }

  @Post('mock')
  @ApiOperation({ summary: '生成 Mock 演示数据' })
  @ApiResponse({ status: 201, description: '生成成功' })
  mock(@Body() dto: MockRequestDto) {
    return this.gatewayService.mock(dto)
  }

  @Get('channels')
  @ApiOperation({ summary: '获取当前活跃的 WebSocket 频道' })
  @ApiResponse({ status: 200, description: '查询成功' })
  listChannels() {
    return this.gatewayService.listChannels()
  }

  @Post('channels/:channel/publish')
  @ApiOperation({ summary: '向 WebSocket 频道推送数据' })
  @ApiParam({ name: 'channel', description: '频道名' })
  @ApiResponse({ status: 201, description: '推送成功' })
  publish(@Param('channel') channel: string, @Body() dto: PublishDto) {
    return this.gatewayService.publish(channel, dto.data)
  }
}
