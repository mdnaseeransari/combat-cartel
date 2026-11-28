import type { Request, RequestHandler } from 'express';

export interface MultipartRouteRule {
  readonly method: string;
  readonly path: string;
}

const MULTIPART_ALLOWED_ROUTES: readonly MultipartRouteRule[] = [];

function isMultipartAllowed(req: Request, allowedRoutes: readonly MultipartRouteRule[]): boolean {
  const method = req.method.toUpperCase();
  const path = req.path;
  return allowedRoutes.some((rule) => rule.method.toUpperCase() === method && rule.path === path);
}

export function createContentTypeGuard(
  multipartRoutes: readonly MultipartRouteRule[] = MULTIPART_ALLOWED_ROUTES,
): RequestHandler {
  return (req, res, next) => {
    const rawLength = req.headers['content-length'];
    let parsedLength = 0;

    if (rawLength !== undefined) {
      if (typeof rawLength !== 'string' || !/^\d+$/.test(rawLength.trim())) {
        res.status(400).json({ error: 'Invalid request headers' });
        return;
      }
      parsedLength = Number(rawLength.trim());
    }

    const hasTransferEncoding = req.headers['transfer-encoding'] !== undefined;
    const hasBody = parsedLength > 0 || hasTransferEncoding;
    const contentType = req.headers['content-type'];

    if (!hasBody && contentType === undefined) {
      next();
      return;
    }

    if (req.is('application/json')) {
      next();
      return;
    }

    if (req.is('multipart/form-data') && isMultipartAllowed(req, multipartRoutes)) {
      next();
      return;
    }

    res.status(415).json({ error: 'Unsupported content type' });
  };
}
