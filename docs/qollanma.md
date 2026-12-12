# Qizlar Online Do'kon — texnik qo'llanma

## 1. Arxitektura

```text
 Brauzer (HTML + CSS + JS)
        │  HTTPS
        ▼
 nginx (80/443)  ── X-Forwarded-For / X-Forwarded-Proto
        │  http://127.0.0.1:PORT
        ▼
 Node.js + Express (systemd xizmati)
   ├── /api/*      → REST API (JSON)
   └── qolgani     → frontend/ papkasidagi statik fayllar
        │  pg Pool (parametrli so'rovlar)
        ▼
 PostgreSQL 16
```

- **Bitta jarayon**: API va sayt bir xil Express ilovadan beriladi, shuning uchun CORS kerak emas.
- **Konfiguratsiya** faqat env orqali (`.env.example`). Majburiy qiymat yo'q bo'lsa ilova
  tushunarli xabar bilan darhol to'xtaydi.
- **Xavfsizlik**: `helmet` (CSP va boshqa sarlavhalar), login va buyurtma uchun rate limit,
  JSON hajmi 20 KB bilan cheklangan, faqat parametrli SQL, parollar bcrypt xeshi, admin uchun JWT.
- **Graceful shutdown**: SIGTERM kelganda yangi ulanishlar qabul qilinmaydi, joriy so'rovlar
  tugatiladi, baza ulanishlari yopiladi.

### Papkalar

| Papka | Tarkibi |
|---|---|
| `backend/config.js` | env o'qish va tekshirish |
| `backend/db.js` | `pg` Pool, `withTransaction()` yordamchisi |
| `backend/app.js` | Express sozlamalari, helmet, routerlar, statik fayllar |
| `backend/server.js` | ishga tushirish va graceful shutdown |
| `backend/routes/` | `catalog.js`, `orders.js`, `auth.js`, `admin.js` |
| `backend/middleware/` | JWT tekshiruvi, rate limit, markaziy xato ishlovchisi |
| `backend/lib/` | validatsiya, HTTP xatolar, mahsulot SQL bo'laklari |
| `database/` | sxema, demo ma'lumotlar, `db:init` va `admin:create` skriptlari |
| `frontend/` | sahifalar, `assets/css`, `assets/js` (modullar), `admin/` |

## 2. API ro'yxati

Barcha javoblar JSON. Xato formati: `{ "error": "xabar", "details": { "maydon": "xabar" } }`.

### Ochiq manzillar

