// Umumiy UI yordamchilari: sahifa sarlavhasi/footer, toast xabarlar,
// narx formati, mahsulot kartochkasi, skeleton va xato holatlari.

import { cart } from './cart.js';

export const PLACEHOLDER_IMG = '/assets/img/placeholder.svg';

// --- Xavfsizlik: API dan kelgan har qanday matn HTML ga shu orqali qo'yiladi (XSS himoyasi)
export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// Faqat http(s) rasm manzillariga ruxsat
export function safeImg(url) {
  return typeof url === 'string' && /^https?:\/\//i.test(url) ? url : PLACEHOLDER_IMG;
}

// 1250000 -> "1 250 000 so'm"
export function formatPrice(value) {
  const n = Math.round(Number(value) || 0);
  return n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + " so'm";
}

export function formatDate(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (x) => String(x).padStart(2, '0');
  return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export const ORDER_STATUS = {
  new: 'Yangi',
  confirmed: 'Tasdiqlangan',
  shipped: "Yo'lda",
  delivered: 'Yetkazildi',
  cancelled: 'Bekor qilingan',
};

export function statusPill(status) {
  return `<span class="status status-${escapeHtml(status)}">${escapeHtml(ORDER_STATUS[status] || status)}</span>`;
}

export const icons = {
  bag: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 7h12l-1 13H7L6 7Z"/><path d="M9 7V6a3 3 0 0 1 6 0v1"/></svg>',
  plus: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
  search: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
  menu: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>',
  check: '<svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12 5 5L20 7"/></svg>',
  trash: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>',
};

// ---------------------------------------------------------------------
// Demo banner, header va footer — har bir sahifaga bir xil qo'yiladi
// ---------------------------------------------------------------------
export const DEMO_TEXT = "Bu o'quv/demo loyiha — haqiqiy shaxsiy ma'lumot kiritmang.";

export function demoBannerHtml() {
  return `<div class="demo-banner" role="note"><span aria-hidden="true">ⓘ</span>${escapeHtml(DEMO_TEXT)}</div>`;
}

const NAV = [
  { href: '/', label: 'Bosh sahifa', key: 'home' },
  { href: '/catalog', label: 'Katalog', key: 'catalog' },
  { href: '/cart', label: 'Savatcha', key: 'cart' },
];

export function renderLayout(active) {
  const header = document.getElementById('app-header');
  const footer = document.getElementById('app-footer');

  if (header) {
    header.outerHTML = `
      ${demoBannerHtml()}
      <header class="site-header">
        <div class="container header-inner">
          <button class="menu-toggle" type="button" aria-label="Menyu" aria-expanded="false" aria-controls="main-nav">${icons.menu}</button>
          <a class="logo" href="/"><span class="logo-mark">Q</span><span>Qizlar<em>.</em></span></a>
          <nav class="main-nav" id="main-nav" aria-label="Asosiy menyu">
            ${NAV.map((n) => `<a href="${n.href}" class="${n.key === active ? 'active' : ''}">${n.label}</a>`).join('')}
          </nav>
          <form class="header-search" action="/catalog" role="search">
            ${icons.search}
            <label class="visually-hidden" for="header-q">Qidirish</label>
            <input id="header-q" name="search" type="search" placeholder="Mahsulot qidirish..." autocomplete="off" maxlength="100">
          </form>
          <a class="cart-link" href="/cart" aria-label="Savatcha">
            ${icons.bag}
            <span class="cart-badge" data-cart-count hidden>0</span>
          </a>
        </div>
      </header>`;

    const toggle = document.querySelector('.menu-toggle');
    const nav = document.getElementById('main-nav');
    toggle.addEventListener('click', () => {
      const open = nav.classList.toggle('open');
      toggle.setAttribute('aria-expanded', String(open));
    });

    const q = new URLSearchParams(location.search).get('search');
    if (q) document.getElementById('header-q').value = q;
  }

  if (footer) {
    const year = new Date().getFullYear();
    footer.outerHTML = `
      <footer class="site-footer">
        <div class="container">
          <div class="footer-grid">
            <div>
              <a class="logo" href="/"><span class="logo-mark">Q</span><span>Qizlar<em>.</em></span></a>
              <p>Ayollar uchun kiyim, sumka, poyabzal, kosmetika va taqinchoqlar — bir joyda.</p>
            </div>
            <div>
              <h4>Do'kon</h4>
              <ul>
                <li><a href="/catalog">Barcha mahsulotlar</a></li>
                <li><a href="/catalog?category=kiyimlar">Kiyimlar</a></li>
                <li><a href="/catalog?category=kosmetika">Kosmetika</a></li>
              </ul>
            </div>
            <div>
              <h4>Mijozlarga</h4>
              <ul>
                <li><a href="/cart">Savatcha</a></li>
                <li><a href="/catalog?sort=price_asc">Arzon narxlar</a></li>
              </ul>
            </div>
          </div>
          <div class="footer-bottom">
            <span>© ${year} Qizlar Online Do'kon — o'quv loyiha</span>
            <span>${escapeHtml(DEMO_TEXT)}</span>
          </div>
        </div>
      </footer>`;
  }

  ensureToastStack();
  updateCartBadge(false);
  window.addEventListener('cart:change', () => updateCartBadge(true));
  // Boshqa tabda savatcha o'zgarsa ham yangilanadi
  window.addEventListener('storage', () => updateCartBadge(false));
}

function updateCartBadge(animate) {
  const n = cart.count();
  document.querySelectorAll('[data-cart-count]').forEach((el) => {
    el.textContent = n > 99 ? '99+' : String(n);
    el.hidden = n === 0;
    if (animate) {
      el.classList.remove('bump');
      void el.offsetWidth; // animatsiyani qayta ishga tushirish
      el.classList.add('bump');
    }
  });
}

// ---------------------------------------------------------------------
// Toast xabarlar
// ---------------------------------------------------------------------
function ensureToastStack() {
  let stack = document.querySelector('.toast-stack');
  if (!stack) {
    stack = document.createElement('div');
    stack.className = 'toast-stack';
    stack.setAttribute('aria-live', 'polite');
    document.body.appendChild(stack);
  }
  return stack;
}

export function toast(message, type = 'info', timeout = 3200) {
  const stack = ensureToastStack();
  const el = document.createElement('div');
  el.className = `toast toast-${type}`;
  el.setAttribute('role', type === 'error' ? 'alert' : 'status');
  const icon = document.createElement('span');
  icon.className = 't-icon';
  icon.textContent = type === 'success' ? '✓' : type === 'error' ? '!' : 'i';
  const text = document.createElement('span');
  text.textContent = message;
  el.append(icon, text);
  stack.appendChild(el);
  setTimeout(() => {
    el.classList.add('hide');
    el.addEventListener('animationend', () => el.remove(), { once: true });
  }, timeout);
}

// ---------------------------------------------------------------------
// Mahsulot kartochkasi, skeleton, bo'sh/xato holat
// ---------------------------------------------------------------------
export function discountPercent(p) {
  if (!p.old_price || p.old_price <= p.price) return 0;
  return Math.round((1 - p.price / p.old_price) * 100);
}

// Kartochkalar ketma-ket paydo bo'lishi uchun (CSP inline style ga ruxsat bermaydi,
// shuning uchun kechikish JS orqali CSSOM bilan beriladi)
export function staggerCards(container) {
  container.querySelectorAll('.product-card').forEach((el, i) => {
    el.style.animationDelay = `${Math.min(i, 11) * 45}ms`;
  });
}

export function productCardHtml(p) {
  const url = `/product?slug=${encodeURIComponent(p.slug)}`;
  const discount = discountPercent(p);
  const out = p.stock <= 0;
  const badge = out
    ? '<span class="badge badge-muted">Tugagan</span>'
    : discount
      ? `<span class="badge">-${discount}%</span>`
      : '';
  return `
    <article class="product-card">
      <a class="thumb" href="${url}" aria-label="${escapeHtml(p.name)}">
        ${badge}
        <img src="${escapeHtml(safeImg(p.image_url))}" alt="${escapeHtml(p.name)}" loading="lazy" width="400" height="500">
      </a>
      <div class="body">
        <span class="cat">${escapeHtml(p.category?.name || '')}</span>
        <h3><a href="${url}">${escapeHtml(p.name)}</a></h3>
        <div class="card-foot">
          <div>
            <span class="price">${formatPrice(p.price)}</span>
            ${p.old_price ? `<span class="price-old">${formatPrice(p.old_price)}</span>` : ''}
          </div>
          <button class="icon-btn" type="button" data-add-to-cart="${p.id}" ${out ? 'disabled' : ''}
            aria-label="${escapeHtml(p.name)} — savatchaga qo'shish" title="Savatchaga qo'shish">${icons.plus}</button>
        </div>
      </div>
    </article>`;
}

// Kartochkalardagi "+" tugmasi uchun umumiy handler
export function bindAddToCart(container, getProducts) {
  container.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-add-to-cart]');
    if (!btn) return;
    const id = Number(btn.dataset.addToCart);
    const product = getProducts().find((p) => p.id === id);
    if (!product) return;
    const added = cart.add(product, 1);
    if (added > 0) toast(`"${product.name}" savatchaga qo'shildi`, 'success');
    else toast("Omborda boshqa qolmagan — savatchadagi miqdor maksimal", 'error');
  });
}

