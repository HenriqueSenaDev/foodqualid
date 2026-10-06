import { Global, Module, Provider } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { STORAGE_PROVIDER } from './storage.interface';
import { S3StorageProvider } from './providers/s3-storage.provider';
import { GcsStorageProvider } from './providers/gcs-storage.provider';
import { StorageService } from './storage.service';

const storageProviderFactory: Provider = {
  provide: STORAGE_PROVIDER,
  useFactory: (config: ConfigService) => {
    const driver = config.get<string>('STORAGE_DRIVER') ?? 's3';

    switch (driver.toLowerCase()) {
      case 'gcs':
        return new GcsStorageProvider(config);
      case 's3':
      default:
        return new S3StorageProvider();
    }
  },
  inject: [ConfigService],
};

@Global()
@Module({
  imports: [ConfigModule],
  providers: [storageProviderFactory, StorageService],
  exports: [STORAGE_PROVIDER, StorageService],
})
export class StorageModule {}
