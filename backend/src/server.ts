import app from './app';
import service from './service.mts';
import { db } from './db';
const port = service.port();
const server = app.listen(port, () => console.log(`API listening on port ${port}`));
for (const signal of ['SIGTERM', 'SIGINT']) process.on(signal, () => {
  server.close(() => { void db.close().then(() => process.exit(0)); });
  setTimeout(() => process.exit(1), 10000).unref();
});
