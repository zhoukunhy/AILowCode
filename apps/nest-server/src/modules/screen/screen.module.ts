import { Module } from '@nestjs/common'
import { TypeOrmModule } from '@nestjs/typeorm'
import { Screen } from './entities/screen.entity'
import { ScreenVersion } from './entities/screen-version.entity'
import { ScreenController } from './screen.controller'
import { ScreenService } from './screen.service'

/**
 * 大屏模块
 * 负责大屏草稿持久化与版本管理
 */
@Module({
  imports: [TypeOrmModule.forFeature([Screen, ScreenVersion])],
  controllers: [ScreenController],
  providers: [ScreenService],
  exports: [ScreenService],
})
export class ScreenModule {}
