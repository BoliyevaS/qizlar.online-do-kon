'use strict';

// Admin API. Bu routerdagi barcha manzillar JWT token talab qiladi.

const express = require('express');
const db = require('../db');
const { badRequest, conflict, notFound } = require('../lib/http-error');
const { Validator, slugify, parseId, SLUG_RE } = require('../lib/validate');
const { PRODUCT_COLUMNS, PRODUCT_FROM, toProduct, addSearch } = require('../lib/products');
const { requireAdmin } = require('../middleware/auth');

const router = express.Router();
router.use(requireAdmin);

const ORDER_STATUSES = ['new', 'confirmed', 'shipped', 'delivered', 'cancelled'];
const MAX_PRICE = 100_000_000;

// ------------------------------------------------------------------
// Statistika (admin bosh sahifasi uchun)
// ------------------------------------------------------------------
router.get('/stats', async (_req, res) => {
  const { rows } = await db.query(
    `SELECT (SELECT count(*) FROM products)::int                               AS products,
            (SELECT count(*) FROM products WHERE is_active AND stock = 0)::int AS out_of_stock,
            (SELECT count(*) FROM orders)::int                                 AS orders,
            (SELECT count(*) FROM orders WHERE status = 'new')::int            AS new_orders,
            (SELECT COALESCE(sum(total), 0) FROM orders WHERE status <> 'cancelled') AS revenue`
  );
  res.json(rows[0]);
});

// ------------------------------------------------------------------
// Mahsulotlar CRUD
// ------------------------------------------------------------------
function validateProduct(body) {
  const v = new Validator(body);
  const name = v.string('name', { required: true, min: 2, max: 150, label: 'Nomi' });
  let slug = v.string('slug', { max: 120, label: 'Slug' });
  const description = v.string('description', { max: 5000, label: 'Tavsif' }) || '';
  const image_url = v.string('image_url', { max: 1000, label: 'Rasm manzili' });
  const category_id = v.int('category_id', { required: true, min: 1, max: Number.MAX_SAFE_INTEGER, label: 'Kategoriya' });
  const price = v.int('price', { required: true, min: 0, max: MAX_PRICE, label: 'Narx' });
  const old_price = v.int('old_price', { min: 0, max: MAX_PRICE, label: 'Eski narx' });
  const stock = v.int('stock', { required: true, min: 0, max: 100_000, label: 'Qoldiq' });
  const is_active = v.bool('is_active', { defaultValue: true });
  const is_featured = v.bool('is_featured', { defaultValue: false });

  if (!slug && name) slug = slugify(name);
  if (slug && !SLUG_RE.test(slug)) v.fail('slug', 'Slug faqat kichik lotin harflar, raqamlar va "-" dan iborat bo\'lsin');
  if (!slug && name) v.fail('slug', 'Nomdan slug yasab bo\'lmadi, slugni qo\'lda kiriting');

  if (image_url) {
    let ok = false;
    try {
      ok = ['https:', 'http:'].includes(new URL(image_url).protocol);
    } catch {
      ok = false;
    }
    if (!ok) v.fail('image_url', 'Rasm manzili http(s):// bilan boshlanuvchi to\'liq URL bo\'lishi kerak');
  }
  if (old_price !== null && price !== null && old_price <= price) {
    v.fail('old_price', 'Eski narx joriy narxdan katta bo\'lishi kerak (yoki bo\'sh qoldiring)');
  }

  v.throwIfErrors();
  return { name, slug, description, image_url, category_id, price, old_price, stock, is_active, is_featured };
}

async function ensureCategory(id) {
  const { rows } = await db.query('SELECT 1 FROM categories WHERE id = $1', [id]);
  if (!rows.length) throw badRequest('Ma\'lumotlar noto\'g\'ri', { category_id: 'Kategoriya topilmadi' });
}

async function loadProduct(id) {
  const { rows } = await db.query(`SELECT ${PRODUCT_COLUMNS} FROM ${PRODUCT_FROM} WHERE p.id = $1`, [id]);
  if (!rows.length) throw notFound('Mahsulot topilmadi');
  return toProduct(rows[0]);
}

function slugTaken(err) {
  if (err.code === '23505') {
    return badRequest('Ma\'lumotlar noto\'g\'ri', { slug: 'Bu slug boshqa mahsulotda band' });
  }
  return err;
}

