'use strict';

const { Pool, types } = require('pg');
const config = require('./config');

// BIGINT (int8) ustunlarini string emas, son sifatida qaytaramiz.
// Bizdagi qiymatlar (id, summa, count) Number.MAX_SAFE_INTEGER dan ancha kichik.
types.setTypeParser(20, (v) => Number.parseInt(v, 10));

const pool = new Pool(config.db);

pool.on('error', (err) => {
  // Bo'sh turgan ulanishdagi xato — jarayonni yiqitmaymiz, faqat logga yozamiz.
  console.error('PostgreSQL pool xatosi:', err.message);
});

function query(text, params) {
  return pool.query(text, params);
}

// Bir nechta so'rovni bitta tranzaksiyada bajarish.
// fn(client) muvaffaqiyatli tugasa COMMIT, xato bo'lsa ROLLBACK.
async function withTransaction(fn) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    throw err;
  } finally {
    client.release();
  }
}

module.exports = { pool, query, withTransaction };
