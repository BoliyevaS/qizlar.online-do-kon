// Admin panel: kirish (JWT), mahsulotlar CRUD, buyurtmalar va ularning holati.
// Token sessionStorage da saqlanadi — brauzer yopilganda o'chadi.

import { request, api } from '../api.js';
import {
  demoBannerHtml,
  escapeHtml,
  safeImg,
  formatPrice,
  formatDate,
  statusPill,
  ORDER_STATUS,
  toast,
  setButtonLoading,
} from '../ui.js';

const TOKEN_KEY = 'qizlar_admin_token';
const $ = (id) => document.getElementById(id);

document.getElementById('demo-banner').outerHTML = demoBannerHtml();

const state = {
  token: sessionStorage.getItem(TOKEN_KEY),
  categories: [],
  products: { page: 1, search: '', items: [] },
  orders: { page: 1, status: 'all', items: [] },
};

// --- Token bilan so'rov; 401 bo'lsa — chiqib ketamiz ---
async function adminRequest(method, path, opts = {}) {
  try {
    return await request(method, '/admin' + path, { ...opts, token: state.token });
  } catch (err) {
    if (err.status === 401) {
      logout(false);
      toast(err.message || 'Sessiya tugadi, qaytadan kiring', 'error');
    }
    throw err;
  }
}

// =====================================================================
// Kirish / chiqish
// =====================================================================
function showLogin() {
  $('app-view').hidden = true;
  $('login-view').hidden = false;
  $('login-email').focus();
}

async function showApp(email) {
  $('login-view').hidden = true;
  $('app-view').hidden = false;
  $('admin-email').textContent = email || '';
  try {
    state.categories = (await api.categories()).items;
  } catch {
    state.categories = [];
  }
  loadStats();
  loadProducts();
}

function logout(showToast = true) {
  state.token = null;
  sessionStorage.removeItem(TOKEN_KEY);
  showLogin();
  if (showToast) toast('Tizimdan chiqdingiz');
}

$('login-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const email = $('login-email').value.trim();
  const password = $('login-password').value;
  const errorEl = $('login-error');
  errorEl.textContent = '';
  if (!email || !password) {
    errorEl.textContent = 'Email va parolni kiriting';
    return;
  }
  const btn = $('login-btn');
  setButtonLoading(btn, true, 'Tekshirilmoqda...');
  try {
    const { token, user } = await request('POST', '/auth/login', { body: { email, password } });
    state.token = token;
    sessionStorage.setItem(TOKEN_KEY, token);
    $('login-password').value = '';
    showApp(user.email);
    toast('Xush kelibsiz!', 'success');
  } catch (err) {
    errorEl.textContent = err.message;
  } finally {
    setButtonLoading(btn, false);
  }
});

$('logout-btn').addEventListener('click', () => logout(true));

// =====================================================================
// Statistika
// =====================================================================
async function loadStats() {
  try {
    const s = await adminRequest('GET', '/stats');
    $('stats').innerHTML = `
      <div class="stat"><span>Mahsulotlar</span><strong>${s.products}</strong></div>
      <div class="stat"><span>Tugagan</span><strong>${s.out_of_stock}</strong></div>
      <div class="stat"><span>Buyurtmalar</span><strong>${s.orders}</strong></div>
      <div class="stat"><span>Savdo hajmi</span><strong>${formatPrice(s.revenue)}</strong></div>`;
    const badge = $('new-orders-badge');
    badge.hidden = !s.new_orders;
    badge.textContent = String(s.new_orders);
  } catch {
    /* statistika ixtiyoriy */
  }
}

// =====================================================================
// Tablar
// =====================================================================
document.querySelectorAll('.tab').forEach((tab) =>
  tab.addEventListener('click', () => {
    document.querySelectorAll('.tab').forEach((t) => {
      t.classList.toggle('active', t === tab);
      t.setAttribute('aria-selected', String(t === tab));
    });
    const name = tab.dataset.tab;
    $('tab-products').hidden = name !== 'products';
    $('tab-orders').hidden = name !== 'orders';
    if (name === 'orders') loadOrders();
    else loadProducts();
  })
);

