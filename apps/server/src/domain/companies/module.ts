import { Module } from '@nestjs/common';
import { AuthModule } from '../../common/auth/module';
import { MailerModule } from '../../shared/mailer/module';
import { CreateCompanyController } from './use-cases/create/controller';
import { CreateCompanyUseCase } from './use-cases/create/use-case';

@Module({
  imports: [AuthModule, MailerModule],
  controllers: [CreateCompanyController],
  providers: [CreateCompanyUseCase],
})
export class CompaniesModule {}
