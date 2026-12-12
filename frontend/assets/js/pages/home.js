// Bosh sahifa: kategoriyalar va mashhur mahsulotlar API dan yuklanadi.

import { api } from '../api.js';
import {
  renderLayout,
  escapeHtml,
  safeImg,
  productCardHtml,
  skeletonCards,
  errorStateHtml,
  stateHtml,
  bindAddToCart,
  staggerCards,
  observeReveal,
} from '../ui.js';

renderLayout('home');
observeReveal();

const catEl = document.getElementById('categories');
const popEl = document.getElementById('popular-products');
let popular = [];

async function loadCategories() {
  catEl.innerHTML = Array.from({ length: 6 }, () => '<div class="category-card skeleton" aria-hidden="true"></div>').join('');
  try {
    const { items } = await api.categories();
    catEl.innerHTML = items
      .map(
        (c) => `
        <a class="category-card" href="/catalog?category=${encodeURIComponent(c.slug)}">
          <img src="${escapeHtml(safeImg(c.image_url))}" alt="" loading="lazy" width="300" height="400">
          <div class="cat-info">
            <h3>${escapeHtml(c.name)}</h3>
            <span>${c.product_count} ta mahsulot</span>
          </div>
        </a>`
      )
      .join('');
    const totalProducts = items.reduce((s, c) => s + c.product_count, 0);
    document.querySelector('[data-stat="products"]').textContent = `${totalProducts}+`;
    document.querySelector('[data-stat="categories"]').textContent = String(items.length);
  } catch (err) {
    catEl.innerHTML = errorStateHtml(err);
  } finally {
    catEl.removeAttribute('aria-busy');
  }
}

async function loadPopular() {
  popEl.innerHTML = skeletonCards(8);
  try {
    const { items } = await api.products({ sort: 'popular', limit: 8 });
    popular = items;
    popEl.innerHTML = items.length
      ? items.map(productCardHtml).join('')
      : stateHtml({ title: "Hozircha mahsulotlar yo'q", text: "Tez orada yangi mahsulotlar qo'shiladi." });
    staggerCards(popEl);
  } catch (err) {
    popEl.innerHTML = errorStateHtml(err);
  } finally {
    popEl.removeAttribute('aria-busy');
  }
}

bindAddToCart(popEl, () => popular);
catEl.addEventListener('click', (e) => e.target.closest('[data-retry]') && loadCategories());
popEl.addEventListener('click', (e) => e.target.closest('[data-retry]') && loadPopular());

loadCategories();
loadPopular();
