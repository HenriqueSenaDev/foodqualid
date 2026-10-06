import { Module } from '@nestjs/common';
import { CreateMonthlyReportController } from './use-cases/create/controller';
import { CreateMonthlyReportUseCase } from './use-cases/create/use-case';
import { ListMonthlyReportsController } from './use-cases/list/controller';
import { ListMonthlyReportsUseCase } from './use-cases/list/use-case';

@Module({
  controllers: [CreateMonthlyReportController, ListMonthlyReportsController],
  providers: [CreateMonthlyReportUseCase, ListMonthlyReportsUseCase],
  exports: [CreateMonthlyReportUseCase, ListMonthlyReportsUseCase],
})
export class MonthlyReportsModule {}
