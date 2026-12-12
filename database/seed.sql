-- =====================================================================
--  Qizlar Online Do'kon — boshlang'ich (demo) ma'lumotlar
--  Mas'ul: Sevara (ma'lumotlar bazasi)
--
--  * Idempotent: ON CONFLICT (slug) DO NOTHING — qayta ishga tushirilsa
--    dublikat yaratilmaydi va admin qilgan o'zgarishlar ustidan yozilmaydi.
--  * Bu yerda admin foydalanuvchi YO'Q. Admin faqat
--    `npm run admin:create` buyrug'i orqali yaratiladi.
--  * Narxlar so'mda. Rasmlar: images.unsplash.com (bepul litsenziya).
-- =====================================================================

INSERT INTO categories (slug, name, description, image_url, sort_order) VALUES
  ('kiyimlar',     'Kiyimlar',      'Ko''ylaklar, kurtkalar va kundalik kiyimlar',
   'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=800&q=80', 1),
  ('sumkalar',     'Sumkalar',      'Charm sumkalar, klatchlar va yozgi sumkalar',
   'https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&w=800&q=80', 2),
  ('poyabzallar',  'Poyabzallar',   'Tufli, sandal va qulay kundalik poyabzallar',
   'https://images.unsplash.com/photo-1515347619252-60a4bf4fff4f?auto=format&fit=crop&w=800&q=80', 3),
  ('aksessuarlar', 'Aksessuarlar',  'Ko''zoynaklar, soatlar va boshqa aksessuarlar',
   'https://images.unsplash.com/photo-1511499767150-a48a237f0083?auto=format&fit=crop&w=800&q=80', 4),
  ('kosmetika',    'Kosmetika',     'Makiyaj va teri parvarishi vositalari',
   'https://images.unsplash.com/photo-1512496015851-a90fb38ba796?auto=format&fit=crop&w=800&q=80', 5),
  ('taqinchoqlar', 'Taqinchoqlar',  'Sirg''alar, uzuklar, marjon va bilaguzuklar',
   'https://images.unsplash.com/photo-1611591437281-460bfbe1220a?auto=format&fit=crop&w=800&q=80', 6)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO products (category_id, slug, name, description, image_url, price, old_price, stock, is_featured)
SELECT c.id, v.slug, v.name, v.description,
       'https://images.unsplash.com/photo-' || v.photo || '?auto=format&fit=crop&w=800&q=80',
       v.price, v.old_price, v.stock, v.is_featured
