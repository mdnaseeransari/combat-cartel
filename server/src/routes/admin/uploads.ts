import { Router } from 'express';
import multer from 'multer';
import { logAdminWrite } from '../../lib/adminSchemas';
import type { ImageUploader } from '../../lib/cloudinary';
import { UPLOAD_MAX_BYTES } from '../../lib/limits';
import type { AppLogger } from '../../lib/logger';
import { validateUploadedImageBytes } from '../../lib/magicBytes';
import { AppHttpError } from '../../middleware/errorHandler';
import { createAdminUploadRateLimiter } from '../../middleware/rateLimiter';

export interface AdminUploadsRouterDeps {
  imageUploader: ImageUploader;
  logger: AppLogger;
}

export function createAdminUploadsRouter({
  imageUploader,
  logger,
}: AdminUploadsRouterDeps): Router {
  const router = Router();
  const uploadLimiter = createAdminUploadRateLimiter();

  const upload = multer({
    storage: multer.memoryStorage(),
    limits: {
      fileSize: UPLOAD_MAX_BYTES,
      files: 1,
    },
  });

  router.post(
    '/uploads',
    uploadLimiter,
    upload.single('file'),
    async (req, res) => {
      const file = req.file;
      if (!file) {
        throw new AppHttpError(400, 'Image file is required');
      }

      const detected = validateUploadedImageBytes(file.buffer, file.mimetype);
      if (!detected) {
        throw new AppHttpError(400, 'Only valid JPEG, PNG, and WebP images are allowed');
      }

      const uploaded = await imageUploader.uploadImage(file.buffer);

      logAdminWrite(logger, {
        resource: 'upload',
        action: 'upload',
        recordId: uploaded.publicId,
        reqId: req.id,
      });

      res.status(201).json({
        url: uploaded.url,
        publicId: uploaded.publicId,
      });
    },
  );

  return router;
}
