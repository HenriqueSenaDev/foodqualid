import { Inject, Injectable } from '@nestjs/common';
import {
  STORAGE_PROVIDER,
  StorageProvider,
  GeneratePresignedUploadUrlInput,
  PresignedUploadUrlResult,
  GeneratePresignedDownloadUrlInput,
  PresignedDownloadUrlResult,
  UploadFileInput,
} from './storage.interface';

@Injectable()
export class StorageService implements StorageProvider {
  constructor(
    @Inject(STORAGE_PROVIDER)
    private readonly provider: StorageProvider,
  ) {}

  async generatePresignedUploadUrl(
    input: GeneratePresignedUploadUrlInput,
  ): Promise<PresignedUploadUrlResult> {
    return this.provider.generatePresignedUploadUrl(input);
  }

  async generatePresignedDownloadUrl(
    input: GeneratePresignedDownloadUrlInput,
  ): Promise<PresignedDownloadUrlResult> {
    return this.provider.generatePresignedDownloadUrl(input);
  }

  async uploadFile(input: UploadFileInput): Promise<void> {
    return this.provider.uploadFile(input);
  }

  async deleteFile(key: string): Promise<void> {
    return this.provider.deleteFile(key);
  }

  async fileExists(key: string): Promise<boolean> {
    return this.provider.fileExists(key);
  }
}
