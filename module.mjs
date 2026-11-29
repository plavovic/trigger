import { appRoot } from '@prisma/composer';
import { publicUrl, serviceOrigin } from '@prisma/composer-prisma-cloud';
import web from './service.js';
import api, { db as apiDb } from './backend/src/service.mjs';

export default appRoot('hearty-cobalt-seagull', ({ provision }) => {
  const database = provision(apiDb);
  const apiRef = provision(api, {
    deps: { db: database },
    input: { frontendUrl: serviceOrigin('hearty-cobalt-seagull.web') },
  });
  const webRef = provision(web, { deps: { api: apiRef.http } });
  provision(publicUrl({ id: 'site', url: publicUrl.prismaBuild(), target: webRef.http }));
});
