import type { RequestHandler } from 'express';
import type { ZodType } from 'zod';

function formatZodFields(error: { issues: Array<{ path: PropertyKey[]; code: string; message: string }> }): Record<string, string> {
  const fields: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.length > 0 ? issue.path.map(String).join('.') : 'body';
    if (!fields[key]) {
      fields[key] =
        issue.code === 'unrecognized_keys' ? 'Unknown field is not allowed' : issue.message;
    }
  }
  return fields;
}

export function validateBody<T>(schema: ZodType<T>): RequestHandler {
  return (req, res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      res.status(400).json({
        error: 'Validation failed',
        fields: formatZodFields(result.error),
      });
      return;
    }

    req.body = result.data;
    next();
  };
}

export function validateParams<T>(schema: ZodType<T>): RequestHandler {
  return (req, res, next) => {
    const result = schema.safeParse(req.params);
    if (!result.success) {
      res.status(400).json({
        error: 'Validation failed',
        fields: formatZodFields(result.error),
      });
      return;
    }

    Object.assign(req.params, result.data);
    next();
  };
}

export function validateQuery<T>(schema: ZodType<T>): RequestHandler {
  return (req, res, next) => {
    const result = schema.safeParse(req.query);
    if (!result.success) {
      res.status(400).json({
        error: 'Validation failed',
        fields: formatZodFields(result.error),
      });
      return;
    }

    res.locals['validatedQuery'] = result.data;
    next();
  };
}
