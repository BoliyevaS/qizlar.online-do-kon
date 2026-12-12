'use strict';

const { HttpError } = require('../lib/http-error');

// PostgreSQL xato kodlarini HTTP javoblarga aylantirish
const PG_ERRORS = {
  23505: [409, 'Bunday qiymat allaqachon mavjud (masalan, slug band)'],
  23503: [409, 'Bog\'liq yozuv mavjud emas yoki bu yozuvga boshqa ma\'lumotlar bog\'langan'],
  23514: [400, 'Qiymat cheklovlarga mos emas'],
  '22P02': [400, 'Qiymat formati noto\'g\'ri'],
};

function notFoundApi(req, res) {
  res.status(404).json({ error: 'API manzili topilmadi' });
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, _next) {
  if (res.headersSent) return;

  if (err instanceof HttpError) {
    return res.status(err.status).json({ error: err.message, ...(err.details ? { details: err.details } : {}) });
  }

  // express.json() xatolari
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'JSON formati noto\'g\'ri' });
  }
  if (err.type === 'entity.too.large') {
    return res.status(413).json({ error: 'So\'rov hajmi juda katta' });
  }

  if (err.code && PG_ERRORS[err.code]) {
    const [status, message] = PG_ERRORS[err.code];
    return res.status(status).json({ error: message });
  }

  console.error(`[${new Date().toISOString()}] ${req.method} ${req.originalUrl}:`, err);
  res.status(500).json({ error: 'Serverda kutilmagan xato yuz berdi' });
}

module.exports = { errorHandler, notFoundApi };
