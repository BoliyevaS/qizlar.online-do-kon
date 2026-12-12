# Qizlar Online Do'kon

Ayollar uchun onlayn do'kon: kiyimlar, sumkalar, poyabzallar, aksessuarlar, kosmetika va
taqinchoqlar. Mijoz katalogdan mahsulot tanlaydi, savatchaga qo'shadi va ro'yxatdan
o'tmasdan buyurtma beradi. Admin panelda mahsulotlar va buyurtmalar boshqariladi.

> **Bu o'quv/demo loyiha — haqiqiy shaxsiy ma'lumot kiritmang.**

## Jamoa va vazifalar

| A'zo | Vazifa | Asosiy fayllar |
|---|---|---|
| **Dilafruz** — jamoa sardori | Frontend (dizayn, sahifalar, admin panel interfeysi) | `frontend/`, [docs/frontend-dilafruz.md](docs/frontend-dilafruz.md) |
| **Sevara** — repozitoriy egasi | Ma'lumotlar bazasi (sxema, demo ma'lumotlar, skriptlar) | `database/`, [docs/database-sevara.md](docs/database-sevara.md) |
| **Hulkar** | Backend (REST API, xavfsizlik) va deploy fayllari | `backend/`, `deploy/`, [docs/backend-hulkar.md](docs/backend-hulkar.md) |

## Texnologiyalar

- **Frontend:** HTML, CSS, vanilla JavaScript (ES modullar), Google Fonts
- **Backend:** Node.js 22, Express 5, `pg` (node-postgres), `bcryptjs`, `jsonwebtoken`, `helmet`, `express-rate-limit`
- **Ma'lumotlar bazasi:** PostgreSQL 16
- **Server:** Ubuntu 24.04 (ARM64), systemd + nginx

Bitta Express jarayoni `/api` ostida API ni, qolgan manzillarda frontend fayllarini beradi.

## Loyiha tuzilmasi

```text
backend/     Express ilova: server.js, app.js, routes/, middleware/, lib/
database/    schema.sql, seed.sql, init.js (db:init), create-admin.js (admin:create)
frontend/    index, catalog, product, cart, checkout, success sahifalari va admin/
deploy/      systemd va nginx shablonlari, DEPLOY.md
docs/        qo'llanma va har bir a'zo uchun tushuntirish
scripts/     check-syntax.js (npm run check)
```

## Lokal ishga tushirish

Talablar: Node.js 22+, PostgreSQL 16.

```bash
# 1. Bog'liqliklar
npm install

# 2. Baza yaratish (psql orqali, parol interaktiv so'raladi)
createuser --pwprompt DB_USER
createdb --owner DB_USER DB_NAME

# 3. Sozlamalar
cp .env.example .env
#   .env ichida DATABASE_URL va JWT_SECRET ni to'ldiring

# 4. Jadvallar + demo mahsulotlar (qayta ishga tushirish xavfsiz)
npm run db:init

# 5. Admin yaratish (email va parol terminalda so'raladi, parol ko'rinmaydi)
npm run admin:create

# 6. Ishga tushirish
npm start          # yoki: npm run dev  (fayl o'zgarsa qayta yuklanadi)
```

So'ng brauzerda: `http://127.0.0.1:3000` (do'kon) va `http://127.0.0.1:3000/admin` (admin panel).

Boshqa buyruqlar:

| Buyruq | Vazifasi |
|---|---|
| `npm run check` | Barcha `.js` fayllarni `node --check` bilan tekshiradi |
| `npm run db:init` | `schema.sql` + `seed.sql` ni qo'llaydi |
| `npm run admin:create` | Admin yaratadi yoki parolini yangilaydi |

## Serverga joylash (qisqacha)

1. Serverda Node.js 22, PostgreSQL 16 va nginx o'rnatilgan bo'lishi kerak.
2. Kod `APP_DIR` ga joylanadi, `npm ci --omit=dev`, `.env` faqat serverda to'ldiriladi
   (`NODE_ENV=production`, `HOST=127.0.0.1`, `PORT`, `DATABASE_URL`, `JWT_SECRET`).
3. `npm run db:init` va `npm run admin:create`.
4. `deploy/qizlar-dokon.service` → systemd xizmati; `deploy/nginx-qizlar-dokon.conf` → nginx.
5. Ilova faqat `127.0.0.1:PORT` da tinglaydi; tashqaridan nginx orqali kiriladi.

Batafsil: [deploy/DEPLOY.md](deploy/DEPLOY.md). Arxitektura va API ro'yxati: [docs/qollanma.md](docs/qollanma.md).