function paginationHtml(page, pages) {
  if (pages <= 1) return '';
  let html = `<button type="button" data-page="${page - 1}" ${page === 1 ? 'disabled' : ''} aria-label="Oldingi">‹</button>`;
  for (let n = 1; n <= pages; n++) {
    if (pages > 7 && Math.abs(n - page) > 1 && n !== 1 && n !== pages) {
      if (!html.endsWith('<span class="dots">…</span>')) html += '<span class="dots">…</span>';
      continue;
    }
    html += `<button type="button" data-page="${n}" class="${n === page ? 'active' : ''}">${n}</button>`;
  }
  html += `<button type="button" data-page="${page + 1}" ${page === pages ? 'disabled' : ''} aria-label="Keyingi">›</button>`;
  return html;
}

function skeletonRows(cols, n = 5) {
  return Array.from(
    { length: n },
    () => `<tr class="sk-row">${Array.from({ length: cols }, () => '<td><div class="skeleton sk-line"></div></td>').join('')}</tr>`
  ).join('');
}

// =====================================================================
// Mahsulotlar
// =====================================================================
async function loadProducts() {
  const body = $('products-body');
  body.innerHTML = skeletonRows(6);
  try {
    const data = await adminRequest('GET', '/products', {
      params: { page: state.products.page, search: state.products.search, limit: 15 },
    });
    state.products.items = data.items;
    if (!data.items.length) {
      body.innerHTML = `<tr><td colspan="6" class="empty">Mahsulot topilmadi</td></tr>`;
    } else {
      body.innerHTML = data.items
        .map(
          (p) => `
        <tr data-id="${p.id}">
          <td>
            <div class="prod-cell">
              <img src="${escapeHtml(safeImg(p.image_url))}" alt="" width="46" height="56" loading="lazy">
              <div><strong>${escapeHtml(p.name)}</strong><span class="muted">${escapeHtml(p.slug)}</span></div>
            </div>
          </td>
          <td>${escapeHtml(p.category.name)}</td>
          <td>${formatPrice(p.price)}${p.old_price ? `<div class="muted"><s>${formatPrice(p.old_price)}</s></div>` : ''}</td>
          <td class="${p.stock === 0 ? 'stock-zero' : ''}">${p.stock}</td>
          <td>
            <span class="pill ${p.is_active ? 'pill-on' : 'pill-off'}">${p.is_active ? 'Sotuvda' : 'Yashirin'}</span>
            ${p.is_featured ? '<span class="pill pill-star">★</span>' : ''}
          </td>
          <td><div class="actions">
            <button class="btn btn-outline btn-sm" type="button" data-edit="${p.id}">Tahrirlash</button>
            <button class="btn btn-ghost btn-sm" type="button" data-delete="${p.id}">O'chirish</button>
          </div></td>
        </tr>`
        )
        .join('');
    }
    $('products-pagination').innerHTML = paginationHtml(data.page, data.pages);
  } catch (err) {
    if (err.status !== 401) {
      body.innerHTML = `<tr><td colspan="6" class="empty">${escapeHtml(err.message)}</td></tr>`;
    }
  }
}

let searchTimer;
$('product-search').addEventListener('input', () => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => {
    state.products.search = $('product-search').value.trim();
    state.products.page = 1;
    loadProducts();
  }, 300);
});
$('product-search-form').addEventListener('submit', (e) => e.preventDefault());

$('products-pagination').addEventListener('click', (e) => {
  const b = e.target.closest('[data-page]');
  if (!b || b.disabled) return;
  state.products.page = Number(b.dataset.page);
  loadProducts();
});

