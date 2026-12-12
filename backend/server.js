'use strict';

// Kirish nuqtasi: `npm start`
// Bitta Express jarayoni /api ostida API ni va qolgan manzillarda frontendni beradi.

const config = require('./config'); // env tekshiruvi — birinchi bo'lib
const { createApp } = require('./app');
const { pool } = require('./db');

const app = createApp();

const server = app.listen(config.PORT, config.HOST, () => {
  console.log(`Qizlar Online Do'kon ishga tushdi: http://${config.HOST}:${config.PORT} (${config.NODE_ENV})`);
});

server.on('error', (err) => {
  console.error('Serverni ishga tushirib bo\'lmadi:', err.message);
  process.exit(1);
});

// Graceful shutdown: systemd `stop`/`restart` qilganda SIGTERM yuboradi.
// Yangi ulanishlarni qabul qilmaymiz, joriy so'rovlarni tugatamiz, keyin bazadan uzilamiz.
let shuttingDown = false;
function shutdown(signal) {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log(`${signal} qabul qilindi, server to'xtatilmoqda...`);

  const force = setTimeout(() => {
    console.error('10 soniyada to\'xtamadi, majburan chiqilmoqda.');
    process.exit(1);
  }, 10_000);
  force.unref();

  server.close(async () => {
    try {
      await pool.end();
    } finally {
      console.log('Server to\'xtatildi.');
      process.exit(0);
    }
  });
  server.closeIdleConnections();
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

process.on('unhandledRejection', (err) => {
  console.error('Ushlanmagan xato (promise):', err);
});
