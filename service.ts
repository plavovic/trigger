import { compute } from '@prisma/composer-prisma-cloud';
import { rawHttp, rawHttpContract } from '@prisma/composer/http';
import nextjsBuild from '@prisma/composer/nextjs';

// The Next.js storefront; the browser talks to this service, and /api requests
// are proxied to the api service over the wired raw HTTP port (see
// app/api/[...path]/route.ts).
export default compute({
  name: 'web',
  deps: { api: rawHttp() },
  build: nextjsBuild({ module: import.meta.url, appDir: '.' }),
  expose: { http: rawHttpContract },
});
