'use strict';

// `npm run db:init` — schema.sql va seed.sql ni bitta tranzaksiyada qo'llaydi.
// Qayta ishga tushirish xavfsiz (idempotent): jadvallar va demo ma'lumotlar
// dublikat bo'lmaydi, mavjud buyurtmalar o'chirilmaydi.

const fs = require('node:fs');
const path = require('node:path');
const { Client } = require('pg');
const { getPgConfig } = require('./connection');

async function main() {
  const schema = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
  const seed = fs.readFileSync(path.join(__dirname, 'seed.sql'), 'utf8');

  const client = new Client(getPgConfig());
  await client.connect();
  try {
    await client.query('BEGIN');
    await client.query(schema);
    await client.query(seed);
    await client.query('COMMIT');

    const { rows } = await client.query(
      `SELECT (SELECT count(*) FROM categories)::int AS categories,
              (SELECT count(*) FROM products)::int   AS products,
              (SELECT count(*) FROM users)::int      AS admins`
    );
    const r = rows[0];
    console.log(`Baza tayyor: ${r.categories} ta kategoriya, ${r.products} ta mahsulot, ${r.admins} ta admin.`);
    if (r.admins === 0) {
      console.log('Admin hali yo\'q. Yaratish uchun: npm run admin:create');
    }
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    throw err;
  } finally {
    await client.end();
  }
}

main().catch((err) => {
  console.error('db:init xatosi:', err.message);
  process.exit(1);
});
