'use strict';

const jwt = require('jsonwebtoken');
const config = require('../config');
const db = require('../db');
const { unauthorized } = require('../lib/http-error');

function signToken(user) {
  return jwt.sign({ sub: String(user.id), role: user.role }, config.JWT_SECRET, {
    algorithm: 'HS256',
    expiresIn: config.JWT_EXPIRES_IN,
  });
}

// "Authorization: Bearer <token>" sarlavhasini tekshiradi.
// Token to'g'ri bo'lsa ham, foydalanuvchi bazada hali mavjudligini tekshiramiz
// (admin o'chirilsa, uning eski tokeni ishlamay qoladi).
async function requireAdmin(req, _res, next) {
  const header = req.get('authorization') || '';
  const [scheme, token] = header.split(' ');
  if (scheme !== 'Bearer' || !token) throw unauthorized();

  let payload;
  try {
    payload = jwt.verify(token, config.JWT_SECRET, { algorithms: ['HS256'] });
  } catch {
    throw unauthorized('Sessiya muddati tugagan yoki token noto\'g\'ri. Qaytadan kiring.');
  }

  const { rows } = await db.query('SELECT id, email, role FROM users WHERE id = $1', [payload.sub]);
  if (!rows.length || rows[0].role !== 'admin') throw unauthorized('Foydalanuvchi topilmadi');

  req.user = rows[0];
  next();
}

module.exports = { signToken, requireAdmin };
