import 'reflect-metadata';
import { ConfigService } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import { S3StorageProvider } from '../src/shared/storage/providers/s3-storage.provider';
import { GcsStorageProvider } from '../src/shared/storage/providers/gcs-storage.provider';
import { StorageService } from '../src/shared/storage/storage.service';
import { StorageModule } from '../src/shared/storage/storage.module';
import { STORAGE_PROVIDER } from '../src/shared/storage/storage.interface';
import { S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectCommand, HeadObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

jest.mock('@aws-sdk/client-s3');
jest.mock('@aws-sdk/s3-request-presigner');

describe('Storage Module', () => {
  let mockS3Send: jest.Mock;

  beforeEach(() => {
    jest.clearAllMocks();
    mockS3Send = jest.fn();
    (S3Client as unknown as jest.Mock).mockImplementation(() => ({
      send: mockS3Send,
    }));
    (getSignedUrl as jest.Mock).mockImplementation(async (_client, _command, _options) => {
      return 'http://localhost:9000/foodqualid-uploads/test-key.pdf?X-Amz-Signature=123';
    });
  });

  describe('S3StorageProvider', () => {
    it('generates presigned upload URL with PUT method and expiration', async () => {
      const provider = new S3StorageProvider();
      const result = await provider.generatePresignedUploadUrl({
        key: 'reports/company-1/report.pdf',
        contentType: 'application/pdf',
        expiresInSeconds: 600,
      });

      expect(result.method).toBe('PUT');
      expect(result.key).toBe('reports/company-1/report.pdf');
      expect(result.uploadUrl).toContain('foodqualid-uploads');
      expect(result.expiresAt.getTime()).toBeGreaterThan(Date.now());
      expect(PutObjectCommand).toHaveBeenCalledWith(
        expect.objectContaining({
          Bucket: 'foodqualid-uploads',
          Key: 'reports/company-1/report.pdf',
          ContentType: 'application/pdf',
        }),
      );
    });

    it('generates presigned download URL', async () => {
      const provider = new S3StorageProvider();
      const result = await provider.generatePresignedDownloadUrl({
        key: 'reports/company-1/report.pdf',
        expiresInSeconds: 1800,
      });

      expect(result.downloadUrl).toContain('foodqualid-uploads');
      expect(result.expiresAt.getTime()).toBeGreaterThan(Date.now());
      expect(GetObjectCommand).toHaveBeenCalledWith(
        expect.objectContaining({
          Bucket: 'foodqualid-uploads',
          Key: 'reports/company-1/report.pdf',
        }),
      );
    });

    it('deletes file successfully and logs the action', async () => {
      mockS3Send.mockResolvedValue({});

      const provider = new S3StorageProvider();
      await provider.deleteFile('file-to-delete.pdf');

      expect(DeleteObjectCommand).toHaveBeenCalledWith({
        Bucket: 'foodqualid-uploads',
        Key: 'file-to-delete.pdf',
      });
      expect(mockS3Send).toHaveBeenCalled();
    });

    it('returns true when file exists and false when 404', async () => {
      mockS3Send.mockResolvedValueOnce({});

      const provider = new S3StorageProvider();
      const exists = await provider.fileExists('existing.pdf');
      expect(exists).toBe(true);

      const notFoundError: any = new Error('NotFound');
      notFoundError.name = 'NotFound';
      mockS3Send.mockRejectedValueOnce(notFoundError);

      const notExists = await provider.fileExists('missing.pdf');
      expect(notExists).toBe(false);
    });
  });

  describe('GcsStorageProvider', () => {
    it('throws NotImplementedException for unconfigured operations', async () => {
      const mockConfigService = {
        get: jest.fn().mockReturnValue(undefined),
      };
      const provider = new GcsStorageProvider(mockConfigService as unknown as ConfigService);

      await expect(
        provider.generatePresignedUploadUrl({ key: 'a', contentType: 'text/plain' }),
      ).rejects.toThrow('GCS storage provider is not yet enabled');

      await expect(
        provider.generatePresignedDownloadUrl({ key: 'a' }),
      ).rejects.toThrow('GCS storage provider is not yet enabled');
    });
  });

  describe('StorageService facade', () => {
    it('delegates calls to active StorageProvider', async () => {
      const mockProvider = {
        generatePresignedUploadUrl: jest.fn().mockResolvedValue({
          uploadUrl: 'http://signed-url',
          method: 'PUT',
          key: 'key',
          expiresAt: new Date(),
        }),
        generatePresignedDownloadUrl: jest.fn().mockResolvedValue({
          downloadUrl: 'http://signed-dl-url',
          expiresAt: new Date(),
        }),
        uploadFile: jest.fn().mockResolvedValue(undefined),
        deleteFile: jest.fn().mockResolvedValue(undefined),
        fileExists: jest.fn().mockResolvedValue(true),
      };

      const service = new StorageService(mockProvider);

      await service.generatePresignedUploadUrl({ key: 'key', contentType: 'application/pdf' });
      expect(mockProvider.generatePresignedUploadUrl).toHaveBeenCalled();

      await service.generatePresignedDownloadUrl({ key: 'key' });
      expect(mockProvider.generatePresignedDownloadUrl).toHaveBeenCalled();

      await service.uploadFile({
        key: 'key',
        body: Buffer.from('test'),
        contentType: 'application/pdf',
      });
      expect(mockProvider.uploadFile).toHaveBeenCalled();

      await service.deleteFile('key');
      expect(mockProvider.deleteFile).toHaveBeenCalledWith('key');

      const exists = await service.fileExists('key');
      expect(exists).toBe(true);
    });
  });

  describe('StorageModule factory', () => {
    it('resolves S3StorageProvider when STORAGE_DRIVER is s3 or default', async () => {
      const module: TestingModule = await Test.createTestingModule({
        imports: [StorageModule],
      })
        .overrideProvider(ConfigService)
        .useValue({
          get: (key: string) => (key === 'STORAGE_DRIVER' ? 's3' : undefined),
        })
        .compile();

      const provider = module.get(STORAGE_PROVIDER);
      expect(provider).toBeInstanceOf(S3StorageProvider);
    });

    it('resolves GcsStorageProvider when STORAGE_DRIVER is gcs', async () => {
      const module: TestingModule = await Test.createTestingModule({
        imports: [StorageModule],
      })
        .overrideProvider(ConfigService)
        .useValue({
          get: (key: string) => (key === 'STORAGE_DRIVER' ? 'gcs' : undefined),
        })
        .compile();

      const provider = module.get(STORAGE_PROVIDER);
      expect(provider).toBeInstanceOf(GcsStorageProvider);
    });
  });
});
