import type { ErrorRequestHandler, RequestHandler } from 'express';
import { logger } from '../lib/logger';

export class AppHttpError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = 'AppHttpError';
    this.status = status;
  }
}

interface HttpLikeError extends Error {
  status?: number;
  statusCode?: number;
  type?: string;
  code?: string;
}

export const notFoundHandler: RequestHandler = (_req, res) => {
  res.status(404).json({ error: 'Not found' });
};

export const errorHandler: ErrorRequestHandler = (err: HttpLikeError, req, res, _next) => {
  if (err instanceof AppHttpError) {
    res.status(err.status).json({ error: err.message });
    return;
  }

  if (err.name === 'MulterError') {
    if (err.code === 'LIMIT_FILE_SIZE') {
      res.status(413).json({ error: 'Uploaded file exceeds the maximum allowed size' });
      return;
    }
    res.status(400).json({ error: 'Invalid file upload' });
    return;
  }

  if (err.type === 'entity.parse.failed' || (err instanceof SyntaxError && err.status === 400)) {
    res.status(400).json({ error: 'Invalid JSON payload' });
    return;
  }

  if (err.type === 'entity.too.large' || err.status === 413 || err.statusCode === 413) {
    res.status(413).json({ error: 'Payload too large' });
    return;
  }

  if (err.status === 403 || err.statusCode === 403) {
    res.status(403).json({ error: 'Origin not allowed' });
    return;
  }

  if (err.status === 503 || err.statusCode === 503) {
    res.status(503).json({ error: 'Service temporarily unavailable' });
    return;
  }

  logger.error(
    {
      err: { name: err.name, message: err.message, stack: err.stack },
      reqId: req.id,
      method: req.method,
      path: req.path,
    },
    'Unhandled server error',
  );

  res.status(500).json({ error: 'Internal server error' });
};
