import { Module } from '@nestjs/common';
import { AuthModule } from '../../common/auth/module';
import { MailerModule } from '../../shared/mailer/module';
import { CreateEmployeeController } from './create/controller';
import { CreateEmployeeUseCase } from './create/use-case';
import { ManageEmployeesController } from './manage/controller';
import { ManageEmployeesUseCase } from './manage/use-case';

@Module({
  imports: [AuthModule, MailerModule],
  controllers: [CreateEmployeeController, ManageEmployeesController],
  providers: [CreateEmployeeUseCase, ManageEmployeesUseCase],
})
export class EmployeesModule {}
