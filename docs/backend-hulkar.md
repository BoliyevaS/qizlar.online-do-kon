# Backend va deploy — Hulkar

Bu hujjat mening qismimni oddiy tilda tushuntiradi: nima qildim, qanday ishlaydi va
himoyada qanday savollar berilishi mumkin.

## Nima qildim

- **Express 5** asosidagi REST API (`backend/`), PostgreSQL ga `pg` Pool orqali ulangan.
- Bitta jarayon ham API (`/api/...`), ham sayt fayllarini (`frontend/`) beradi.
- Admin uchun login (bcryptjs + JWT) va himoyalangan boshqaruv manzillari.
- Xavfsizlik: helmet, rate limit, so'rov hajmi cheklovi, parametrli SQL, markaziy xato ishlovchisi.
- Server uchun fayllar: `deploy/qizlar-dokon.service` (systemd), `deploy/nginx-qizlar-dokon.conf`,
  `deploy/DEPLOY.md`.
- `package.json`, `.env.example`.

## Fayllar

| Fayl | Vazifasi |
|---|---|
| `server.js` | Ishga tushirish, SIGTERM da to'g'ri to'xtash |
| `app.js` | Express sozlamalari: `trust proxy`, helmet, JSON limit, routerlar, statik fayllar |
| `config.js` | env ni o'qiydi; majburiy qiymat bo'lmasa — aniq xabar va to'xtash |
| `db.js` | Pool va `withTransaction()` |
| `routes/catalog.js` | health, kategoriyalar, mahsulotlar |
| `routes/orders.js` | buyurtma yaratish va ko'rish |
| `routes/auth.js` | login, `me` |
| `routes/admin.js` | mahsulot CRUD, buyurtmalar, holat o'zgartirish, statistika |
| `middleware/auth.js` | JWT tekshiruvi |
| `middleware/rate-limit.js` | login va buyurtma uchun cheklov |
| `middleware/error-handler.js` | barcha xatolarni bitta joyda JSON ga aylantiradi |
| `lib/validate.js` | ma'lumot tekshiruvi, telefon formati, slug |

## So'rov qanday ishlaydi (misol: buyurtma)

1. Brauzer `POST /api/orders` yuboradi.
2. `orderLimiter` — bitta IP dan 15 daqiqada 20 tadan ortiq buyurtma bo'lmasin.
3. `express.json({ limit: '20kb' })` — katta so'rov `413` bilan rad etiladi.
4. `validateOrder()` — ism, telefon (`+998XXXXXXXXX`), manzil, mahsulotlar tekshiriladi;
   xato bo'lsa `400` va qaysi maydon xato ekani (`details`).
