'use strict';

const { rateLimit } = require('express-rate-limit');

// app.set('trust proxy', 1) tufayli req.ip — nginx yuborgan haqiqiy mijoz IP manzili.
function limiter(windowMinutes, limit, message) {
  return rateLimit({
    windowMs: windowMinutes * 60 * 1000,
    limit,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    handler: (_req, res) => res.status(429).json({ error: message }),
  });
}

// Parol tanlab ko'rish (brute force) hujumlariga qarshi
const loginLimiter = limiter(15, 10, 'Juda ko\'p urinish. 15 daqiqadan so\'ng qayta urinib ko\'ring.');

// Soxta buyurtmalar bilan omborni "band qilib qo'yish"ga qarshi
const orderLimiter = limiter(15, 20, 'Juda ko\'p buyurtma yuborildi. Birozdan so\'ng qayta urinib ko\'ring.');

module.exports = { loginLimiter, orderLimiter };
