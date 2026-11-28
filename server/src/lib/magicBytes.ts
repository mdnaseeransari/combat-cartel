export type AllowedImageFormat = 'jpg' | 'png' | 'webp';

const MIME_TO_FORMAT: Record<string, AllowedImageFormat> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

export function detectImageFormatFromBytes(buffer: Buffer): AllowedImageFormat | null {
  if (
    buffer.length >= 3 &&
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff
  ) {
    return 'jpg';
  }

  if (
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return 'png';
  }

  if (
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'webp';
  }

  return null;
}

export function validateUploadedImageBytes(
  buffer: Buffer,
  declaredMime: string,
): AllowedImageFormat | null {
  const expectedFormat = MIME_TO_FORMAT[declaredMime.toLowerCase()];
  if (!expectedFormat) {
    return null;
  }

  const detectedFormat = detectImageFormatFromBytes(buffer);
  if (!detectedFormat || detectedFormat !== expectedFormat) {
    return null;
  }

  return detectedFormat;
}
