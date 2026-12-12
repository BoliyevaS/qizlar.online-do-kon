'use strict';

// Ma'lumotlar bazasiga ulanish sozlamalari (db:init va admin:create skriptlari uchun).
// Sozlamalar faqat muhit o'zgaruvchilaridan (env) olinadi:
//   DATABASE_URL  yoki  PGHOST / PGPORT / PGUSER / PGPASSWORD / PGDATABASE

const fs = require('node:fs');
const path = require('node:path');

const ROOT_DIR = path.resolve(__dirname, '..');

function loadDotEnv() {
  const envFile = path.join(ROOT_DIR, '.env');
  if (fs.existsSync(envFile)) {
    // Node 22 ichki funksiyasi: allaqachon o'rnatilgan env qiymatlarini o'zgartirmaydi.
    process.loadEnvFile(envFile);
  }
}

function getPgConfig() {
  loadDotEnv();
  const { DATABASE_URL, PGHOST, PGUSER, PGDATABASE } = process.env;

  if (DATABASE_URL) {
    return { connectionString: DATABASE_URL };
  }
  const missing = ['PGHOST', 'PGUSER', 'PGDATABASE'].filter((k) => !process.env[k]);
  if (missing.length) {
    console.error(
      'XATO: ma\'lumotlar bazasi sozlanmagan. DATABASE_URL yoki ' +
        'PGHOST, PGUSER, PGDATABASE (ixtiyoriy: PGPORT, PGPASSWORD) ni .env faylida belgilang.\n' +
        `Yetishmayapti: ${missing.join(', ')}`
    );
    process.exit(1);
  }
  // pg kutubxonasi PGPORT va PGPASSWORD ni o'zi env dan o'qiydi.
  return { host: PGHOST, user: PGUSER, database: PGDATABASE };
}

module.exports = { getPgConfig, ROOT_DIR };
