// Buyurtma muvaffaqiyatli qabul qilingani haqida sahifa: /success?id=123

import { api } from '../api.js';
import { renderLayout, escapeHtml, formatPrice, formatDate, statusPill, stateHtml, icons } from '../ui.js';

renderLayout('cart');

const root = document.getElementById('success-root');
const id = new URLSearchParams(location.search).get('id');

async function load() {
  if (!id || !/^\d+$/.test(id)) {
    root.innerHTML = stateHtml({
      title: 'Buyurtma raqami topilmadi',
      action: '<a class="btn btn-primary" href="/">Bosh sahifaga</a>',
    });
    return;
  }

  root.innerHTML = `<div class="success-card"><div class="skeleton sk-line w70"></div></div>`;
  try {
    const { order } = await api.order(id);
    root.innerHTML = `
      <div class="success-card">
        <div class="success-icon">${icons.check}</div>
        <h1>Rahmat! Buyurtmangiz qabul qilindi</h1>
        <p>Buyurtma raqamingiz:</p>
        <div class="order-number">№ ${escapeHtml(order.id)}</div>
        <p>Holati: ${statusPill(order.status)} · ${escapeHtml(formatDate(order.created_at))}</p>
        <div class="order-lines">
          ${order.items
            .map(
              (i) => `<div><span>${escapeHtml(i.product_name)} × ${i.quantity}</span><strong>${formatPrice(i.unit_price * i.quantity)}</strong></div>`
            )
            .join('')}
          <div><strong>Jami</strong><strong>${formatPrice(order.total)}</strong></div>
        </div>
        <p class="hint">Operatorimiz tez orada siz bilan bog'lanadi. Buyurtma raqamini saqlab qo'ying.</p>
        <div class="hero-actions">
          <a class="btn btn-primary" href="/catalog">Xaridni davom ettirish</a>
          <a class="btn btn-outline" href="/">Bosh sahifa</a>
        </div>
      </div>`;
  } catch (err) {
    root.innerHTML = stateHtml({
      icon: err.status === 404 ? '🔍' : '😔',
      title: err.status === 404 ? 'Buyurtma topilmadi' : "Ma'lumotni yuklab bo'lmadi",
      text: err.status === 404 ? '' : err.message,
      action: '<a class="btn btn-primary" href="/">Bosh sahifaga</a>',
    });
  }
}

load();