$('products-body').addEventListener('click', async (e) => {
  const edit = e.target.closest('[data-edit]');
  const del = e.target.closest('[data-delete]');
  if (edit) {
    const p = state.products.items.find((x) => x.id === Number(edit.dataset.edit));
    if (p) openProductForm(p);
  }
  if (del) {
    const p = state.products.items.find((x) => x.id === Number(del.dataset.delete));
    if (!p) return;
    const ok = await confirmDialog(
      `"${p.name}" o'chirilsinmi? Eski buyurtmalarda u nomi va narxi bilan saqlanib qoladi. Vaqtincha yashirish uchun "Sotuvda" belgisini olib tashlash kifoya.`
    );
    if (!ok) return;
    try {
      await adminRequest('DELETE', `/products/${p.id}`);
      toast("Mahsulot o'chirildi", 'success');
      loadProducts();
      loadStats();
    } catch (err) {
      if (err.status !== 401) toast(err.message, 'error');
    }
  }
});

// --- Mahsulot formasi ---
const dialog = $('product-dialog');
const form = $('product-form');
let editingId = null;

function setFieldError(name, msg) {
  const field = form.querySelector(`[data-field="${name}"]`);
  if (!field) return;
  field.classList.toggle('invalid', Boolean(msg));
  const el = field.querySelector('.error-text');
  if (el) el.textContent = msg || '';
}

function updatePreview() {
  const url = $('pf-image').value.trim();
  const img = $('pf-preview');
  if (/^https?:\/\//i.test(url)) {
    img.src = url;
    img.hidden = false;
  } else {
    img.hidden = true;
    img.removeAttribute('src');
  }
}
$('pf-image').addEventListener('input', updatePreview);

function openProductForm(p = null) {
  editingId = p ? p.id : null;
  form.reset();
  form.querySelectorAll('[data-field]').forEach((f) => setFieldError(f.dataset.field, ''));
  $('product-dialog-title').textContent = p ? 'Mahsulotni tahrirlash' : 'Yangi mahsulot';
  $('pf-category').innerHTML =
    '<option value="">— tanlang —</option>' +
    state.categories.map((c) => `<option value="${c.id}">${escapeHtml(c.name)}</option>`).join('');

  if (p) {
    $('pf-name').value = p.name;
    $('pf-slug').value = p.slug;
    $('pf-category').value = String(p.category.id);
    $('pf-price').value = p.price;
    $('pf-old-price').value = p.old_price ?? '';
    $('pf-stock').value = p.stock;
    $('pf-image').value = p.image_url || '';
    $('pf-description').value = p.description || '';
    $('pf-active').checked = p.is_active;
    $('pf-featured').checked = p.is_featured;
  } else {
    $('pf-active').checked = true;
    $('pf-stock').value = 1;
  }
  updatePreview();
  dialog.showModal();
  $('pf-name').focus();
}

$('new-product-btn').addEventListener('click', () => openProductForm());

function numOrNull(v) {
  const s = String(v).trim();
  return s === '' ? null : Number(s);
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  form.querySelectorAll('[data-field]').forEach((f) => setFieldError(f.dataset.field, ''));
  const payload = {
    name: $('pf-name').value.trim(),
    slug: $('pf-slug').value.trim() || null,
    category_id: numOrNull($('pf-category').value),
    price: numOrNull($('pf-price').value),
    old_price: numOrNull($('pf-old-price').value),
    stock: numOrNull($('pf-stock').value),
    image_url: $('pf-image').value.trim() || null,
    description: $('pf-description').value.trim(),
    is_active: $('pf-active').checked,
    is_featured: $('pf-featured').checked,
  };

  // Brauzerdagi tezkor tekshiruv (asosiy tekshiruv serverda)
  const errors = {};
  if (payload.name.length < 2) errors.name = 'Nomini kiriting';
  if (!payload.category_id) errors.category_id = 'Kategoriyani tanlang';
  if (payload.price === null || !Number.isInteger(payload.price) || payload.price < 0) errors.price = 'Narx musbat butun son';
  if (payload.stock === null || !Number.isInteger(payload.stock) || payload.stock < 0) errors.stock = 'Qoldiq musbat butun son';
  if (payload.old_price !== null && payload.price !== null && payload.old_price <= payload.price) {
    errors.old_price = 'Eski narx joriy narxdan katta bo\'lishi kerak';
  }
  if (Object.keys(errors).length) {
    Object.entries(errors).forEach(([k, v]) => setFieldError(k, v));
    return;
  }

  const btn = $('product-save');
  setButtonLoading(btn, true, 'Saqlanmoqda...');
  try {
    if (editingId) {
      await adminRequest('PUT', `/products/${editingId}`, { body: payload });
      toast('Mahsulot yangilandi', 'success');
    } else {
      await adminRequest('POST', '/products', { body: payload });
      toast("Yangi mahsulot qo'shildi", 'success');
    }
    dialog.close();
    loadProducts();
    loadStats();
  } catch (err) {
    if (err.details) Object.entries(err.details).forEach(([k, v]) => setFieldError(k, v));
    if (err.status !== 401) toast(err.message, 'error');
  } finally {
    setButtonLoading(btn, false);
  }
});

