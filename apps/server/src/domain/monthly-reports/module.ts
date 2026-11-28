import { Module } from '@nestjs/common';
import { AuthModule } from '../../common/auth/module';
import { CreateMonthlyReportController } from './use-cases/create/controller';
import { CreateMonthlyReportUseCase } from './use-cases/create/use-case';
import { GetMonthlyReportController } from './use-cases/get/controller';
import { GetMonthlyReportUseCase } from './use-cases/get/use-case';
import { DeleteMonthlyReportController } from './use-cases/delete/controller';
import { DeleteMonthlyReportUseCase } from './use-cases/delete/use-case';
import { ListMonthlyReportsController } from './use-cases/list/controller';
import { ListMonthlyReportsUseCase } from './use-cases/list/use-case';

@Module({
  imports: [AuthModule],
  controllers: [
    CreateMonthlyReportController,
    ListMonthlyReportsController,
    GetMonthlyReportController,
    DeleteMonthlyReportController,
  ],
  providers: [
    CreateMonthlyReportUseCase,
    ListMonthlyReportsUseCase,
    GetMonthlyReportUseCase,
    DeleteMonthlyReportUseCase,
  ],
  exports: [
    CreateMonthlyReportUseCase,
    ListMonthlyReportsUseCase,
    GetMonthlyReportUseCase,
    DeleteMonthlyReportUseCase,
  ],
})
export class MonthlyReportsModule {}