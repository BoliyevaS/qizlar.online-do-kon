// Savatcha — brauzerning localStorage xotirasida saqlanadi.
// Narx bu yerda faqat ko'rsatish uchun; buyurtma summasini server bazadagi narx bo'yicha hisoblaydi.

const KEY = 'qizlar_cart_v1';
export const MAX_QTY = 99;

function read() {
  try {
    const data = JSON.parse(localStorage.getItem(KEY) || '[]');
    return Array.isArray(data) ? data.filter((i) => Number.isInteger(i?.id) && i.qty > 0) : [];
  } catch {
    return [];
  }
}

function write(items) {
  try {
    localStorage.setItem(KEY, JSON.stringify(items));
  } catch {
    /* xotira to'la yoki yopiq — e'tiborsiz qoldiramiz */
  }
  window.dispatchEvent(new CustomEvent('cart:change', { detail: { count: count(items) } }));
}

function count(items = read()) {
  return items.reduce((sum, i) => sum + i.qty, 0);
}

function clampQty(qty, stock) {
  const max = Math.min(MAX_QTY, Number.isInteger(stock) ? stock : MAX_QTY);
  return Math.max(1, Math.min(max, Math.floor(qty) || 1));
}

export const cart = {
  items: read,
  count: () => count(),
  total: () => read().reduce((sum, i) => sum + i.price * i.qty, 0),

  // Qo'shilgan miqdorni qaytaradi (qoldiqdan oshmaydi)
  add(product, qty = 1) {
    const items = read();
    const existing = items.find((i) => i.id === product.id);
    const before = existing ? existing.qty : 0;
    const nextQty = clampQty(before + qty, product.stock);
    const snapshot = {
      id: product.id,
      slug: product.slug,
      name: product.name,
      price: product.price,
      image_url: product.image_url,
      stock: product.stock,
      qty: nextQty,
    };
    if (existing) Object.assign(existing, snapshot);
    else items.push(snapshot);
    write(items);
    return nextQty - before;
  },

  setQty(id, qty) {
    const items = read();
    const item = items.find((i) => i.id === id);
    if (!item) return;
    item.qty = clampQty(qty, item.stock);
    write(items);
  },

  remove(id) {
    write(read().filter((i) => i.id !== id));
  },

  // Serverdan kelgan yangi narx/qoldiq bilan yangilash
  refresh(products) {
    const byId = new Map(products.map((p) => [p.id, p]));
    const items = read().map((i) => {
      const p = byId.get(i.id);
      if (!p) return { ...i, unavailable: true };
      return {
        ...i,
        slug: p.slug,
        name: p.name,
        price: p.price,
        image_url: p.image_url,
        stock: p.stock,
        unavailable: false,
      };
    });
    write(items);
    return items;
  },

  clear() {
    write([]);
  },
};
