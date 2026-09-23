import { Module } from '@nestjs/common';
import { AuthModule } from '../../common/auth/module';
import { MailerModule } from '../../shared/mailer/module';
import { CreateCompanyController } from './use-cases/create/controller';
import { CreateCompanyUseCase } from './use-cases/create/use-case';
import { ListCompaniesController } from './use-cases/list/controller';
import { ListCompaniesUseCase } from './use-cases/list/use-case';

@Module({
  imports: [AuthModule, MailerModule],
  controllers: [CreateCompanyController, ListCompaniesController],
  providers: [CreateCompanyUseCase, ListCompaniesUseCase],
})
export class CompaniesModule {}
