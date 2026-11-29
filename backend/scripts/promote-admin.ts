import 'dotenv/config';
import postgres from '@prisma/orm-postgres/runtime';
import { contractFromJson } from '@prisma/orm-postgres/static';
import type { Contract } from '../src/prisma/contract.js';
import contractJson from '../src/prisma/contract.json' with { type: 'json' };
import { email } from '../src/validation';

const db = postgres({ contract: contractFromJson<Contract>(contractJson), url: process.env.DATABASE_URL! });
const orm = db.orm.public;
async function main() {
  const target = email.parse(process.argv[2]);
  const user = await orm.User.where({ email: target }).select('id').first();
  if (!user) throw new Error('Register the intended administrator account first');
  await db.transaction(async tx => {
    await tx.orm.public.User.where({ id: user.id }).update({ role: 'ADMIN' });
    await tx.orm.public.Session.where({ userId: user.id }).deleteAll();
  });
  console.log('Existing account promoted; sessions revoked. Sign in again.');
}
main().catch(() => { console.error('Promotion failed; check account and database configuration'); process.exitCode = 1; }).finally(() => db.close());
