// Katalog: kategoriya va narx filtri, qidiruv, saralash, sahifalash.
// Filtr holati URL da saqlanadi (?category=&search=&min_price=&max_price=&sort=&page=),
// shuning uchun havolani ulashish yoki "orqaga" tugmasi to'g'ri ishlaydi.

import { api } from '../api.js';
import {
  renderLayout,
  escapeHtml,
  productCardHtml,
  skeletonCards,
  errorStateHtml,
  stateHtml,
  bindAddToCart,
  staggerCards,
} from '../ui.js';

renderLayout('catalog');

const PAGE_SIZE = 12;
const els = {
  title: document.getElementById('catalog-title'),
  catList: document.getElementById('cat-list'),
  priceForm: document.getElementById('price-form'),
  min: document.getElementById('min-price'),
  max: document.getElementById('max-price'),
  sort: document.getElementById('sort'),
  products: document.getElementById('products'),
  count: document.getElementById('result-count'),
  pagination: document.getElementById('pagination'),
  activeSearch: document.getElementById('active-search'),
  reset: document.getElementById('reset-filters'),
  filters: document.getElementById('filters'),
  filterToggle: document.getElementById('filter-toggle'),
};

let categories = [];
let products = [];
let requestId = 0;

function readState() {
  const p = new URLSearchParams(location.search);
  const intOrEmpty = (v) => (v && /^\d+$/.test(v) ? v : '');
  return {
    category: p.get('category') || '',
    search: (p.get('search') || '').trim(),
    min_price: intOrEmpty(p.get('min_price')),
    max_price: intOrEmpty(p.get('max_price')),
    sort: p.get('sort') || 'new',
    page: Math.max(1, Number.parseInt(p.get('page'), 10) || 1),
  };
}

function writeState(patch, { resetPage = true } = {}) {
  const state = { ...readState(), ...patch };
  if (resetPage && !('page' in patch)) state.page = 1;
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(state)) {
    if (v === '' || v === null || (k === 'page' && v === 1) || (k === 'sort' && v === 'new')) continue;
    p.set(k, v);
  }
  const qs = p.toString();
  history.pushState(null, '', qs ? `?${qs}` : location.pathname);
  load();
}

function renderCategories(active) {
  const total = categories.reduce((s, c) => s + c.product_count, 0);
  const btn = (slug, name, count) => `
    <li><button type="button" data-category="${escapeHtml(slug)}" class="${slug === active ? 'active' : ''}">
      <span>${escapeHtml(name)}</span><small>${count}</small>
    </button></li>`;
  els.catList.innerHTML = btn('', 'Barchasi', total) + categories.map((c) => btn(c.slug, c.name, c.product_count)).join('');
}

function renderPagination(page, pages) {
  if (pages <= 1) {
    els.pagination.innerHTML = '';
    return;
  }
  const nums = new Set([1, pages, page - 1, page, page + 1].filter((n) => n >= 1 && n <= pages));
  const sorted = [...nums].sort((a, b) => a - b);
  let html = `<button type="button" data-page="${page - 1}" ${page === 1 ? 'disabled' : ''} aria-label="Oldingi sahifa">‹</button>`;
  let prev = 0;
  for (const n of sorted) {
    if (n - prev > 1) html += '<span class="dots">…</span>';
    html += `<button type="button" data-page="${n}" class="${n === page ? 'active' : ''}" ${n === page ? 'aria-current="page"' : ''}>${n}</button>`;
    prev = n;
  }
  html += `<button type="button" data-page="${page + 1}" ${page === pages ? 'disabled' : ''} aria-label="Keyingi sahifa">›</button>`;
  els.pagination.innerHTML = html;
}