FROM (VALUES
  -- ------------------------------ Kiyimlar ------------------------------
  ('kiyimlar', 'qizil-yozgi-koylak', 'Qizil yozgi ko''ylak',
   'Yengil shifon matodan tikilgan, belbog''li yozgi ko''ylak. Bayram va sayrlar uchun ayni muddao.',
   '1572804013309-59a88b7e92f1', 389000, 459000, 14, TRUE),
  ('kiyimlar', 'hilpiraydigan-kechki-koylak', 'Hilpiraydigan kechki ko''ylak',
   'Uzun, keng etakli kechki ko''ylak. To''y va tantanali kechalar uchun nafis tanlov.',
   '1595777457583-95e059d581b8', 649000, NULL, 6, TRUE),
  ('kiyimlar', 'havorang-maksi-koylak', 'Havorang maksi ko''ylak',
   'Ochiq havorang, yengil va havo o''tkazuvchan maksi ko''ylak. Issiq kunlar uchun qulay.',
   '1539008835657-9e8e9680c956', 329000, NULL, 10, FALSE),
  ('kiyimlar', 'oq-nafis-koylak', 'Oq "Nafis" ko''ylak',
   'Yelkasi ochiq, qisqa oq ko''ylak. Paxta aralash mato, terini qizdirmaydi.',
   '1515372039744-b8f02a3ae446', 299000, 349000, 12, FALSE),
  ('kiyimlar', 'toqilgan-poncho', 'To''qilgan poncho',
   'Yumshoq ipdan qo''lda to''qilgan, popukli poncho. Salqin kechalar uchun.',
   '1434389677669-e08b4cac3105', 249000, NULL, 9, FALSE),
  ('kiyimlar', 'qora-charm-kurtka', 'Qora charm kurtka',
   'Sun''iy charmdan tikilgan klassik kurtka. Ko''ylak va jinsi bilan birdek mos tushadi.',
   '1551028719-00167b16eac5', 899000, 1050000, 4, TRUE),
  ('kiyimlar', 'pushti-keng-shim', 'Pushti keng shim',
   'Rezinkali beli bilan qulay, yumshoq matodan tikilgan keng shim.',
   '1594633312681-425c7b97ccd1', 279000, NULL, 15, FALSE),
  ('kiyimlar', 'terrakota-bomber', 'Terrakota bomber kurtka',
   'Yengil bomber kurtka, bahor va kuz mavsumi uchun. Hozircha omborda qolmagan.',
   '1591047139829-d91aecb6caea', 459000, NULL, 0, FALSE),

  -- ------------------------------ Sumkalar ------------------------------
  ('sumkalar', 'qizil-charm-sumka', 'Qizil charm sumka',
   'Qattiq shaklli, oltin rang qulfli qo''l sumkasi. Ish va bayramlar uchun.',
   '1584917865442-de89df76afd3', 529000, 599000, 7, TRUE),
  ('sumkalar', 'toqima-savat-sumka', 'To''qima savat-sumka',
   'Tabiiy materialdan to''qilgan, charm tutqichli yozgi sumka.',
   '1590874103328-eac38a683ce7', 319000, NULL, 11, FALSE),
  ('sumkalar', 'pushti-klatch', 'Pushti klatch',
   'Zanjir bandli kichik klatch. Telefon, kalit va pomada bemalol sig''adi.',
   '1566150905458-1bf1fc113f0d', 239000, 289000, 13, FALSE),

  -- ----------------------------- Poyabzallar ----------------------------
  ('poyabzallar', 'toq-kok-tufli', 'To''q ko''k tufli',
   'Zamsh ko''rinishidagi klassik baland poshnali tufli. Poshna balandligi 9 sm.',
   '1515347619252-60a4bf4fff4f', 389000, NULL, 8, TRUE),
  ('poyabzallar', 'gulli-baland-poshnali-tufli', 'Gulli baland poshnali tufli',
   'Gul naqshli, ingichka poshnali tufli. Bahoriy obraz uchun yorqin urg''u.',
   '1543163521-1bf539c55dd2', 459000, 520000, 5, FALSE),
  ('poyabzallar', 'qulay-yozgi-sandal', 'Qulay yozgi sandal',
   'Anatomik tagcharmli, ikki tasmali sandal. Kun bo''yi yurish uchun qulay.',
   '1603487742131-4160ec999306', 219000, NULL, 20, FALSE),
  ('poyabzallar', 'zumrad-loafer', 'Zumrad rang loafer',
   'Yumshoq charmdan tikilgan, bog''ichli zumrad rang poyabzal.',
   '1560343090-f0409e92791a', 349000, NULL, 3, FALSE),

  -- ----------------------------- Aksessuarlar ---------------------------
  ('aksessuarlar', 'quyosh-kozoynagi', 'Quyoshdan himoya ko''zoynagi',
   'UV400 himoyali, yengil metall gardishli dumaloq ko''zoynak.',
   '1511499767150-a48a237f0083', 189000, 229000, 18, TRUE),
  ('aksessuarlar', 'nafis-qol-soati', 'Nafis qo''l soati',
   'Ingichka charm tasmali, minimalistik siferblatli ayollar soati.',
   '1576053139778-7e32f2ae3cfd', 599000, NULL, 6, FALSE),

  -- ------------------------------ Kosmetika -----------------------------
  ('kosmetika', 'koz-boyogi-palitrasi', 'Ko''z bo''yog''i palitrasi',
   '35 xil rangli palitra: matli va yaltiroq soyalar. Kundalik va kechki makiyaj uchun.',
   '1512496015851-a90fb38ba796', 179000, NULL, 25, TRUE),
  ('kosmetika', 'makiyaj-chotkalari', 'Makiyaj cho''tkalari to''plami',
   'Yumshoq sun''iy tukli 8 ta cho''tka. Pudra, upa-elik va soyalar uchun.',
   '1596462502278-27bfdc403348', 149000, 179000, 16, FALSE),
  ('kosmetika', 'hajm-beruvchi-tush', 'Hajm beruvchi tush',
   'Kipriklarga hajm va uzunlik beradi, kun bo''yi to''kilmaydi.',
   '1631214540553-ff044a3ff1d4', 89000, NULL, 30, FALSE),
  ('kosmetika', 'namlovchi-yuz-kremi', 'Namlovchi yuz kremi',
   'Gialuron kislotali yengil krem. Terini 24 soat davomida namlaydi.',
   '1608248597279-f99d160bfcbc', 129000, NULL, 22, FALSE),
  ('kosmetika', 'tabiiy-yuz-serumi', 'Tabiiy yuz serumi',
   'O''simlik moylari asosidagi serum. Terini oziqlantiradi va tiniqlashtiradi.',
   '1612817288484-6f916006741a', 159000, 199000, 12, FALSE),

  -- ----------------------------- Taqinchoqlar ---------------------------
  ('taqinchoqlar', 'kok-toshli-sirgalar', 'Ko''k toshli sirg''alar',
   'Kumush rang, ko''k toshli osma sirg''alar. Kechki libos uchun.',
   '1535632066927-ab7c9ab60908', 279000, NULL, 9, FALSE),
  ('taqinchoqlar', 'zumrad-kulonli-marjon', 'Zumrad kulonli marjon',
   'Ingichka zanjirdagi yashil toshli kulon. Har kuni taqish uchun.',
   '1599643478518-a784e5dc4c8f', 239000, NULL, 10, FALSE),
  ('taqinchoqlar', 'kumush-uzuk', 'Kumush uzuk "Malika"',
   'Markazida yirik toshli, 925 probali kumush uzuk.',
   '1605100804763-247f67b3557e', 349000, 399000, 7, TRUE),
  ('taqinchoqlar', 'atirgul-bilaguzuk', 'Atirgul tilla rang bilaguzuk',
   'To''qima naqshli, atirgul-tilla rangli nafis bilaguzuk.',
   '1611591437281-460bfbe1220a', 299000, NULL, 8, FALSE),
  ('taqinchoqlar', 'tilla-rang-uzuklar', 'Tilla rang uzuklar to''plami',
   'Turli shakldagi 3 ta uzukdan iborat to''plam. Bir-biri bilan uyg''un taqiladi.',
   '1617038260897-41a1f14a8ca0', 199000, NULL, 14, FALSE),
  ('taqinchoqlar', 'gul-shaklli-uzuk', 'Gul shaklli uzuk',
   'Rang-barang toshlardan gul shaklida yasalgan bayramona uzuk.',
   '1602751584552-8ba73aad10e1', 259000, NULL, 5, FALSE)
) AS v(category_slug, slug, name, description, photo, price, old_price, stock, is_featured)
JOIN categories c ON c.slug = v.category_slug
ON CONFLICT (slug) DO NOTHING;
