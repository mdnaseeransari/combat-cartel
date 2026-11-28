import crypto from 'node:crypto';
import { v2 as cloudinary } from 'cloudinary';
import { AppHttpError } from '../middleware/errorHandler';
import { UPLOAD_MAX_DIMENSION } from './limits';
import type { AppLogger } from './logger';
import { isValidPublicIdForFolder, validateManagedImagePair } from './urlRules';

export interface UploadedImageResult {
  url: string;
  publicId: string;
}

export interface ImageUploader {
  uploadImage: (buffer: Buffer) => Promise<UploadedImageResult>;
  deleteImage: (publicId: string) => Promise<void>;
}

export interface CloudinaryUploaderConfig {
  cloudName?: string;
  apiKey?: string;
  apiSecret?: string;
  folder: string;
  logger: AppLogger;
}

export class UploadNotConfiguredError extends AppHttpError {
  constructor() {
    super(503, 'Image uploads are not configured');
    this.name = 'UploadNotConfiguredError';
  }
}

export function createCloudinaryUploader(config: CloudinaryUploaderConfig): ImageUploader {
  const isConfigured = Boolean(config.cloudName && config.apiKey && config.apiSecret);

  if (isConfigured) {
    cloudinary.config({
      cloud_name: config.cloudName,
      api_key: config.apiKey,
      api_secret: config.apiSecret,
      secure: true,
    });
  }

  return {
    async uploadImage(buffer: Buffer): Promise<UploadedImageResult> {
      if (!isConfigured || !config.cloudName) {
        throw new UploadNotConfiguredError();
      }

      const generatedName = crypto.randomUUID().replace(/-/g, '');

      const result = await new Promise<{ secure_url?: string; public_id?: string }>(
        (resolve, reject) => {
          const uploadStream = cloudinary.uploader.upload_stream(
            {
              folder: config.folder,
              public_id: generatedName,
              overwrite: false,
              resource_type: 'image',
              allowed_formats: ['jpg', 'png', 'webp'],
              transformation: [
                {
                  width: UPLOAD_MAX_DIMENSION,
                  height: UPLOAD_MAX_DIMENSION,
                  crop: 'limit',
                },
                {
                  flags: 'strip_profile',
                },
              ],
            },
            (error, uploadResult) => {
              if (error || !uploadResult) {
                reject(error ?? new Error('Cloudinary upload failed'));
                return;
              }
              resolve(uploadResult);
            },
          );

          uploadStream.end(buffer);
        },
      );

      if (!result.secure_url || !result.public_id) {
        throw new Error('Cloudinary returned incomplete upload result');
      }

      const verified = validateManagedImagePair(result.secure_url, result.public_id, {
        cloudName: config.cloudName,
        folder: config.folder,
      });

      if (!verified.ok || !verified.publicId) {
        throw new Error('Cloudinary upload result failed URL verification');
      }

      return {
        url: verified.url,
        publicId: verified.publicId,
      };
    },

    async deleteImage(publicId: string): Promise<void> {
      if (!isValidPublicIdForFolder(publicId, config.folder)) {
        config.logger.warn(
          { event: 'cloudinary_delete_blocked' },
          'Refused to delete Cloudinary asset outside configured folder',
        );
        return;
      }

      if (!isConfigured) {
        return;
      }

      try {
        await cloudinary.uploader.destroy(publicId, { resource_type: 'image' });
      } catch (error) {
        config.logger.warn(
          {
            event: 'cloudinary_delete_failed',
            err:
              error instanceof Error
                ? { name: error.name, message: error.message }
                : { message: 'Unknown error' },
          },
          'Failed to delete old Cloudinary asset',
        );
      }
    },
  };
}
