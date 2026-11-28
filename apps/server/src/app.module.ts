import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AuthModule } from './common/auth/module';
import { DatabaseModule } from './common/database/database.module';
import { ChecklistCategoriesModule } from './domain/checklist-categories/module';
import { ChecklistsModule } from './domain/checklists/module';
import { CompaniesModule } from './domain/companies/module';
import { DashboardModule } from './domain/dashboard/module';
import { EmployeesModule } from './domain/employees/module';
import { MonthlyReportsModule } from './domain/monthly-reports/module';
import { ProductsModule } from './domain/products/module';
import { StockLotExitsModule } from './domain/stock-lot-exits/module';
import { StockLabelsModule } from './domain/stock-labels/module';
import { StockLotsModule } from './domain/stock-lots/module';
import { StockPortionsModule } from './domain/stock-portions/module';
import { TrainingsModule } from './domain/trainings/module';
import { StorageModule } from './shared/storage/storage.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    DatabaseModule,
    AuthModule,
    CompaniesModule,
    DashboardModule,
    EmployeesModule,
    ChecklistCategoriesModule,
    ChecklistsModule,
    MonthlyReportsModule,
    ProductsModule,
    StockLotsModule,
    StockLotExitsModule,
    StockLabelsModule,
    StockPortionsModule,
    TrainingsModule,
    StorageModule,
  ],
})
export class AppModule {}
