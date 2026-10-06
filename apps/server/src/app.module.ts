import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AuthModule } from './common/auth/module';
import { DatabaseModule } from './common/database/database.module';
import { ChecklistCategoriesModule } from './domain/checklist-categories/module';
import { CompaniesModule } from './domain/companies/module';
import { EmployeesModule } from './domain/employees/module';
import { StorageModule } from './shared/storage/storage.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    DatabaseModule,
    AuthModule,
    CompaniesModule,
    EmployeesModule,
    ChecklistCategoriesModule,
    StorageModule,
  ],
})
export class AppModule {}
