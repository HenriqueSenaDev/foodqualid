import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AuthModule } from './common/auth/module';
import { DatabaseModule } from './common/database/database.module';
import { CompaniesModule } from './domain/companies/module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    DatabaseModule,
    AuthModule,
    CompaniesModule,
  ],
})
export class AppModule {}
