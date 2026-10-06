export const STORAGE_PROVIDER = 'STORAGE_PROVIDER';

export interface GeneratePresignedUploadUrlInput {
  key: string;
  contentType: string;
  expiresInSeconds?: number;
  metadata?: Record<string, string>;
}

export interface PresignedUploadUrlResult {
  uploadUrl: string;
  method: 'PUT';
  key: string;
  expiresAt: Date;
}

export interface GeneratePresignedDownloadUrlInput {
  key: string;
  expiresInSeconds?: number;
  responseContentDisposition?: string;
}

export interface PresignedDownloadUrlResult {
  downloadUrl: string;
  expiresAt: Date;
}

export interface StorageProvider {
  generatePresignedUploadUrl(
    input: GeneratePresignedUploadUrlInput,
  ): Promise<PresignedUploadUrlResult>;

  generatePresignedDownloadUrl(
    input: GeneratePresignedDownloadUrlInput,
  ): Promise<PresignedDownloadUrlResult>;

  deleteFile(key: string): Promise<void>;

  fileExists(key: string): Promise<boolean>;
}
