'use strict';

const crypto = require('node:crypto');
const express = require('express');
const bcrypt = require('bcryptjs');
const db = require('../db');
const { unauthorized } = require('../lib/http-error');
const { Validator } = require('../lib/validate');
const { signToken, requireAdmin } = require('../middleware/auth');
const { loginLimiter } = require('../middleware/rate-limit');

const router = express.Router();

// Email topilmaganda ham bcrypt.compare bajariladi — javob vaqti bo'yicha
// "bunday email bormi-yo'qmi" ni bilib bo'lmasligi uchun.
const DUMMY_HASH = bcrypt.hashSync(crypto.randomBytes(16).toString('hex'), 10);

// POST /api/auth/login  { email, password } -> { token, user }
router.post('/login', loginLimiter, async (req, res) => {
  const v = new Validator(req.body);
  const email = v.string('email', { required: true, max: 160, label: 'Email' });
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  if (!password) v.fail('password', 'Parol kiritilishi shart');
  v.throwIfErrors();

  const { rows } = await db.query('SELECT id, email, role, password_hash FROM users WHERE email = $1', [
    email.toLowerCase(),
  ]);
  const user = rows[0];
  const ok = await bcrypt.compare(password.slice(0, 72), user ? user.password_hash : DUMMY_HASH);
  if (!user || !ok) throw unauthorized('Email yoki parol noto\'g\'ri');

  res.json({ token: signToken(user), user: { id: user.id, email: user.email, role: user.role } });
});

// GET /api/auth/me — token hali amal qilayotganini tekshirish
router.get('/me', requireAdmin, (req, res) => {
  res.json({ user: req.user });
});

module.exports = router;