// =====================================================================
// Buyurtmalar
// =====================================================================
function statusSelectHtml(order) {
  if (order.status === 'cancelled') return statusPill('cancelled');
  return `<select class="select status-select" data-status-for="${order.id}" aria-label="Buyurtma №${order.id} holati">
    ${Object.entries(ORDER_STATUS)
      .map(([v, label]) => `<option value="${v}" ${v === order.status ? 'selected' : ''}>${label}</option>`)
      .join('')}
  </select>`;
}

async function loadOrders() {
  const body = $('orders-body');
  body.innerHTML = skeletonRows(8);
  try {
    const data = await adminRequest('GET', '/orders', {
      params: { page: state.orders.page, status: state.orders.status, limit: 15 },
    });
    state.orders.items = data.items;
    body.innerHTML = data.items.length
      ? data.items
          .map(
            (o) => `
        <tr data-id="${o.id}">
          <td><strong>${o.id}</strong></td>
          <td class="muted">${escapeHtml(formatDate(o.created_at))}</td>
          <td>${escapeHtml(o.customer_name)}</td>
          <td>${escapeHtml(o.phone)}</td>
          <td>${o.items_count}</td>
          <td><strong>${formatPrice(o.total)}</strong></td>
          <td>${statusSelectHtml(o)}</td>
          <td class="right"><button class="btn btn-ghost btn-sm" type="button" data-view="${o.id}">Batafsil</button></td>
        </tr>`
          )
          .join('')
      : `<tr><td colspan="8" class="empty">Buyurtmalar yo'q</td></tr>`;
    $('orders-pagination').innerHTML = paginationHtml(data.page, data.pages);
  } catch (err) {
    if (err.status !== 401) body.innerHTML = `<tr><td colspan="8" class="empty">${escapeHtml(err.message)}</td></tr>`;
  }
}

$('order-status-filter').addEventListener('change', (e) => {
  state.orders.status = e.target.value;
  state.orders.page = 1;
  loadOrders();
});
$('orders-refresh').addEventListener('click', () => {
  loadOrders();
  loadStats();
});
$('orders-pagination').addEventListener('click', (e) => {
  const b = e.target.closest('[data-page]');
  if (!b || b.disabled) return;
  state.orders.page = Number(b.dataset.page);
  loadOrders();
});

async function changeStatus(id, status, selectEl) {
  const order = state.orders.items.find((o) => o.id === id);
  const prev = order?.status;
  if (status === 'cancelled') {
    const ok = await confirmDialog(
      `№${id} buyurtma bekor qilinsinmi? Mahsulotlar omborga qaytariladi va bu amalni ortga qaytarib bo'lmaydi.`,
      'Ha, bekor qilish'
    );
    if (!ok) {
      if (selectEl) selectEl.value = prev;
      return;
    }
  }
  try {
    await adminRequest('PATCH', `/orders/${id}/status`, { body: { status } });
    toast(`№${id} holati: ${ORDER_STATUS[status]}`, 'success');
    loadOrders();
    loadStats();
  } catch (err) {
    if (selectEl) selectEl.value = prev;
    if (err.status !== 401) toast(err.message, 'error');
  }
}

