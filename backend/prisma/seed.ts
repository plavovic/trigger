import 'dotenv/config';
import postgres from '@prisma/orm-postgres/runtime';
import { contractFromJson } from '@prisma/orm-postgres/static';
import type { Contract } from '../src/prisma/contract.js';
import contractJson from '../src/prisma/contract.json' with { type: 'json' };

const db = postgres({ contract: contractFromJson<Contract>(contractJson), url: process.env.DATABASE_URL! });
const orm = db.orm.public;
async function seed() {
  if (process.env.NODE_ENV === 'production') throw new Error('Example seed is disabled in production');
  let category = await orm.Category.where({ slug: 'boilies' }).first();
  if (!category) category = await orm.Category.create({ name: 'Boilies', slug: 'boilies' });
  for (const [slug, name] of [['pellets', 'Pellets'], ['additives', 'Additives']]) {
    const existing = await orm.Category.where({ slug }).first();
    if (!existing) await orm.Category.create({ name, slug });
  }
  const examples = [
    ['product01', 'WORKHORSE', 'Everyday boilies for a dependable response.'],
    ['product02', 'THE ONE', 'Savoury frankfurter sausage boilies.'],
    ['product03', 'PURPLE KRAKEN', 'Squid and plum with an advanced flavour profile.'],
    ['product4', 'TRIGGER SIGNATURE', 'A balanced bait for confident sessions.'],
    ['product5', 'NIGHT RESPONSE', 'A deep profile designed to keep working.'],
    ['product6', 'SIGNAL BAITS', 'A bright, focused finish for active water.'],
  ];
  // EUR 20.00 is illustrative development data, not a conversion of the old KM price.
  for (const [id, name, description] of examples) {
    const existing = await orm.Product.first({ id });
    if (!existing) await orm.Product.create({
      id, name, description, slug: name.toLowerCase().replaceAll(' ', '-'), price: '20.00', stock: 100, imageUrl: `/${id}.png`, categoryId: category.id,
    });
  }
  console.log('Development categories and products seeded; no accounts created');
}
seed().catch(() => { console.error('Seed failed; check database configuration'); process.exitCode = 1; }).finally(() => db.close());