| Metod | Manzil | Tavsif |
|---|---|---|
| GET | `/api/health` | Ilova va baza holati (`200` yoki `503`) |
| GET | `/api/categories` | Kategoriyalar va faol mahsulotlar soni |
| GET | `/api/products` | Mahsulotlar ro'yxati (filtr, qidiruv, saralash, sahifalash) |
| GET | `/api/products/:slug` | Bitta mahsulot (`404` agar yo'q yoki yashirin) |
| POST | `/api/orders` | Buyurtma yaratish (`201`) |
| GET | `/api/orders/:id` | Buyurtma holati — faqat raqam, holat, summa, sana va tarkib |

`GET /api/products` parametrlari:

| Parametr | Misol | Izoh |
|---|---|---|
| `category` | `kosmetika` | kategoriya slugi |
| `search` | `koylak` | nom va tavsif bo'yicha; apostrof farqi hisobga olinmaydi |
| `min_price`, `max_price` | `100000` | so'mda |
| `sort` | `new`, `popular`, `price_asc`, `price_desc`, `name` | standart: `new` |
| `page`, `limit` | `2`, `12` | `limit` ≤ 50 |
| `ids` | `1,5,9` | savatchani yangilash uchun |

Javob: `{ items, page, limit, total, pages, sort }`.

`POST /api/orders` so'rovi:

```json
{
  "customer_name": "Ism Familiya",
  "phone": "+998901234567",
  "address": "Shahar, ko'cha, uy",
  "note": "ixtiyoriy",
  "items": [{ "product_id": 3, "quantity": 2 }]
}
```

Narx mijozdan olinmaydi: server har bir mahsulot narxini bazadan o'qiydi. Qoldiq yetmasa
`409`, ma'lumot noto'g'ri bo'lsa `400`, juda ko'p so'rov bo'lsa `429`.

### Admin (JWT talab qilinadi: `Authorization: Bearer <token>`)

| Metod | Manzil | Tavsif |
|---|---|---|
| POST | `/api/auth/login` | `{ email, password }` → `{ token, user }` (rate limit: 15 daqiqada 10 ta) |
| GET | `/api/auth/me` | Token egasi |
| GET | `/api/admin/stats` | Mahsulotlar, buyurtmalar soni, savdo hajmi |
| GET | `/api/admin/products` | Barcha mahsulotlar (yashirinlari ham) |
| GET | `/api/admin/products/:id` | Bitta mahsulot |
| POST | `/api/admin/products` | Yangi mahsulot (`201`) |
| PUT | `/api/admin/products/:id` | Mahsulotni to'liq yangilash |
| DELETE | `/api/admin/products/:id` | O'chirish (`204`) |
| GET | `/api/admin/orders?status=` | Buyurtmalar ro'yxati |
| GET | `/api/admin/orders/:id` | Buyurtma tafsilotlari (mijoz ma'lumotlari bilan) |
| PATCH | `/api/admin/orders/:id/status` | `{ status }` — `new`, `confirmed`, `shipped`, `delivered`, `cancelled` |

Buyurtma `cancelled` qilinsa, mahsulotlar omborga qaytariladi; bekor qilingan buyurtma
holatini qayta o'zgartirib bo'lmaydi (`409`).

## 3. Ma'lumotlar bazasi sxemasi

```text
categories 1 ──< products 1 ──< order_items >── 1 orders
users (admin)
```

| Jadval | Asosiy ustunlar | Cheklovlar |
|---|---|---|
| `users` | id, email, password_hash, role | email unikal va kichik harfda, role = `admin` |
| `categories` | id, slug, name, description, image_url, sort_order | slug unikal |
| `products` | id, category_id, slug, name, description, image_url, price, old_price, stock, is_active, is_featured | `price >= 0`, `stock >= 0`, `old_price > price`, slug unikal |
| `orders` | id, customer_name, phone, address, note, status, total | telefon `+998XXXXXXXXX`, status ro'yxatdan, `total >= 0` |
| `order_items` | id, order_id, product_id, product_name, unit_price, quantity | `quantity > 0`, `unit_price >= 0` |

Barcha jadvallarda `created_at` (va kerakli joyda `updated_at`) — `TIMESTAMPTZ`;
`updated_at` trigger orqali avtomatik yangilanadi. Indekslar: `products(category_id)`,
`products(is_active, created_at)`, `products(price)`, `orders(status, created_at)`,
`orders(created_at)`, `order_items(order_id)`, `order_items(product_id)`.

## 4. Buyurtma qanday saqlanadi (tranzaksiya)

```sql
BEGIN;
SELECT id, name, price, stock, is_active FROM products
 WHERE id = ANY($1) ORDER BY id FOR UPDATE;   -- qatorlar qulflanadi
-- qoldiq tekshiriladi, summa bazadagi narxdan hisoblanadi
INSERT INTO orders (...) RETURNING id;
INSERT INTO order_items (...);                -- har bir mahsulot uchun
UPDATE products SET stock = stock - $1 WHERE id = $2;
COMMIT;                                       -- xato bo'lsa ROLLBACK
```

`FOR UPDATE` tufayli ikki mijoz bir vaqtda oxirgi mahsulotni ololmaydi: ikkinchi
tranzaksiya birinchisi tugashini kutadi va yangilangan qoldiqni ko'radi.

## 5. Frontend sahifalari

| Manzil | Fayl | Vazifasi |
|---|---|---|
| `/` | `index.html` | Hero, kategoriyalar, mashhur mahsulotlar |
| `/catalog` | `catalog.html` | Filtrlar, qidiruv, saralash, sahifalash |
| `/product?slug=` | `product.html` | Mahsulot, miqdor, "Savatchaga qo'shish" |
| `/cart` | `cart.html` | Savatcha (localStorage) |
| `/checkout` | `checkout.html` | Buyurtma formasi |
| `/success?id=` | `success.html` | Buyurtma raqami |
| `/admin/` | `admin/index.html` | Admin panel |
