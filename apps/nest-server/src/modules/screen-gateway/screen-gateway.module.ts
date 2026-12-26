import { Module } from '@nestjs/common'
import { ConfigModule, ConfigService } from '@nestjs/config'
import { JwtModule } from '@nestjs/jwt'
import { ScreenGatewayController } from './screen-gateway.controller'
import { ScreenGatewayService } from './screen-gateway.service'

/**
 * 大屏数据网关模块
 * 提供 HTTP 代理、Mock 生成与 WebSocket 实时推送（JWT 鉴权）
 */
@Module({
  imports: [
    JwtModule.registerAsync({
      imports: [ConfigModule],
      useFactory: (configService: ConfigService) => ({
        secret: configService.get('JWT_SECRET', 'ai-lowcode-secret'),
      }),
      inject: [ConfigService],
    }),
  ],
  controllers: [ScreenGatewayController],
  providers: [ScreenGatewayService],
  exports: [ScreenGatewayService],
})
export class ScreenGatewayModule {}
