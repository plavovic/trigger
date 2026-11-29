import { rawHttpContract } from '@prisma/composer/http';
import nodeBuild from '@prisma/composer/node';
import { compute } from '@prisma/composer-prisma-cloud';
import { dataContract, postgres } from '@prisma/composer-prisma-cloud/orm';
import { type } from 'arktype';
import { field } from '@prisma/composer/arktype';
import type { Contract } from './prisma/contract.js';
import contractJson from './prisma/contract.json' with { type: 'json' };

export const data = dataContract<Contract>(contractJson);

// The managed Postgres database the api service depends on; provisioned by
// module.mjs, which also wires this service's HTTP port to the web service.
export const db = postgres({ name: 'db', contract: data, config: './prisma.config.ts' });

// The api service's whole incoming configuration. Values arrive through the
// wiring in module.mjs, never from environment variables.
const input = type({
  frontendUrl: field(type('string')),
  additionalFrontendOrigins: field(type('string')).default(''),
  nodeEnv: field(type('string')).default('development'),
  sessionDays: field(type('number')).default(7),
  shippingAmount: field(type('string')).default('0.00'),
  trustProxyHops: field(type('number')).default(0),
});

const api = compute({
  name: 'api',
  deps: { db: postgres(data) },
  input,
  build: nodeBuild({ module: import.meta.url, entry: '../dist/api.mjs' }),
  expose: { http: rawHttpContract },
});

export default api;
