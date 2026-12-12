# Ma'lumotlar bazasi — Sevara

Bu hujjat mening qismimni oddiy tilda tushuntiradi: nima qildim, qanday ishlaydi va
himoyada qanday savollar berilishi mumkin.

## Nima qildim

1. **`database/schema.sql`** — PostgreSQL 16 uchun 5 ta jadval:
   `users`, `categories`, `products`, `orders`, `order_items`.
2. **`database/seed.sql`** — 6 ta kategoriya va 28 ta demo mahsulot (o'zbekcha nom va
   tavsif, narxlar so'mda, rasmlar images.unsplash.com dan). Admin foydalanuvchi bu yerda yo'q.
3. **`database/init.js`** — `npm run db:init`: sxema va demo ma'lumotlarni bitta
   tranzaksiyada qo'llaydi.
4. **`database/create-admin.js`** — `npm run admin:create`: adminni terminal orqali yaratadi.
5. **`database/connection.js`** — ulanish sozlamalarini env dan o'qiydi.

## Jadvallar va bog'lanishlar

```text
categories 1 ──< products 1 ──< order_items >── 1 orders
users — faqat adminlar
```

- Bitta kategoriyada ko'p mahsulot bor (`products.category_id → categories.id`).
- Bitta buyurtmada ko'p qator bor (`order_items.order_id → orders.id`).
- Har bir qator bitta mahsulotga ishora qiladi (`order_items.product_id → products.id`).

### Muhim qarorlar

| Qaror | Nima uchun |
|---|---|
| `BIGINT GENERATED ALWAYS AS IDENTITY` | PostgreSQL ning zamonaviy avtoinkrement usuli (`SERIAL` o'rniga) |
| Narx `INTEGER` (so'm) | So'mda tiyin ishlatilmaydi; butun son yaxlitlash xatosini bermaydi |
| `CHECK (price >= 0)`, `CHECK (stock >= 0)`, `CHECK (quantity > 0)` | Noto'g'ri qiymat dastur xato qilsa ham bazaga yozilmaydi |
| `old_price > price` | Chegirma narxi doim joriy narxdan katta bo'ladi |
| Telefon `CHECK (phone ~ '^\+998[0-9]{9}$')` | Faqat O'zbekiston formatidagi raqam |
| Status ro'yxati `CHECK (status IN (...))` | Faqat 5 ta ruxsat etilgan holat |
| `order_items.product_name`, `unit_price` | Buyurtma paytidagi nom va narx saqlanadi — keyin narx o'zgarsa ham tarix to'g'ri qoladi |
| `ON DELETE CASCADE` (order → items) | Buyurtma o'chsa, uning qatorlari ham o'chadi |
| `ON DELETE SET NULL` (product → items) | Mahsulot o'chsa ham eski buyurtma saqlanib qoladi |
| `ON DELETE RESTRICT` (category → products) | Ichida mahsulot bor kategoriyani o'chirib bo'lmaydi |
| `TIMESTAMPTZ` | Vaqt mintaqasi bilan saqlanadi, server qayerda bo'lishidan qat'i nazar to'g'ri |
| `updated_at` trigger | Qator o'zgarganda vaqt avtomatik yangilanadi |
| Indekslar | Kategoriya bo'yicha filtr, narx bo'yicha saralash, buyurtmalarni holat bo'yicha ko'rish tezroq |

## Idempotentlik (qayta ishga tushirish xavfsizligi)

- `CREATE TABLE IF NOT EXISTS`, `CREATE INDEX IF NOT EXISTS`,
  `CREATE OR REPLACE FUNCTION/TRIGGER`.
- Demo ma'lumotlar `ON CONFLICT (slug) DO NOTHING` bilan — ikkinchi marta qo'shilmaydi va
  admin o'zgartirgan narx yoki qoldiq ustidan yozilmaydi.
- Hammasi bitta tranzaksiyada: biror qism xato bersa, hech narsa o'zgarmaydi.

## Admin yaratish xavfsizligi

- Email va parol **faqat terminalda** so'raladi; parol yozilganda ekranda ko'rinmaydi.
- Parolni buyruq argumenti sifatida berib bo'lmaydi (shell tarixida qolmasligi uchun).
- Parol ikki marta so'raladi, kamida 8 belgi.
- Bazaga faqat **bcrypt xeshi** (12 raund) yoziladi; parolning o'zi hech qayerga chiqmaydi.
- Shu email bilan admin bo'lsa — paroli yangilanadi.

## Ehtimoliy savollar va javoblar

**S: Nega MySQL emas, PostgreSQL?**
J: Serverda PostgreSQL 16 bor. U `CHECK`, `TIMESTAMPTZ`, `FOR UPDATE`, `IDENTITY` ni
to'liq qo'llaydi. Eski `database.sql` MySQL sintaksisida (`AUTO_INCREMENT`) edi va
PostgreSQL da ishlamas edi, shuning uchun qayta yozdik.

**S: Normalizatsiya qanday?**
J: Kategoriya nomi mahsulotda takrorlanmaydi — `category_id` orqali bog'langan.
Buyurtma va uning qatorlari alohida jadvalda (1:N). `order_items` dagi `product_name`
va `unit_price` — ataylab qilingan "surat" (snapshot): bu tarixiy ma'lumot.

**S: Ikki kishi bir vaqtda oxirgi mahsulotni olsa nima bo'ladi?**
J: Backend `SELECT ... FOR UPDATE` bilan qatorni qulflaydi. Bundan tashqari bazadagi
`CHECK (stock >= 0)` qoldiq manfiy bo'lishiga hech qachon yo'l qo'ymaydi.

**S: Seed faylida nega admin yo'q?**
J: Parol xeshini gitga qo'yish xavfli — hamma bir xil admin parolini bilib oladi.
Admin har bir serverda `npm run admin:create` bilan alohida yaratiladi.

**S: Indeks nima beradi?**
J: Jadvalni boshidan oxirigacha o'qimasdan kerakli qatorlarni tez topish. Masalan,
`products(category_id)` kategoriya bo'yicha filtrni tezlashtiradi.

**S: `db:init` ni ikki marta ishga tushirsa nima bo'ladi?**
J: Hech narsa buzilmaydi: jadvallar bor bo'lsa qayta yaratilmaydi, mahsulotlar slug
bo'yicha tekshiriladi va dublikat bo'lmaydi.
