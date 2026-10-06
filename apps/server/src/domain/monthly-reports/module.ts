import { Module } from '@nestjs/common';
import { AuthModule } from '../../common/auth/module';
import { CreateMonthlyReportController } from './use-cases/create/controller';
import { CreateMonthlyReportUseCase } from './use-cases/create/use-case';
import { ListMonthlyReportsController } from './use-cases/list/controller';
import { ListMonthlyReportsUseCase } from './use-cases/list/use-case';

@Module({
  imports: [AuthModule],
  controllers: [CreateMonthlyReportController, ListMonthlyReportsController],
  providers: [CreateMonthlyReportUseCase, ListMonthlyReportsUseCase],
  exports: [CreateMonthlyReportUseCase, ListMonthlyReportsUseCase],
})
export class MonthlyReportsModule {}
