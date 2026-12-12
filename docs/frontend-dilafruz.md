# Frontend — Dilafruz (jamoa sardori)

Bu hujjat mening qismimni oddiy tilda tushuntiradi: nima qildim, qanday ishlaydi va
himoyada qanday savollar berilishi mumkin.

## Nima qildim

Framework ishlatmasdan (faqat HTML, CSS, JavaScript) to'liq do'kon interfeysi va admin panel:

| Sahifa | Fayl | Imkoniyatlar |
|---|---|---|
| Bosh sahifa | `index.html` | Hero bo'limi, kategoriyalar, mashhur mahsulotlar, afzalliklar |
| Katalog | `catalog.html` | Kategoriya va narx filtri, qidiruv, saralash, sahifalash, skeleton yuklanish |
| Mahsulot | `product.html` | Rasm, tavsif, narx va chegirma, qoldiq, miqdor, "Savatchaga qo'shish", o'xshash mahsulotlar |
| Savatcha | `cart.html` | localStorage, miqdorni o'zgartirish, o'chirish, jami summa, narxni serverdan yangilash |
| Rasmiylashtirish | `checkout.html` | Ism, telefon (+998 tekshiruvi), manzil, izoh → API |
| Muvaffaqiyat | `success.html` | Buyurtma raqami va tarkibi |
| Admin panel | `admin/index.html` | Kirish, mahsulot qo'shish/tahrirlash/o'chirish, buyurtmalar va holatlar |
| 404 | `404.html` | Chiroyli "sahifa topilmadi" |

Har bir sahifada: "Bu o'quv/demo loyiha — haqiqiy shaxsiy ma'lumot kiritmang." banneri.

## Tuzilma

```text
frontend/
├── *.html                 sahifalar
├── admin/index.html       admin panel
└── assets/
    ├── css/style.css      umumiy dizayn (ranglar, tugmalar, kartochkalar, responsive)
    ├── css/admin.css      admin panel uslublari
    ├── img/               favicon va zaxira rasm
    └── js/
        ├── api.js         API bilan ishlash (fetch, xatolar)
        ├── cart.js        savatcha (localStorage)
        ├── ui.js          header/footer, toast, narx formati, mahsulot kartochkasi
        └── pages/         har bir sahifa uchun alohida modul
```

JavaScript **ES modullar** (`import`/`export`) bilan yozilgan — har bir fayl bitta vazifani bajaradi.

## Dizayn

- Ranglar: yumshoq pushti (`--rose-*`), asosiy rang `#c24d78`, matn uchun to'q olxo'ri rang,
  oltin urg'u. Hammasi CSS o'zgaruvchilarida (`:root`) — bir joyda o'zgartiriladi.
- Shriftlar: sarlavhalar — **Playfair Display**, matn — **Manrope** (Google Fonts).
- Animatsiyalar: kartochkalar ketma-ket paydo bo'ladi, hover'da rasm kattalashadi,
  savatcha belgisi "sakraydi", toast xabarlar silliq chiqadi. `prefers-reduced-motion`
  yoqilgan bo'lsa animatsiyalar o'chiriladi.
- Responsive: 1100px, 900px, 640px chegaralari; telefonda menyu yashirinadi va tugma
  orqali ochiladi, katalogda filtrlar alohida tugma bilan ochiladi.

## Qanday ishlaydi

- **Barcha ma'lumot API dan**: kodda birorta ham mahsulot yozilmagan. Masalan, katalog
  `GET /api/products?category=...&sort=...&page=...` ni chaqiradi.
- **Filtr holati URL da**: `/catalog?category=kosmetika&sort=price_asc` — havolani ulashish
  mumkin, "orqaga" tugmasi to'g'ri ishlaydi.
- **Skeleton**: ma'lumot kelguncha kulrang "miltillovchi" kartochkalar ko'rsatiladi.
- **Xato holatlari**: server javob bermasa — "Ma'lumotlarni yuklab bo'lmadi" va
  "Qayta urinish" tugmasi; natija bo'lmasa — "Hech narsa topilmadi".
- **Savatcha**: `localStorage` da (`qizlar_cart_v1`). Savatcha ochilganda narx va qoldiq
  serverdan qayta olinadi; mahsulot tugagan bo'lsa ogohlantirish chiqadi va rasmiylashtirish
  to'xtatiladi.
- **Checkout**: telefon yozilayotganda `+998 90 123 45 67` ko'rinishiga keltiriladi;
  yuborishdan oldin tekshiriladi; server xatolari tegishli maydon ostida ko'rsatiladi.
- **Admin panel**: login → token `sessionStorage` da; har so'rovda
  `Authorization: Bearer ...` yuboriladi; token eskirsa avtomatik login sahifasiga qaytadi.
  O'chirish va bekor qilishdan oldin tasdiqlash oynasi chiqadi.

## Xavfsizlik (frontend tomoni)

- **XSS himoyasi**: API dan kelgan har qanday matn `escapeHtml()` orqali sahifaga qo'yiladi;
  rasm manzili faqat `http(s)://` bo'lsa ishlatiladi.
- **CSP**: server faqat bizning skriptlarimizga ruxsat beradi, shuning uchun HTML ichida
  inline `<script>` yoki `onclick` yo'q — hamma hodisalar JS fayllarda.
- Narx brauzerda faqat ko'rsatish uchun; haqiqiy summani server hisoblaydi.

## Ehtimoliy savollar va javoblar

**S: Nega React yoki Vue emas?**
J: Topshiriq talabi — sof HTML/CSS/JS. Kod modullarga bo'lingan (`api.js`, `cart.js`,
`ui.js`, `pages/*`), shuning uchun framework'siz ham tartibli.

**S: Savatcha qayerda saqlanadi va nega?**
J: Brauzerning `localStorage` xotirasida. Ro'yxatdan o'tish shart emas, sahifa yangilansa
yoki brauzer yopilsa ham savatcha saqlanib qoladi.

**S: Mahsulot narxi savatchada eskirib qolsa-chi?**
J: Savatcha sahifasi ochilganda `GET /api/products?ids=...` orqali narx va qoldiq
yangilanadi. Buyurtma summasini baribir server bazadagi narxdan hisoblaydi.

**S: Telefon raqami qanday tekshiriladi?**
J: Bo'sh joy va chiziqlar olib tashlanadi, so'ng `^\+998\d{9}$` ifodasi bilan tekshiriladi.
Server ham xuddi shunday tekshiradi — brauzerni chetlab o'tib bo'lmaydi.

**S: Sahifa mobil qurilmada qanday ko'rinadi?**
J: CSS Grid va media so'rovlar: telefonda mahsulotlar 2 ustunda, menyu "gamburger"
tugmasi orqali ochiladi, formalar bir ustunga tushadi.

**S: Rasm yuklanmasa nima bo'ladi?**
J: Global `error` tinglovchisi rasmni `placeholder.svg` (pushti "Rasm mavjud emas")
bilan almashtiradi.

**S: Admin parolini kim biladi?**
J: Kodda ham, hujjatlarda ham parol yo'q. Admin serverda `npm run admin:create` bilan
yaratiladi va parol faqat o'sha odamga ma'lum.
