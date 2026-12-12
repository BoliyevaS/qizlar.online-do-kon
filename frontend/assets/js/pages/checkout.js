// Buyurtmani rasmiylashtirish: forma tekshiruvi -> POST /api/orders -> muvaffaqiyat sahifasi.

import { api } from '../api.js';
import { cart } from '../cart.js';
import {
  renderLayout,
  escapeHtml,
  safeImg,
  formatPrice,
  stateHtml,
  toast,
  setButtonLoading,
  normalizePhone,
  PHONE_RE,
} from '../ui.js';

renderLayout('cart');

const root = document.getElementById('checkout-root');
const form = document.getElementById('checkout-form');
const summary = document.getElementById('summary');
const submitBtn = document.getElementById('submit-order');

function renderSummary() {
  const items = cart.items();
  if (!items.length) {
    root.innerHTML = stateHtml({
      icon: '🛍️',
      title: "Savatchangiz bo'sh",
      text: "Buyurtma berish uchun avval mahsulot tanlang.",
      action: '<a class="btn btn-primary" href="/catalog">Katalogga o\'tish</a>',
    });
    return false;
  }
  const total = items.reduce((s, i) => s + i.price * i.qty, 0);
  summary.innerHTML = `
    <h3>Sizning buyurtmangiz</h3>
    <div class="summary-items">
      ${items
        .map(
          (i) => `
        <div class="summary-item">
          <img src="${escapeHtml(safeImg(i.image_url))}" alt="" width="52" height="62">
          <div>${escapeHtml(i.name)}<div class="qty-tag">${i.qty} × ${formatPrice(i.price)}</div></div>
          <strong>${formatPrice(i.price * i.qty)}</strong>
        </div>`
        )
        .join('')}
    </div>
    <div class="summary-row total"><span>Jami</span><span>${formatPrice(total)}</span></div>
    <p class="hint">Yakuniy summa server tomonidan joriy narxlar bo'yicha hisoblanadi.</p>
    <a class="btn btn-ghost btn-block" href="/cart">← Savatchaga qaytish</a>`;
  return true;
}

// --- Forma tekshiruvi ---
function setError(name, message) {
  const field = form.querySelector(`[data-field="${name}"]`);
  if (!field) return;
  field.classList.toggle('invalid', Boolean(message));
  field.querySelector('.error-text').textContent = message || '';
}

function validate(data) {
  const errors = {};
  if (data.customer_name.length < 2) errors.customer_name = 'Ismingizni kiriting (kamida 2 harf)';
  if (!PHONE_RE.test(data.phone)) errors.phone = "Telefon raqami +998 XX XXX XX XX formatida bo'lishi kerak";
  if (data.address.length < 5) errors.address = "Manzilni to'liqroq kiriting";
  if (data.note.length > 500) errors.note = 'Izoh 500 belgidan oshmasin';
  return errors;
}

// Telefon maydonini yozish paytida chiroyli formatlash: +998 90 123 45 67
const phoneInput = document.getElementById('phone');
phoneInput.addEventListener('focus', () => {
  if (!phoneInput.value) phoneInput.value = '+998 ';
});
phoneInput.addEventListener('input', () => {
  let digits = phoneInput.value.replace(/\D/g, '');
  if ('998'.startsWith(digits)) digits = '998';
  else if (!digits.startsWith('998')) digits = '998' + digits;
  digits = digits.slice(0, 12);
  const rest = digits.slice(3);
  const parts = [rest.slice(0, 2), rest.slice(2, 5), rest.slice(5, 7), rest.slice(7, 9)].filter(Boolean);
  phoneInput.value = '+998' + (parts.length ? ' ' + parts.join(' ') : ' ');
});

form.addEventListener('input', (e) => {
  const field = e.target.closest('.field');
  if (field?.classList.contains('invalid')) setError(field.dataset.field, '');
});

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const fd = new FormData(form);
  const data = {
    customer_name: String(fd.get('customer_name') || '').trim(),
    phone: normalizePhone(fd.get('phone')),
    address: String(fd.get('address') || '').trim(),
    note: String(fd.get('note') || '').trim(),
  };

  ['customer_name', 'phone', 'address', 'note'].forEach((n) => setError(n, ''));
  const errors = validate(data);
  if (Object.keys(errors).length) {
    Object.entries(errors).forEach(([k, v]) => setError(k, v));
    form.querySelector('.field.invalid .input, .field.invalid .textarea')?.focus();
    toast("Formadagi xatolarni tuzating", 'error');
    return;
  }

  const items = cart.items().map((i) => ({ product_id: i.id, quantity: i.qty }));
  if (!items.length) {
    renderSummary();
    return;
  }

  setButtonLoading(submitBtn, true, 'Yuborilmoqda...');
  try {
    const { order } = await api.createOrder({ ...data, note: data.note || undefined, items });
    cart.clear();
    location.href = `/success?id=${encodeURIComponent(order.id)}`;
  } catch (err) {
    setButtonLoading(submitBtn, false);
    if (err.status === 400 && err.details) {
      Object.entries(err.details).forEach(([k, v]) => setError(k, v));
      toast(err.message, 'error');
    } else if (err.status === 409) {
      // Qoldiq yetmadi yoki mahsulot sotuvdan olingan
      toast(err.message, 'error', 6000);
      try {
        const { items: fresh } = await api.products({ ids: cart.items().map((i) => i.id).join(','), limit: 50 });
        cart.refresh(fresh);
      } catch {
        /* ignore */
      }
      summary.insertAdjacentHTML(
        'afterbegin',
        '<div class="notice">Ba\'zi mahsulotlar omborda yetarli emas. <a href="/cart">Savatchani tekshiring →</a></div>'
      );
    } else {
      toast(err.message, 'error', 5000);
    }
  }
});

renderSummary();
