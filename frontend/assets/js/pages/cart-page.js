// Savatcha sahifasi. Mahsulotlar localStorage da; ochilganda narx va qoldiq
// serverdan qayta olinadi (narx o'zgargan yoki mahsulot tugagan bo'lsa ko'rsatiladi).

import { api } from '../api.js';
import { cart, MAX_QTY } from '../cart.js';
import { renderLayout, escapeHtml, safeImg, formatPrice, stateHtml, toast, icons } from '../ui.js';

renderLayout('cart');

const root = document.getElementById('cart-root');

function problemOf(item) {
  if (item.unavailable) return 'Bu mahsulot endi sotuvda yo\'q — savatchadan olib tashlang';
  if (item.stock <= 0) return 'Omborda qolmagan — savatchadan olib tashlang';
  if (item.qty > item.stock) return `Omborda faqat ${item.stock} dona qolgan — miqdorni kamaytiring`;
  return '';
}

function render(items) {
  if (!items.length) {
    root.innerHTML = stateHtml({
      icon: '🛍️',
      title: "Savatchangiz bo'sh",
      text: "Katalogdan o'zingizga yoqqan mahsulotlarni tanlang.",
      action: '<a class="btn btn-primary" href="/catalog">Xaridni boshlash</a>',
    });
    return;
  }

  const hasProblems = items.some((i) => problemOf(i));
  const total = items.filter((i) => !i.unavailable).reduce((s, i) => s + i.price * i.qty, 0);
  const count = items.reduce((s, i) => s + i.qty, 0);

  root.innerHTML = `
    <div class="cart-layout">
      <div class="cart-list">
        ${items
          .map((i) => {
            const url = `/product?slug=${encodeURIComponent(i.slug)}`;
            const max = Math.max(1, Math.min(MAX_QTY, i.stock || 1));
            const problem = problemOf(i);
            return `
            <div class="cart-item" data-id="${i.id}">
              <a href="${url}"><img src="${escapeHtml(safeImg(i.image_url))}" alt="${escapeHtml(i.name)}" width="96" height="116"></a>
              <div>
                <h3><a href="${url}">${escapeHtml(i.name)}</a></h3>
                <div class="meta">${formatPrice(i.price)} × ${i.qty}</div>
                ${problem ? `<div class="warn">${escapeHtml(problem)}</div>` : ''}
              </div>
              <div class="right">
                <span class="line-total">${formatPrice(i.price * i.qty)}</span>
                <div class="qty qty-sm" role="group" aria-label="Miqdor">
                  <button type="button" data-act="dec" aria-label="Kamaytirish" ${i.qty <= 1 || i.unavailable ? 'disabled' : ''}>−</button>
                  <input type="number" value="${i.qty}" min="1" max="${max}" data-act="set" aria-label="Miqdor" ${i.unavailable ? 'disabled' : ''}>
                  <button type="button" data-act="inc" aria-label="Oshirish" ${i.qty >= max || i.unavailable ? 'disabled' : ''}>+</button>
                </div>
                <button class="btn btn-ghost btn-sm" type="button" data-act="remove">${icons.trash} O'chirish</button>
              </div>
            </div>`;
          })
          .join('')}
      </div>
      <aside class="summary">
        <h3>Buyurtma xulosasi</h3>
        <div class="summary-row"><span>Mahsulotlar (${count} dona)</span><span>${formatPrice(total)}</span></div>
        <div class="summary-row"><span>Yetkazib berish</span><span>${total >= 500000 ? 'Bepul' : 'Kelishiladi'}</span></div>
        <div class="summary-row total"><span>Jami</span><span>${formatPrice(total)}</span></div>
        <a class="btn btn-primary btn-block" href="/checkout" id="to-checkout" ${hasProblems ? 'aria-disabled="true"' : ''}>Rasmiylashtirish</a>
        ${hasProblems ? '<p class="hint">Avval savatchadagi muammolarni tuzating.</p>' : ''}
        <a class="btn btn-ghost btn-block" href="/catalog">← Xaridni davom ettirish</a>
      </aside>
    </div>`;
}

root.addEventListener('click', (e) => {
  const checkout = e.target.closest('#to-checkout');
  if (checkout && checkout.getAttribute('aria-disabled') === 'true') {
    e.preventDefault();
    toast('Savatchadagi muammolarni tuzating', 'error');
    return;
  }
  const btn = e.target.closest('[data-act]');
  const row = e.target.closest('.cart-item');
  if (!btn || !row || btn.tagName === 'INPUT') return;
  const id = Number(row.dataset.id);
  const item = cart.items().find((i) => i.id === id);
  if (!item) return;

  if (btn.dataset.act === 'inc') cart.setQty(id, item.qty + 1);
  if (btn.dataset.act === 'dec') cart.setQty(id, item.qty - 1);
  if (btn.dataset.act === 'remove') {
    row.classList.add('removing');
    setTimeout(() => {
      cart.remove(id);
      render(cart.items());
      toast(`"${item.name}" savatchadan olib tashlandi`);
    }, 250);
    return;
  }
  render(cart.items());
});

root.addEventListener('change', (e) => {
  const input = e.target.closest('input[data-act="set"]');
  if (!input) return;
  const id = Number(input.closest('.cart-item').dataset.id);
  cart.setQty(id, Number(input.value));
  render(cart.items());
});

// Boshqa tabda o'zgarsa
window.addEventListener('storage', () => render(cart.items()));

async function init() {
  const items = cart.items();
  render(items);
  if (!items.length) return;
  try {
    const { items: fresh } = await api.products({ ids: items.map((i) => i.id).join(','), limit: 50 });
    const before = new Map(items.map((i) => [i.id, i.price]));
    const updated = cart.refresh(fresh);
    if (updated.some((i) => !i.unavailable && before.get(i.id) !== i.price)) {
      toast("Ba'zi mahsulotlar narxi yangilandi", 'info');
    }
    render(updated);
  } catch {
    toast("Narxlarni serverdan yangilab bo'lmadi", 'error');
  }
}

init();
