import type { RequestHandler } from 'express';
import type { ZodType } from 'zod';

export function validateBody<T>(schema: ZodType<T>): RequestHandler {
  return (req, res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      const fields: Record<string, string> = {};
      for (const issue of result.error.issues) {
        const key = issue.path.length > 0 ? issue.path.join('.') : 'body';
        if (!fields[key]) {
          fields[key] = issue.code === 'unrecognized_keys' ? 'Unknown field is not allowed' : issue.message;
        }
      }
      res.status(400).json({
        error: 'Validation failed',
        fields,
      });
      return;
    }

    req.body = result.data;
    next();
  };
}
