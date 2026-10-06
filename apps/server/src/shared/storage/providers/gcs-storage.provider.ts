import { Injectable, NotImplementedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  StorageProvider,
  GeneratePresignedUploadUrlInput,
  PresignedUploadUrlResult,
  GeneratePresignedDownloadUrlInput,
  PresignedDownloadUrlResult,
  UploadFileInput,
} from '../storage.interface';

@Injectable()
export class GcsStorageProvider implements StorageProvider {
  constructor(private readonly config: ConfigService) {}

  async generatePresignedUploadUrl(
    _input: GeneratePresignedUploadUrlInput,
  ): Promise<PresignedUploadUrlResult> {
    throw new NotImplementedException(
      'GCS storage provider is not yet enabled for presigned uploads. Configure Google Cloud SDK credentials.',
    );
  }

  async generatePresignedDownloadUrl(
    _input: GeneratePresignedDownloadUrlInput,
  ): Promise<PresignedDownloadUrlResult> {
    throw new NotImplementedException(
      'GCS storage provider is not yet enabled for presigned downloads. Configure Google Cloud SDK credentials.',
    );
  }

  async uploadFile(_input: UploadFileInput): Promise<void> {
    throw new NotImplementedException('GCS storage provider is not yet enabled.');
  }

  async deleteFile(_key: string): Promise<void> {
    throw new NotImplementedException('GCS storage provider is not yet enabled.');
  }

  async fileExists(_key: string): Promise<boolean> {
    throw new NotImplementedException('GCS storage provider is not yet enabled.');
  }
}