async function load() {
  const state = readState();
  const myId = ++requestId;

  els.sort.value = state.sort;
  els.min.value = state.min_price;
  els.max.value = state.max_price;
  if (categories.length) renderCategories(state.category);

  const cat = categories.find((c) => c.slug === state.category);
  els.title.textContent = cat ? cat.name : 'Katalog';
  document.title = `${cat ? cat.name : 'Katalog'} — Qizlar Online Do'kon`;

  els.activeSearch.innerHTML = state.search
    ? `<p><span class="active-search">Qidiruv: “${escapeHtml(state.search)}” <button type="button" data-clear-search aria-label="Qidiruvni tozalash">×</button></span></p>`
    : '';

  els.products.setAttribute('aria-busy', 'true');
  els.products.innerHTML = skeletonCards(PAGE_SIZE / 2);
  els.count.textContent = 'Yuklanmoqda...';

  try {
    const data = await api.products({ ...state, limit: PAGE_SIZE });
    if (myId !== requestId) return; // eskirgan javob
    products = data.items;

    if (data.total > 0 && state.page > data.pages) {
      writeState({ page: data.pages });
      return;
    }

    els.count.textContent = `${data.total} ta mahsulot topildi`;
    els.products.innerHTML = products.length
      ? products.map(productCardHtml).join('')
      : stateHtml({
          icon: '🔍',
          title: 'Hech narsa topilmadi',
          text: "Filtrlarni o'zgartirib yoki boshqa so'z bilan qidirib ko'ring.",
          action: '<button class="btn btn-outline" type="button" data-reset>Filtrlarni tozalash</button>',
        });
    staggerCards(els.products);
    renderPagination(data.page, data.pages);
  } catch (err) {
    if (myId !== requestId) return;
    els.count.textContent = '';
    els.products.innerHTML = errorStateHtml(err);
    els.pagination.innerHTML = '';
  } finally {
    if (myId === requestId) els.products.removeAttribute('aria-busy');
  }
}

// --- Hodisalar ---
els.catList.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-category]');
  if (!btn) return;
  writeState({ category: btn.dataset.category });
  els.filters.classList.remove('open');
});

els.priceForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const min = els.min.value.trim();
  const max = els.max.value.trim();
  if (min && max && Number(min) > Number(max)) {
    els.max.focus();
    els.count.textContent = "Eng kam narx eng ko'p narxdan katta bo'lmasligi kerak";
    return;
  }
  writeState({ min_price: min, max_price: max });
});

els.sort.addEventListener('change', () => writeState({ sort: els.sort.value }));

els.pagination.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-page]');
  if (!btn || btn.disabled) return;
  writeState({ page: Number(btn.dataset.page) }, { resetPage: false });
  window.scrollTo({ top: 0, behavior: 'smooth' });
});

function resetAll() {
  history.pushState(null, '', location.pathname);
  const q = document.getElementById('header-q');
  if (q) q.value = '';
  load();
}
els.reset.addEventListener('click', resetAll);
els.products.addEventListener('click', (e) => {
  if (e.target.closest('[data-reset]')) resetAll();
  if (e.target.closest('[data-retry]')) load();
});
els.activeSearch.addEventListener('click', (e) => {
  if (!e.target.closest('[data-clear-search]')) return;
  const q = document.getElementById('header-q');
  if (q) q.value = '';
  writeState({ search: '' });
});

els.filterToggle.addEventListener('click', () => {
  const open = els.filters.classList.toggle('open');
  els.filterToggle.setAttribute('aria-expanded', String(open));
});

// Sarlavhadagi qidiruv katalog sahifasida sahifani qayta yuklamasdan ishlaydi
const headerSearch = document.querySelector('.header-search');
headerSearch?.addEventListener('submit', (e) => {
  e.preventDefault();
  writeState({ search: headerSearch.querySelector('input').value.trim() });
});

window.addEventListener('popstate', load);
bindAddToCart(els.products, () => products);

// --- Boshlash ---
(async () => {
  try {
    categories = (await api.categories()).items;
  } catch {
    categories = [];
    els.catList.innerHTML = "<li class=\"hint\">Kategoriyalarni yuklab bo'lmadi</li>";
  }
  load();
})();
