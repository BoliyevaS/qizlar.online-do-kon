'use strict';

// Barcha sozlamalar muhit o'zgaruvchilaridan (env) olinadi.
// Majburiy qiymat yo'q bo'lsa — server darhol tushunarli xabar bilan to'xtaydi.

const fs = require('node:fs');
const path = require('node:path');

const ROOT_DIR = path.resolve(__dirname, '..');
const envFile = path.join(ROOT_DIR, '.env');
if (fs.existsSync(envFile)) {
  // Mahalliy ishlab chiqish uchun. Productionda systemd EnvironmentFile ishlatiladi.
  process.loadEnvFile(envFile);
}

const env = process.env;
const errors = [];

const NODE_ENV = env.NODE_ENV || 'development';
const isProduction = NODE_ENV === 'production';

// --- Port va host ---
let PORT = 3000;
if (env.PORT) {
  PORT = Number(env.PORT);
  if (!Number.isInteger(PORT) || PORT < 1 || PORT > 65535) errors.push('PORT 1..65535 oralig\'idagi butun son bo\'lishi kerak');
} else if (isProduction) {
  errors.push('PORT belgilanmagan');
}

const HOST = env.HOST || '127.0.0.1';
const LOOPBACK = new Set(['127.0.0.1', '::1', 'localhost']);
if (isProduction && !LOOPBACK.has(HOST)) {
  errors.push(`HOST=${HOST} — productionda ilova faqat 127.0.0.1 da tinglashi kerak (tashqaridan nginx orqali)`);
}

// --- Ma'lumotlar bazasi ---
let db;
if (env.DATABASE_URL) {
  db = { connectionString: env.DATABASE_URL };
} else {
  const missing = ['PGHOST', 'PGUSER', 'PGDATABASE'].filter((k) => !env[k]);
  if (missing.length) {
    errors.push(`DATABASE_URL yoki ${missing.join(', ')} belgilanmagan`);
  }
  db = { host: env.PGHOST, user: env.PGUSER, database: env.PGDATABASE };
}
db.max = Number(env.DB_POOL_MAX) || 10;
db.idleTimeoutMillis = 30_000;
db.connectionTimeoutMillis = 5_000;

// --- JWT ---
const JWT_SECRET = env.JWT_SECRET;
if (!JWT_SECRET) {
  errors.push('JWT_SECRET belgilanmagan');
} else if (JWT_SECRET.length < 32) {
  errors.push('JWT_SECRET kamida 32 belgidan iborat bo\'lishi kerak');
}

if (errors.length) {
  console.error('Sozlamalarda xato (.env.example ga qarang):\n  - ' + errors.join('\n  - '));
  process.exit(1);
}

module.exports = Object.freeze({
  NODE_ENV,
  isProduction,
  PORT,
  HOST,
  db,
  JWT_SECRET,
  JWT_EXPIRES_IN: env.JWT_EXPIRES_IN || '8h',
  FRONTEND_DIR: path.join(ROOT_DIR, 'frontend'),
});
