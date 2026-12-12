'use strict';

// Ochiq (public) API: health, kategoriyalar, mahsulotlar katalogi.

const express = require('express');
const db = require('../db');
const { badRequest, notFound } = require('../lib/http-error');
const { SLUG_RE } = require('../lib/validate');
const { PRODUCT_COLUMNS, PRODUCT_FROM, toProduct, addSearch } = require('../lib/products');

const router = express.Router();

const SORTS = {
  new: 'p.created_at DESC, p.id DESC',
  price_asc: 'p.price ASC, p.id ASC',
  price_desc: 'p.price DESC, p.id DESC',
  name: 'p.name ASC, p.id ASC',
  popular: 'p.is_featured DESC, sold DESC, p.id ASC',
};

// GET /api/health — ilova va baza ishlayotganini tekshirish (monitoring uchun)
router.get('/health', async (_req, res) => {
  try {
    await db.query('SELECT 1');
    res.json({ status: 'ok', db: 'ok', uptime: Math.round(process.uptime()) });
  } catch {
    res.status(503).json({ status: 'error', db: 'unavailable' });
  }
});

// GET /api/categories — kategoriyalar va har biridagi faol mahsulotlar soni
router.get('/categories', async (_req, res) => {
  const { rows } = await db.query(
    `SELECT c.id, c.slug, c.name, c.description, c.image_url,
            count(p.id) FILTER (WHERE p.is_active)::int AS product_count
       FROM categories c
       LEFT JOIN products p ON p.category_id = c.id
      GROUP BY c.id
      ORDER BY c.sort_order, c.name`
  );
  res.json({ items: rows });
});

function intParam(value, name, { min, max, fallback }) {
  if (value === undefined || value === '') return fallback;
  const n = Number(value);
  if (!Number.isInteger(n) || n < min || n > max) {
    throw badRequest(`"${name}" parametri ${min}..${max} oralig'idagi butun son bo'lishi kerak`);
  }
  return n;
}

// GET /api/products?category=&search=&min_price=&max_price=&sort=&page=&limit=&ids=
router.get('/products', async (req, res) => {
  const q = req.query;
  const where = ['p.is_active'];
  const params = [];

  if (typeof q.category === 'string' && q.category && q.category !== 'all') {
    if (!SLUG_RE.test(q.category)) throw badRequest('Kategoriya noto\'g\'ri');
    params.push(q.category);
    where.push(`c.slug = $${params.length}`);
  }

  if (typeof q.search === 'string' && q.search.trim()) {
    addSearch(where, params, q.search.trim().slice(0, 100));
  }

  const minPrice = intParam(q.min_price, 'min_price', { min: 0, max: 2_000_000_000, fallback: null });
  const maxPrice = intParam(q.max_price, 'max_price', { min: 0, max: 2_000_000_000, fallback: null });
  if (minPrice !== null) {
    params.push(minPrice);
    where.push(`p.price >= $${params.length}`);
  }
  if (maxPrice !== null) {
    params.push(maxPrice);
    where.push(`p.price <= $${params.length}`);
  }

  if (q.featured === '1' || q.featured === 'true') where.push('p.is_featured');

  // Savatcha sahifasi narx va qoldiqni yangilash uchun: ?ids=1,2,3
  if (typeof q.ids === 'string' && q.ids) {
    const ids = q.ids.split(',').map(Number);
    if (ids.length > 50 || ids.some((n) => !Number.isSafeInteger(n) || n < 1)) {
      throw badRequest('ids parametri noto\'g\'ri');
    }
    params.push(ids);
    where.push(`p.id = ANY($${params.length}::bigint[])`);
  }

  const sortKey = typeof q.sort === 'string' && SORTS[q.sort] ? q.sort : 'new';
  const limit = intParam(q.limit, 'limit', { min: 1, max: 50, fallback: 12 });
  const page = intParam(q.page, 'page', { min: 1, max: 10_000, fallback: 1 });
  const offset = (page - 1) * limit;

  const whereSql = where.join(' AND ');

  const countResult = await db.query(`SELECT count(*)::int AS total FROM ${PRODUCT_FROM} WHERE ${whereSql}`, params);
  const total = countResult.rows[0].total;

  const listParams = [...params, limit, offset];
  const { rows } = await db.query(
    `SELECT ${PRODUCT_COLUMNS},
            COALESCE((SELECT sum(oi.quantity) FROM order_items oi WHERE oi.product_id = p.id), 0) AS sold
       FROM ${PRODUCT_FROM}
      WHERE ${whereSql}
      ORDER BY ${SORTS[sortKey]}
      LIMIT $${listParams.length - 1} OFFSET $${listParams.length}`,
    listParams
  );

  res.json({
    items: rows.map(toProduct),
    page,
    limit,
    total,
    pages: Math.max(1, Math.ceil(total / limit)),
    sort: sortKey,
  });
});

// GET /api/products/:slug — bitta mahsulot
router.get('/products/:slug', async (req, res) => {
  const { slug } = req.params;
  if (!SLUG_RE.test(slug)) throw notFound('Mahsulot topilmadi');
  const { rows } = await db.query(
    `SELECT ${PRODUCT_COLUMNS} FROM ${PRODUCT_FROM} WHERE p.slug = $1 AND p.is_active`,
    [slug]
  );
  if (!rows.length) throw notFound('Mahsulot topilmadi');
  res.json({ product: toProduct(rows[0]) });
});

module.exports = router;
