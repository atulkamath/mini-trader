import type { ApiError } from '@mini-trader/shared';
import type { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';
import { logger } from '../logger';

/** Throw this from a route to send a specific status and error code to the client. */
export class HttpError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = 'HttpError';
  }
}

/** Runs when no route matched. */
export function notFoundHandler(req: Request, res: Response<ApiError>): void {
  res.status(404).json({ error: { code: 'NOT_FOUND', message: `No route for ${req.method} ${req.path}` } });
}

/**
 * Turns any thrown error into the `{ error: { code, message } }` shape.
 * Express 5 forwards errors from async handlers here too, so routes can just throw.
 * Express only treats a middleware as an error handler if it has 4 parameters, so `_next` must stay.
 */
export function errorHandler(err: unknown, _req: Request, res: Response<ApiError>, _next: NextFunction): void {
  if (err instanceof ZodError) {
    const message = err.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`).join('; ');
    res.status(400).json({ error: { code: 'VALIDATION', message } });
    return;
  }

  if (err instanceof HttpError) {
    res.status(err.status).json({ error: { code: err.code, message: err.message } });
    return;
  }

  // Errors from express itself (e.g. malformed JSON body) carry a 4xx `status`.
  if (isClientError(err)) {
    res.status(err.status).json({ error: { code: 'BAD_REQUEST', message: 'Invalid request' } });
    return;
  }

  // Anything else is a bug: log the details, but never send them (or a stack trace) to the client.
  logger.error('Unhandled error', err);
  res.status(500).json({ error: { code: 'INTERNAL', message: 'Something went wrong' } });
}

function isClientError(err: unknown): err is { status: number } {
  if (typeof err !== 'object' || err === null || !('status' in err)) return false;
  return typeof err.status === 'number' && err.status >= 400 && err.status < 500;
}