export function skeletonCards(n = 8) {
  return Array.from(
    { length: n },
    () => `
    <div class="skeleton-card" aria-hidden="true">
      <div class="skeleton sk-img"></div>
      <div class="sk-body">
        <div class="skeleton sk-line w40"></div>
        <div class="skeleton sk-line w70"></div>
        <div class="skeleton sk-line w30"></div>
      </div>
    </div>`
  ).join('');
}

export function stateHtml({ icon = '🌸', title, text = '', action = '' }) {
  return `
    <div class="state">
      <div class="state-icon" aria-hidden="true">${icon}</div>
      <h3>${escapeHtml(title)}</h3>
      ${text ? `<p>${escapeHtml(text)}</p>` : ''}
      ${action}
    </div>`;
}

export function errorStateHtml(err) {
  return stateHtml({
    icon: '😔',
    title: "Ma'lumotlarni yuklab bo'lmadi",
    text: err?.message || "Noma'lum xato",
    action: '<button class="btn btn-outline" type="button" data-retry>Qayta urinish</button>',
  });
}

// Rasm yuklanmasa — chiroyli zaxira rasm (CSP inline onerror ga ruxsat bermaydi)
document.addEventListener(
  'error',
  (e) => {
    const img = e.target;
    if (img instanceof HTMLImageElement && !img.dataset.fallback) {
      img.dataset.fallback = '1';
      img.src = PLACEHOLDER_IMG;
    }
  },
  true
);

// Scroll qilinganda elementlarni silliq ko'rsatish
export function observeReveal(root = document) {
  const els = root.querySelectorAll('.reveal:not(.visible)');
  if (!('IntersectionObserver' in window)) {
    els.forEach((el) => el.classList.add('visible'));
    return;
  }
  const io = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          io.unobserve(entry.target);
        }
      }
    },
    { threshold: 0.12 }
  );
  els.forEach((el) => io.observe(el));
}

export function setButtonLoading(btn, loading, text) {
  if (loading) {
    btn.dataset.label = btn.innerHTML;
    btn.disabled = true;
    btn.innerHTML = `<span class="spinner" aria-hidden="true"></span>${escapeHtml(text || 'Yuborilmoqda...')}`;
  } else {
    btn.disabled = false;
    if (btn.dataset.label) btn.innerHTML = btn.dataset.label;
  }
}

export function normalizePhone(value) {
  let v = String(value || '').replace(/[\s()-]/g, '');
  if (/^998\d{9}$/.test(v)) v = '+' + v;
  return v;
}
export const PHONE_RE = /^\+998\d{9}$/;
