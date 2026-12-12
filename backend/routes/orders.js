'use strict';

// Ochiq buyurtma API: buyurtma berish va uning holatini ko'rish.

const express = require('express');
const db = require('../db');
const { HttpError, conflict, notFound } = require('../lib/http-error');
const { Validator, normalizePhone, parseId, PHONE_RE } = require('../lib/validate');
const { orderLimiter } = require('../middleware/rate-limit');

const router = express.Router();

const MAX_ITEMS = 50;
const MAX_QTY = 99;

function validateOrder(body) {
  const v = new Validator(body);
  const customer_name = v.string('customer_name', { required: true, min: 2, max: 100, label: 'Ism' });
  const address = v.string('address', { required: true, min: 5, max: 300, label: 'Manzil' });
  const note = v.string('note', { max: 500, label: 'Izoh' });

  const phone = normalizePhone(body?.phone);
  if (!PHONE_RE.test(phone)) v.fail('phone', 'Telefon raqami +998XXXXXXXXX formatida bo\'lishi kerak');

  // Mahsulotlar: [{ product_id, quantity }]. Bir xil mahsulot bir necha marta kelsa — qo'shamiz.
  const items = new Map();
  const rawItems = body?.items;
  if (!Array.isArray(rawItems) || rawItems.length === 0) {
    v.fail('items', 'Savatcha bo\'sh');
  } else if (rawItems.length > MAX_ITEMS) {
    v.fail('items', `Bitta buyurtmada ${MAX_ITEMS} tadan ortiq mahsulot bo'lmasin`);
  } else {
    for (const it of rawItems) {
      const id = Number(it?.product_id);
      const qty = Number(it?.quantity);
      if (!Number.isSafeInteger(id) || id < 1 || !Number.isInteger(qty) || qty < 1 || qty > MAX_QTY) {
        v.fail('items', `Mahsulot ID yoki miqdori noto'g'ri (miqdor 1..${MAX_QTY})`);
        break;
      }
      items.set(id, (items.get(id) || 0) + qty);
    }
    for (const qty of items.values()) {
      if (qty > MAX_QTY) v.fail('items', `Bitta mahsulotdan ${MAX_QTY} tadan ortiq buyurtma qilib bo'lmaydi`);
    }
  }

  v.throwIfErrors('Buyurtma ma\'lumotlarida xato bor');
  return { customer_name, phone, address, note, items };
}

// POST /api/orders — buyurtma yaratish.
// Narx mijozdan OLINMAYDI: har bir mahsulot narxi bazadan o'qiladi.
// Qoldiqni tekshirish va kamaytirish bitta tranzaksiyada, SELECT ... FOR UPDATE bilan:
// bir vaqtda kelgan ikki buyurtma oxirgi mahsulotni ikki marta sotib yubora olmaydi.
router.post('/', orderLimiter, async (req, res) => {
  const order = validateOrder(req.body);
  const ids = [...order.items.keys()].sort((a, b) => a - b); // tartib — deadlockning oldini oladi

  const created = await db.withTransaction(async (client) => {
    const { rows: products } = await client.query(
      `SELECT id, name, price, stock, is_active
         FROM products
        WHERE id = ANY($1::bigint[])
        ORDER BY id
          FOR UPDATE`,
      [ids]
    );
    const byId = new Map(products.map((p) => [p.id, p]));

    const problems = [];
    let total = 0;
    for (const id of ids) {
      const qty = order.items.get(id);
      const p = byId.get(id);
      if (!p || !p.is_active) {
        problems.push({ product_id: id, reason: 'not_found', message: 'Mahsulot sotuvda mavjud emas' });
      } else if (p.stock < qty) {
        problems.push({
          product_id: id,
          reason: 'out_of_stock',
          available: p.stock,
          message: `"${p.name}" dan omborda faqat ${p.stock} dona qolgan`,
        });
      } else {
        total += p.price * qty;
      }
    }
    if (problems.length) {
      throw conflict(problems.map((x) => x.message).join('. '), { items: problems });
    }

    const { rows: orderRows } = await client.query(
      `INSERT INTO orders (customer_name, phone, address, note, total)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, status, total, created_at`,
      [order.customer_name, order.phone, order.address, order.note, total]
    );
    const newOrder = orderRows[0];

    for (const id of ids) {
      const qty = order.items.get(id);
      const p = byId.get(id);
      await client.query(
        `INSERT INTO order_items (order_id, product_id, product_name, unit_price, quantity)
         VALUES ($1, $2, $3, $4, $5)`,
        [newOrder.id, id, p.name, p.price, qty]
      );
      await client.query('UPDATE products SET stock = stock - $1 WHERE id = $2', [qty, id]);
    }
    return newOrder;
  });

  res.status(201).location(`/api/orders/${created.id}`).json({ order: created });
});

// GET /api/orders/:id — buyurtma holati. Faqat cheklangan maydonlar:
// ism, telefon va manzil ochiq API orqali QAYTARILMAYDI.
router.get('/:id', async (req, res) => {
  const id = parseId(req.params.id);
  const { rows } = await db.query('SELECT id, status, total, created_at FROM orders WHERE id = $1', [id]);
  if (!rows.length) throw notFound('Buyurtma topilmadi');
  const { rows: items } = await db.query(
    `SELECT product_name, unit_price, quantity
       FROM order_items WHERE order_id = $1 ORDER BY id`,
    [id]
  );
  res.json({ order: { ...rows[0], items } });
});

// Tasodifan boshqa metod bilan kelsa
router.all('/', (_req, res) => {
  res.set('Allow', 'POST');
  throw new HttpError(405, 'Bu manzil faqat POST so\'rovini qabul qiladi');
});

module.exports = router;