$('orders-body').addEventListener('change', (e) => {
  const sel = e.target.closest('[data-status-for]');
  if (sel) changeStatus(Number(sel.dataset.statusFor), sel.value, sel);
});

$('orders-body').addEventListener('click', async (e) => {
  const btn = e.target.closest('[data-view]');
  if (!btn) return;
  const id = Number(btn.dataset.view);
  const body = $('order-dialog-body');
  $('order-dialog-title').textContent = `Buyurtma №${id}`;
  body.innerHTML = '<div class="skeleton sk-line w70"></div>';
  $('order-dialog').showModal();
  try {
    const { order: o } = await adminRequest('GET', `/orders/${id}`);
    body.innerHTML = `
      <dl class="detail-grid">
        <dt>Holat</dt><dd>${statusPill(o.status)}</dd>
        <dt>Sana</dt><dd>${escapeHtml(formatDate(o.created_at))}</dd>
        <dt>Mijoz</dt><dd>${escapeHtml(o.customer_name)}</dd>
        <dt>Telefon</dt><dd>${escapeHtml(o.phone)}</dd>
        <dt>Manzil</dt><dd>${escapeHtml(o.address)}</dd>
        <dt>Izoh</dt><dd>${o.note ? escapeHtml(o.note) : '—'}</dd>
      </dl>
      <div class="table-wrap">
        <table class="table">
          <thead><tr><th>Mahsulot</th><th>Narx</th><th>Soni</th><th class="right">Jami</th></tr></thead>
          <tbody>
            ${o.items
              .map(
                (i) => `<tr>
                  <td>${i.product_slug ? `<a href="/product?slug=${encodeURIComponent(i.product_slug)}" target="_blank" rel="noopener">${escapeHtml(i.product_name)}</a>` : escapeHtml(i.product_name)}</td>
                  <td>${formatPrice(i.unit_price)}</td><td>${i.quantity}</td>
                  <td class="right">${formatPrice(i.unit_price * i.quantity)}</td></tr>`
              )
              .join('')}
            <tr><td colspan="3"><strong>Jami</strong></td><td class="right"><strong>${formatPrice(o.total)}</strong></td></tr>
          </tbody>
        </table>
      </div>
      <br>`;
  } catch (err) {
    body.innerHTML = `<p class="form-error">${escapeHtml(err.message)}</p>`;
  }
});

// =====================================================================
// Dialoglar
// =====================================================================
document.querySelectorAll('dialog').forEach((d) => {
  d.addEventListener('click', (e) => {
    if (e.target.closest('[data-close]') || e.target === d) d.close();
  });
});

function confirmDialog(text, yesLabel = "Ha, o'chirish") {
  const d = $('confirm-dialog');
  $('confirm-text').textContent = text;
  $('confirm-yes').textContent = yesLabel;
  d.showModal();
  return new Promise((resolve) => {
    const onClick = (e) => {
      const b = e.target.closest('[data-answer]');
      if (!b && e.target !== d) return;
      cleanup();
      resolve(b?.dataset.answer === 'yes');
    };
    const onCancel = () => {
      cleanup();
      resolve(false);
    };
    function cleanup() {
      d.removeEventListener('click', onClick);
      d.removeEventListener('cancel', onCancel);
      d.close();
    }
    d.addEventListener('click', onClick);
    d.addEventListener('cancel', onCancel);
  });
}

// =====================================================================
// Boshlash: token bo'lsa — tekshiramiz
// =====================================================================
(async () => {
  if (!state.token) return showLogin();
  try {
    const { user } = await request('GET', '/auth/me', { token: state.token });
    showApp(user.email);
  } catch {
    sessionStorage.removeItem(TOKEN_KEY);
    state.token = null;
    showLogin();
  }
})();
