import type { NextRequest } from 'next/server';
import service from '../../../service';

export const dynamic = 'force-dynamic';

// Same-origin /api proxy: the browser talks to this service only, and requests
// are forwarded to the wired api service, so session cookies stay first-party.
async function proxy(request: NextRequest, context: { params: Promise<{ path: string[] }> }) {
  const { api } = service.load();
  const { path } = await context.params;
  const incoming = new URL(request.url);
  const target = `/api/${path.join('/')}${incoming.search}`;
  const headers = new Headers(request.headers);
  headers.delete('host');
  headers.delete('connection');
  headers.delete('content-length');
  const hasBody = !['GET', 'HEAD'].includes(request.method);
  const body = hasBody ? await request.arrayBuffer() : undefined;
  const response = await api.fetch(target, { method: request.method, headers, body, redirect: 'manual' });
  const outHeaders = new Headers();
  response.headers.forEach((value, key) => { if (key !== 'set-cookie') outHeaders.set(key, value); });
  for (const cookie of response.headers.getSetCookie()) outHeaders.append('set-cookie', cookie);
  return new Response(response.body, { status: response.status, headers: outHeaders });
}

export const GET = proxy;
export const HEAD = proxy;
export const POST = proxy;
export const PUT = proxy;
export const PATCH = proxy;
export const DELETE = proxy;
export const OPTIONS = proxy;