// GET /api/admin/products?search=&page=&limit=  (nofaol mahsulotlar ham ko'rinadi)
router.get('/products', async (req, res) => {
  const where = ['TRUE'];
  const params = [];
  if (typeof req.query.search === 'string' && req.query.search.trim()) {
    addSearch(where, params, req.query.search.trim().slice(0, 100));
  }
  const limit = Math.min(Math.max(Number.parseInt(req.query.limit, 10) || 20, 1), 100);
  const page = Math.max(Number.parseInt(req.query.page, 10) || 1, 1);
  const whereSql = where.join(' AND ');

  const { rows: cnt } = await db.query(`SELECT count(*)::int AS total FROM ${PRODUCT_FROM} WHERE ${whereSql}`, params);
  const { rows } = await db.query(
    `SELECT ${PRODUCT_COLUMNS} FROM ${PRODUCT_FROM}
      WHERE ${whereSql}
      ORDER BY p.created_at DESC, p.id DESC
      LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
    [...params, limit, (page - 1) * limit]
  );
  const total = cnt[0].total;
  res.json({ items: rows.map(toProduct), page, limit, total, pages: Math.max(1, Math.ceil(total / limit)) });
});

router.get('/products/:id', async (req, res) => {
  res.json({ product: await loadProduct(parseId(req.params.id)) });
});

router.post('/products', async (req, res) => {
  const p = validateProduct(req.body);
  await ensureCategory(p.category_id);
  let id;
  try {
    const { rows } = await db.query(
      `INSERT INTO products (name, slug, description, image_url, category_id, price, old_price, stock, is_active, is_featured)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       RETURNING id`,
      [p.name, p.slug, p.description, p.image_url, p.category_id, p.price, p.old_price, p.stock, p.is_active, p.is_featured]
    );
    id = rows[0].id;
  } catch (err) {
    throw slugTaken(err);
  }
  res.status(201).json({ product: await loadProduct(id) });
});

router.put('/products/:id', async (req, res) => {
  const id = parseId(req.params.id);
  const p = validateProduct(req.body);
  await ensureCategory(p.category_id);
  let result;
  try {
    result = await db.query(
      `UPDATE products
          SET name = $1, slug = $2, description = $3, image_url = $4, category_id = $5,
              price = $6, old_price = $7, stock = $8, is_active = $9, is_featured = $10
        WHERE id = $11`,
      [p.name, p.slug, p.description, p.image_url, p.category_id, p.price, p.old_price, p.stock, p.is_active, p.is_featured, id]
    );
  } catch (err) {
    throw slugTaken(err);
  }
  if (result.rowCount === 0) throw notFound('Mahsulot topilmadi');
  res.json({ product: await loadProduct(id) });
});

// O'chirilgan mahsulot eski buyurtmalarda nomi va narxi bilan saqlanib qoladi
// (order_items.product_id -> NULL, product_name/unit_price o'zgarmaydi).
router.delete('/products/:id', async (req, res) => {
  const id = parseId(req.params.id);
  const result = await db.query('DELETE FROM products WHERE id = $1', [id]);
  if (result.rowCount === 0) throw notFound('Mahsulot topilmadi');
  res.status(204).end();
});

// ------------------------------------------------------------------
// Buyurtmalar
// ------------------------------------------------------------------

// GET /api/admin/orders?status=&page=&limit=
router.get('/orders', async (req, res) => {
  const params = [];
  let whereSql = 'TRUE';
  const { status } = req.query;
  if (status && status !== 'all') {
    if (!ORDER_STATUSES.includes(status)) throw badRequest('Holat noto\'g\'ri');
    params.push(status);
    whereSql = 'o.status = $1';
  }
  const limit = Math.min(Math.max(Number.parseInt(req.query.limit, 10) || 20, 1), 100);
  const page = Math.max(Number.parseInt(req.query.page, 10) || 1, 1);

  const { rows: cnt } = await db.query(`SELECT count(*)::int AS total FROM orders o WHERE ${whereSql}`, params);
  const { rows } = await db.query(
    `SELECT o.id, o.customer_name, o.phone, o.address, o.note, o.status, o.total, o.created_at, o.updated_at,
            COALESCE(sum(oi.quantity), 0)::int AS items_count
       FROM orders o
       LEFT JOIN order_items oi ON oi.order_id = o.id
      WHERE ${whereSql}
      GROUP BY o.id
      ORDER BY o.created_at DESC, o.id DESC
      LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
    [...params, limit, (page - 1) * limit]
  );
  const total = cnt[0].total;
  res.json({ items: rows, page, limit, total, pages: Math.max(1, Math.ceil(total / limit)) });
});

async function loadOrder(id, client = db) {
  const { rows } = await client.query(
    `SELECT id, customer_name, phone, address, note, status, total, created_at, updated_at
       FROM orders WHERE id = $1`,
    [id]
  );
  if (!rows.length) throw notFound('Buyurtma topilmadi');
  const { rows: items } = await client.query(
    `SELECT oi.id, oi.product_id, oi.product_name, oi.unit_price, oi.quantity, p.slug AS product_slug
       FROM order_items oi LEFT JOIN products p ON p.id = oi.product_id
      WHERE oi.order_id = $1 ORDER BY oi.id`,
    [id]
  );
  return { ...rows[0], items };
}

router.get('/orders/:id', async (req, res) => {
  res.json({ order: await loadOrder(parseId(req.params.id)) });
});

// PATCH /api/admin/orders/:id/status { status }
// Buyurtma bekor qilinsa, mahsulotlar omborga qaytariladi (shu tranzaksiyaning o'zida).
router.patch('/orders/:id/status', async (req, res) => {
  const id = parseId(req.params.id);
  const status = req.body?.status;
  if (!ORDER_STATUSES.includes(status)) {
    throw badRequest('Ma\'lumotlar noto\'g\'ri', { status: `Holat quyidagilardan biri bo'lishi kerak: ${ORDER_STATUSES.join(', ')}` });
  }

  const order = await db.withTransaction(async (client) => {
    const { rows } = await client.query('SELECT status FROM orders WHERE id = $1 FOR UPDATE', [id]);
    if (!rows.length) throw notFound('Buyurtma topilmadi');
    const current = rows[0].status;

    if (current === status) return loadOrder(id, client);
    if (current === 'cancelled') throw conflict('Bekor qilingan buyurtmaning holatini o\'zgartirib bo\'lmaydi');

    if (status === 'cancelled') {
      await client.query(
        `UPDATE products p
            SET stock = p.stock + x.qty
           FROM (SELECT product_id, sum(quantity)::int AS qty
                   FROM order_items
                  WHERE order_id = $1 AND product_id IS NOT NULL
                  GROUP BY product_id) x
          WHERE p.id = x.product_id`,
        [id]
      );
    }
    await client.query('UPDATE orders SET status = $1 WHERE id = $2', [status, id]);
    return loadOrder(id, client);
  });

  res.json({ order });
});

module.exports = router;
