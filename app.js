import { MENU_DATA, MENU_META } from './catalog-data.js';
import { loadRemoteCatalog } from './firebase-client.js';

const PREVIEW_STORAGE_KEY = 'kakeh-admin-catalog-v1';
try {
  const saved = JSON.parse(localStorage.getItem(PREVIEW_STORAGE_KEY) || 'null');
  if (saved?.menus) Object.assign(MENU_DATA, saved.menus);
  if (saved?.meta) Object.assign(MENU_META, saved.meta);
} catch {
  // Keep the published catalog if preview storage is empty or malformed.
}

const state = { menu: 'asruniyeh', category: 'الكل', search: '' };
const productGrid = document.querySelector('#productGrid');
const categoryList = document.querySelector('#categoryList');
const searchInput = document.querySelector('#searchInput');
const resultCount = document.querySelector('#resultCount');
const toast = document.querySelector('#toast');

const money = value => `${new Intl.NumberFormat('ar-LB').format(value)} ل.ل.`;
const isPlain = item => item.name === 'كعكة سادة';
const displayPrice = (item, menuId = state.menu) => item.basePrice + (isPlain(item) ? 0 : MENU_META[menuId].surcharge);
const normalize = value => value.trim().toLocaleLowerCase('ar');

function getCategories() {
  return ['الكل', ...new Set(MENU_DATA[state.menu].map(item => item.category))];
}

function renderCategories() {
  categoryList.innerHTML = getCategories().map(category => `
    <button class="category-chip ${category === state.category ? 'active' : ''}" type="button" data-category="${category}" aria-pressed="${category === state.category}">${category}</button>
  `).join('');
}

function getVisibleItems() {
  const query = normalize(state.search);
  return MENU_DATA[state.menu].map((item, index) => ({ ...item, index })).filter(item => {
    const matchesCategory = state.category === 'الكل' || item.category === state.category;
    const haystack = normalize(`${item.name} ${item.category} ${item.tag}`);
    return matchesCategory && (!query || haystack.includes(query));
  });
}

function productCard(item) {
  const finalPrice = displayPrice(item);
  const surchargeText = isPlain(item) ? 'سعر المنيو' : `+${new Intl.NumberFormat('ar-LB').format(MENU_META[state.menu].surcharge)}`;
  const image = item.image ? `<img src="${item.image}" alt="${item.name}" loading="lazy" />` : '<span class="photo-placeholder-icon" aria-hidden="true">✦</span><span class="photo-placeholder-text">صورة الصنف</span>';
  return `
    <article class="product-card">
      <div class="product-photo" aria-label="مكان صورة ${item.name}">
        ${image}
        <span class="photo-badge">صورة</span>
        ${item.tag ? `<span class="product-tag">${item.tag}</span>` : ''}
      </div>
      <div class="product-info">
        <div class="product-category">${item.category}</div>
        <h3>${item.name}</h3>
        <p class="product-description">${item.description || 'الوصف يُضاف من لوحة الإدارة'}</p>
        <div class="product-bottom">
          <div><strong>${money(finalPrice)}</strong><small>${surchargeText}</small></div>
          <button class="info-button" type="button" data-info="${item.name}" aria-label="معلومات عن ${item.name}">＋</button>
        </div>
      </div>
    </article>
  `;
}

function renderProducts() {
  const items = getVisibleItems();
  resultCount.textContent = `${new Intl.NumberFormat('ar-LB').format(items.length)} صنف`;
  productGrid.innerHTML = items.length ? items.map(productCard).join('') : '<div class="empty-result">ما لقينا هالصنف. جرّب كلمة تانية أو اختار قسم مختلف.</div>';
  productGrid.querySelectorAll('.info-button').forEach(button => button.addEventListener('click', () => showToast(`وصف «${button.dataset.info}» رح يكون قابل للتعديل من الإدارة`)));
}

function renderMenu() {
  renderCategories();
  renderProducts();
  document.documentElement.style.setProperty('--accent', MENU_META[state.menu].accent);
}

function selectMenu(menuId) {
  state.menu = menuId;
  state.category = 'الكل';
  state.search = '';
  searchInput.value = '';
  document.querySelectorAll('.menu-tab').forEach(tab => {
    const active = tab.dataset.menu === menuId;
    tab.classList.toggle('active', active);
    tab.setAttribute('aria-selected', active ? 'true' : 'false');
  });
  renderMenu();
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add('show');
  window.clearTimeout(window.toastTimer);
  window.toastTimer = window.setTimeout(() => toast.classList.remove('show'), 2600);
}

document.querySelectorAll('.menu-tab').forEach(tab => tab.addEventListener('click', () => selectMenu(tab.dataset.menu)));
categoryList.addEventListener('click', event => {
  const chip = event.target.closest('[data-category]');
  if (!chip) return;
  state.category = chip.dataset.category;
  renderCategories();
  renderProducts();
});
searchInput.addEventListener('input', event => {
  state.search = event.target.value;
  renderProducts();
});

renderMenu();

loadRemoteCatalog().then(remote => {
  if (!remote?.menus) return;
  Object.assign(MENU_DATA, remote.menus);
  if (remote.meta) Object.assign(MENU_META, remote.meta);
  renderMenu();
}).catch(() => {
  // Public visitors still get the bundled catalog if Firebase is not configured yet.
});
