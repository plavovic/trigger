import type { ErrorRequestHandler } from 'express';
import { ZodError } from 'zod';
export class ApiError extends Error {
  constructor(public status: number, message: string) { super(message); }
}
// Prisma 8 reports query failures as SQL errors carrying the SQLSTATE.
const sqlStateOf = (error: unknown): string | undefined =>
  typeof error === 'object' && error !== null && (error as { kind?: unknown }).kind === 'sql_query'
    ? (error as { sqlState?: unknown }).sqlState as string | undefined
    : undefined;
export const errorHandler: ErrorRequestHandler = (error: unknown, _req, res, _next) => {
  if (error instanceof ApiError) { res.status(error.status).json({ error: error.message }); return; }
  if (error instanceof ZodError) { res.status(400).json({ error: 'Invalid request', fields: error.issues.map(issue => issue.path.join('.')) }); return; }
  const sqlState = sqlStateOf(error);
  if (sqlState === '23505' || sqlState === '23503' || sqlState === '40001') {
    res.status(409).json({ error: 'Conflict with existing data; retry or check your request' }); return;
  }
  const status = typeof error === 'object' && error !== null && 'status' in error ? Number(error.status) : 500;
  if (status === 400 || status === 413) { res.status(status).json({ error: status === 413 ? 'Request body too large' : 'Invalid JSON' }); return; }
  // Do not log raw Prisma errors, request bodies, credentials, or session cookies.
  console.error('Unhandled API error', error instanceof Error ? error.name : 'UnknownError');
  res.status(500).json({ error: 'Internal server error' });
};