5. Tranzaksiya:
   - `SELECT ... FOR UPDATE` — mahsulot qatorlari qulflanadi;
   - narx **bazadan** olinadi (mijoz yuborgan narx umuman ishlatilmaydi);
   - qoldiq yetmasa `409`;
   - `orders`, `order_items` ga yoziladi, `stock` kamaytiriladi;
   - `COMMIT` (xato bo'lsa `ROLLBACK` — yarim yozilgan buyurtma qolmaydi).
6. Javob: `201` va buyurtma raqami.

## HTTP kodlar

| Kod | Qachon |
|---|---|
| 200 / 201 / 204 | muvaffaqiyat / yaratildi / o'chirildi |
| 400 | ma'lumot noto'g'ri, JSON buzilgan |
| 401 | token yo'q, noto'g'ri yoki muddati tugagan; login xato |
| 404 | topilmadi |
| 405 | noto'g'ri metod |
| 409 | qoldiq yetmaydi, bekor qilingan buyurtmani o'zgartirish |
| 413 | so'rov juda katta |
| 429 | juda ko'p urinish |
| 500 | kutilmagan xato (tafsiloti faqat server logida) |
| 503 | `/api/health` — baza ishlamayapti |

## Xavfsizlik choralari

- **SQL injection**: barcha so'rovlar `$1, $2` parametrlari bilan; foydalanuvchi matni SQL
  ga hech qachon qo'shib yozilmaydi. Saralash faqat oldindan belgilangan ro'yxatdan tanlanadi.
- **Parollar**: bcryptjs xeshi; login paytida email topilmasa ham soxta xesh bilan
  solishtiriladi — javob vaqtidan email borligini bilib bo'lmaydi.
- **JWT**: HS256, 8 soat, `JWT_SECRET` kamida 32 belgi. Har so'rovda foydalanuvchi bazada
  borligi tekshiriladi.
- **helmet**: Content-Security-Policy (faqat o'z skriptlarimiz), clickjacking himoyasi va h.k.
- **Rate limit**: login — 15 daqiqada 10 urinish; buyurtma — 15 daqiqada 20 ta.
- **Ochiq buyurtma ko'rinishi** (`GET /api/orders/:id`) ism, telefon va manzilni qaytarmaydi.
- **Maxfiy sozlamalar** faqat `.env` da, u `.gitignore` da.

## Deploy

- Ilova faqat `127.0.0.1:PORT` da tinglaydi (productionda boshqa HOST bo'lsa ishga tushmaydi).
- `app.set('trust proxy', 1)` — nginx yuborgan `X-Forwarded-For` dan haqiqiy IP olinadi
  (rate limit to'g'ri ishlashi uchun).
- systemd: `Restart=on-failure`, alohida foydalanuvchi, `ProtectSystem=strict` va boshqa cheklovlar.
- `systemctl restart` SIGTERM yuboradi → server joriy so'rovlarni tugatib, Pool ni yopadi.
- Docker va PM2 ishlatilmaydi; native modullar yo'q (`bcrypt` emas, `bcryptjs`) — ARM64 da
  kompilyatsiyasiz o'rnatiladi.

## Ehtimoliy savollar va javoblar

**S: Nega eski `http` server o'rniga Express?**
J: Eski kodda yo'llar qo'lda `if` bilan tekshirilardi, ma'lumotlar xotirada edi va server
qayta ishga tushsa yo'qolardi. Express routerlar, middleware va xato ishlovchisini beradi;
ma'lumotlar endi PostgreSQL da saqlanadi.

**S: Nega narxni frontenddan olmaysiz?**
J: Brauzerdagi ma'lumotni foydalanuvchi o'zgartirishi mumkin (masalan, narxni 1 so'm qilib
yuborish). Shuning uchun summa faqat serverda, bazadagi narxdan hisoblanadi.

**S: Tranzaksiya nima va nega kerak?**
J: Bir nechta so'rov "hammasi yoki hech biri" tamoyilida bajariladi. Buyurtma yozilib,
qoldiq kamaymay qolishi mumkin emas.

**S: `FOR UPDATE` nima qiladi?**
J: Tanlangan mahsulot qatorlarini tranzaksiya tugaguncha qulflaydi. Bir vaqtda kelgan
ikkinchi buyurtma kutadi va yangilangan qoldiqni ko'radi. Sinovda 2 dona qolgan mahsulotga
bir vaqtda 5 ta buyurtma yuborildi — faqat 2 tasi qabul qilindi, qoldiq 0 bo'ldi.

**S: JWT qayerda saqlanadi?**
J: Admin panelda `sessionStorage` da — brauzer yopilganda o'chadi. Server tokenni
`JWT_SECRET` bilan tekshiradi.

**S: Server to'xtatilganda nima bo'ladi?**
J: SIGTERM ushlanadi: yangi ulanishlar qabul qilinmaydi, ochiq so'rovlar tugatiladi,
baza ulanishlari yopiladi; 10 soniyada tugamasa majburan chiqiladi.

**S: Sozlama yetishmasa-chi?**
J: `config.js` ishga tushishda hammasini tekshiradi va, masalan,
"JWT_SECRET belgilanmagan" deb aniq yozib, darhol to'xtaydi.
