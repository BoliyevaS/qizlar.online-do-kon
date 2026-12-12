// Mahsulot sahifasi: /product?slug=...

import { api } from '../api.js';
import { cart, MAX_QTY } from '../cart.js';
import {
  renderLayout,
  escapeHtml,
  safeImg,
  formatPrice,
  discountPercent,
  productCardHtml,
  stateHtml,
  errorStateHtml,
  bindAddToCart,
  staggerCards,
  toast,
} from '../ui.js';

renderLayout('catalog');

const root = document.getElementById('product-root');
const crumbs = document.getElementById('breadcrumbs');
const relatedSection = document.getElementById('related-section');
const relatedEl = document.getElementById('related');
let related = [];

const slug = new URLSearchParams(location.search).get('slug');

function stockHtml(stock) {
  if (stock <= 0) return '<div class="stock-line stock-out">Omborda qolmagan</div>';
  if (stock <= 5) return `<div class="stock-line stock-low">Oz qoldi — atigi ${stock} dona</div>`;
  return '<div class="stock-line stock-ok">Omborda mavjud</div>';
}

function render(p) {
  document.title = `${p.name} — Qizlar Online Do'kon`;
  crumbs.innerHTML = `<a href="/">Bosh sahifa</a> / <a href="/catalog">Katalog</a> /
    <a href="/catalog?category=${encodeURIComponent(p.category.slug)}">${escapeHtml(p.category.name)}</a>`;

  const discount = discountPercent(p);
  const out = p.stock <= 0;
  const maxQty = Math.min(p.stock, MAX_QTY);

  root.innerHTML = `
    <div class="product-layout">
      <div class="product-gallery">
        <img src="${escapeHtml(safeImg(p.image_url))}" alt="${escapeHtml(p.name)}" width="600" height="750">
      </div>
      <div class="product-info">
        <a class="cat-chip" href="/catalog?category=${encodeURIComponent(p.category.slug)}">${escapeHtml(p.category.name)}</a>
        <h1>${escapeHtml(p.name)}</h1>
        <div class="price-row">
          <span class="price">${formatPrice(p.price)}</span>
          ${p.old_price ? `<span class="price-old">${formatPrice(p.old_price)}</span>` : ''}
          ${discount ? `<span class="save-chip">−${discount}% tejaysiz</span>` : ''}
        </div>
        <p class="product-desc">${escapeHtml(p.description)}</p>
        ${stockHtml(p.stock)}
        <div class="buy-row">
          <div class="qty" role="group" aria-label="Miqdor">
            <button type="button" data-qty="-1" aria-label="Kamaytirish" ${out ? 'disabled' : ''}>−</button>
            <input type="number" id="qty" value="1" min="1" max="${Math.max(1, maxQty)}" inputmode="numeric" aria-label="Miqdor" ${out ? 'disabled' : ''}>
            <button type="button" data-qty="1" aria-label="Oshirish" ${out ? 'disabled' : ''}>+</button>
          </div>
          <button class="btn btn-primary" type="button" id="add-to-cart" ${out ? 'disabled' : ''}>Savatchaga qo'shish</button>
        </div>
        <ul class="perks">
          <li>🚚 Toshkent bo'ylab 1–2 kunda yetkazib berish</li>
          <li>💳 To'lov mahsulotni qabul qilganda</li>
          <li>↺ 14 kun ichida almashtirish imkoniyati</li>
        </ul>
      </div>
    </div>`;

  const qtyInput = document.getElementById('qty');
  const clamp = () => {
    const v = Math.floor(Number(qtyInput.value)) || 1;
    qtyInput.value = String(Math.max(1, Math.min(maxQty, v)));
  };
  root.querySelectorAll('[data-qty]').forEach((b) =>
    b.addEventListener('click', () => {
      qtyInput.value = String(Number(qtyInput.value) + Number(b.dataset.qty));
      clamp();
    })
  );
  qtyInput.addEventListener('change', clamp);

  document.getElementById('add-to-cart').addEventListener('click', () => {
    clamp();
    const qty = Number(qtyInput.value);
    const added = cart.add(p, qty);
    if (added <= 0) {
      toast('Savatchada bu mahsulotdan maksimal miqdor bor', 'error');
    } else if (added < qty) {
      toast(`Omborda yetarli emas: savatchaga ${added} dona qo'shildi`, 'info');
    } else {
      toast(`"${p.name}" (${qty} dona) savatchaga qo'shildi`, 'success');
    }
  });
}

async function loadRelated(p) {
  try {
    const { items } = await api.products({ category: p.category.slug, limit: 5, sort: 'popular' });
    related = items.filter((x) => x.id !== p.id).slice(0, 4);
    if (!related.length) return;
    relatedEl.innerHTML = related.map(productCardHtml).join('');
    staggerCards(relatedEl);
    relatedSection.hidden = false;
  } catch {
    /* tavsiyalar ixtiyoriy — xato bo'lsa ko'rsatmaymiz */
  }
}

async function load() {
  if (!slug) {
    root.innerHTML = stateHtml({
      title: 'Mahsulot tanlanmagan',
      action: '<a class="btn btn-primary" href="/catalog">Katalogga o\'tish</a>',
    });
    return;
  }
  try {
    const { product } = await api.product(slug);
    render(product);
    loadRelated(product);
  } catch (err) {
    root.innerHTML =
      err.status === 404
        ? stateHtml({
            icon: '🕊️',
            title: 'Mahsulot topilmadi',
            text: "U sotuvdan olingan bo'lishi mumkin.",
            action: '<a class="btn btn-primary" href="/catalog">Katalogga qaytish</a>',
          })
        : errorStateHtml(err);
  }
}

root.addEventListener('click', (e) => e.target.closest('[data-retry]') && load());
bindAddToCart(relatedEl, () => related);
load();
