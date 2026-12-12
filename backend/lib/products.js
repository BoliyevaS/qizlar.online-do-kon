'use strict';

// Mahsulotlar uchun umumiy SQL bo'laklari va javob formati
// (ochiq katalog va admin panel ikkalasi ham shu yerdan foydalanadi).

const PRODUCT_COLUMNS = `
  p.id, p.slug, p.name, p.description, p.image_url, p.price, p.old_price, p.stock,
  p.is_active, p.is_featured, p.created_at, p.updated_at,
  c.id AS category_id, c.slug AS category_slug, c.name AS category_name`;

const PRODUCT_FROM = 'products p JOIN categories c ON c.id = p.category_id';

function toProduct(row) {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    description: row.description,
    image_url: row.image_url,
    price: row.price,
    old_price: row.old_price,
    stock: row.stock,
    is_active: row.is_active,
    is_featured: row.is_featured,
    category: { id: row.category_id, slug: row.category_slug, name: row.category_name },
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

// Qidiruvda apostrof farqini e'tiborsiz qoldiramiz: "koylak" ham "Ko'ylak"ni topadi.
const APOSTROPHES = "'ʻʼ‘’`";
function searchPattern(q) {
  const cleaned = q
    .split('')
    .filter((ch) => !APOSTROPHES.includes(ch))
    .join('')
    .replace(/[\\%_]/g, (m) => '\\' + m); // LIKE maxsus belgilarini ekranlash
  return `%${cleaned}%`;
}

// Qidiruv shartini WHERE ro'yxatiga qo'shadi (parametrlar bilan, SQL injectionsiz).
function addSearch(where, params, q) {
  params.push(searchPattern(q), APOSTROPHES);
  const pat = params.length - 1;
  const apos = params.length;
  where.push(`translate(p.name || ' ' || p.description, $${apos}, '') ILIKE $${pat}`);
}

module.exports = { PRODUCT_COLUMNS, PRODUCT_FROM, toProduct, addSearch };
