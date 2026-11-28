import crypto from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';
import pino from 'pino';
import pinoHttp from 'pino-http';
import { env } from '../config/env';

export const logger = pino({
  level: env.NODE_ENV === 'production' ? 'info' : 'debug',
  redact: {
    paths: [
      'req.headers.authorization',
      'req.headers.cookie',
      'req.body',
      'res.headers["set-cookie"]',
    ],
    censor: '[REDACTED]',
  },
});

const SAFE_REQUEST_ID_REGEX = /^[A-Za-z0-9_-]{1,64}$/;

function resolveRequestId(req: IncomingMessage): string {
  const incoming = req.headers['x-request-id'];
  if (typeof incoming === 'string' && SAFE_REQUEST_ID_REGEX.test(incoming)) {
    return incoming;
  }
  return crypto.randomUUID();
}

export function maskPhone(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.length <= 4) {
    return '****';
  }
  const visibleCount = digits.length >= 8 ? 4 : 2;
  return `${'*'.repeat(digits.length - visibleCount)}${digits.slice(-visibleCount)}`;
}

export const httpLogger = pinoHttp<IncomingMessage, ServerResponse>({
  logger,
  genReqId: (req, res) => {
    const reqId = resolveRequestId(req);
    res.setHeader('X-Request-Id', reqId);
    return reqId;
  },
  serializers: {
    req(req) {
      return {
        id: req.id,
        method: req.method,
        url: req.url,
        remoteAddress: req.remoteAddress,
      };
    },
    res(res) {
      return {
        statusCode: res.statusCode,
      };
    },
  },
});
