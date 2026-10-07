import { Module } from '@nestjs/common';
import { AuthModule } from '../../common/auth/module';
import { MailerModule } from '../../shared/mailer/module';
import { ArchiveCompanyController } from './use-cases/archive/controller';
import { ArchiveCompanyUseCase } from './use-cases/archive/use-case';
import { CreateCompanyController } from './use-cases/create/controller';
import { CreateCompanyUseCase } from './use-cases/create/use-case';
import { ListCompaniesController } from './use-cases/list/controller';
import { ListCompaniesUseCase } from './use-cases/list/use-case';
import { UnarchiveCompanyController } from './use-cases/unarchive/controller';
import { UnarchiveCompanyUseCase } from './use-cases/unarchive/use-case';
import { UpdateCompanyController } from './use-cases/update/controller';
import { UpdateCompanyUseCase } from './use-cases/update/use-case';

@Module({
  imports: [AuthModule, MailerModule],
  controllers: [
    CreateCompanyController,
    ListCompaniesController,
    UpdateCompanyController,
    ArchiveCompanyController,
    UnarchiveCompanyController,
  ],
  providers: [
    CreateCompanyUseCase,
    ListCompaniesUseCase,
    UpdateCompanyUseCase,
    ArchiveCompanyUseCase,
    UnarchiveCompanyUseCase,
  ],
})
export class CompaniesModule {}
