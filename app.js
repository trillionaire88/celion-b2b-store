'use strict';
const $ = id => document.getElementById(id);
const escapeHTML = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money = cents => 'A$' + (cents / 100).toLocaleString('en-AU', {minimumFractionDigits:2, maximumFractionDigits:2});
const key = 'celion.trade.v1';
const accountKey = 'celion.account.v1';
const viewKey = 'celion.view.v1';
const compareKey = 'celion.compare.v1';
const COMPARE_MAX = 4;
const SALES = 'jeremy@everyvoicegroup.com';
const SHIP_NOTE = 'Excludes shipping (AU freight quoted per order)';
// Every Voice Pty Ltd is not GST-registered, so quotes stay ABN invoices with no GST added.
const LEGAL = 'Invoicing: Every Voice Pty Ltd (ABN 37 696 098 218) issues an ABN invoice. This is not a GST tax invoice. No GST is added. Prices are estimates in AUD until confirmed on the written quote. Excludes shipping (AU freight quoted per order). Payment of an approved invoice is through Stripe.';
let products = [], matches = [], shown = 0, division = '', order = [], timer, toastTimer;
let active = '', divisions = [], niche = null, ready = false, loadFailed = false;
let sugIndex = -1, filterKey = '', quoteKind = 'trade', quoteIndustry = null, accountMode = false;
const productGrid = document.querySelector('#catalogue #grid');
const presets = [1, 5, 10, 25, 50, 100];
// Approved volume rates as a percentage off list. 0 means "rate confirmed on the written quote".
// Set these only once CELION has approved them: every total on the site, the CSV and the quote sheet follows.
const VOLUME_RATES = {unit: 0, pallet: 0, c20: 0, c40: 0};
// Pallets per container are planning figures. Buyers can change them in the calculator.
const TIERS = [
  {id: 'unit', name: 'Units', one: 'unit', many: 'Units', load: 0},
  {id: 'pallet', name: 'Pallet', one: 'pallet', many: 'Pallets', load: 0},
  {id: 'c20', name: '20 ft container', one: '× 20 ft container', many: '20 ft containers', load: 10},
  {id: 'c40', name: '40 ft container', one: '× 40 ft container', many: '40 ft containers', load: 20}
];
const tierById = id => TIERS.find(t => t.id === id) || TIERS[0];
const interest = 'CELION Drink — Wholesale / Distributor Expression of Interest';
const departments = [
  ['energy','Energy & Power','Batteries, solar, generators, EV charging and off-grid power.',
    'M14 2 4 14h7l-1 8 10-12h-7Z',
    'celion-batteries caravan-lithium-au ev-chargers-au solar-inverters-au diesel-generators-au drone-power-au solar-pumps-au'],
  ['beverages','Beverages & Coffee','Coffee supply, espresso machines and CELION Drink distributor enquiries.',
    'M3 9h14v6a6 6 0 0 1-6 6H9a6 6 0 0 1-6-6ZM17 10h2a3 3 0 0 1 0 6h-2M6 3v3m4-3v3m4-3v3',
    'coffee-supply-au espresso-machines-au'],
  ['construction','Construction & Materials','Concrete, stone, cabins, acoustic panels, office pods and shade structures.',
    'M3 21h18M5 21V4h9v17m0-12h5v12M8 8h3m-3 4h3m-3 4h3',
    'celion-concrete building-materials-r-us zyl-stone prefab-cabins-au acoustic-panels-au office-pods-au shade-sails-au'],
  ['electrical','Electrical & Security','Switchgear, commercial lighting, surveillance and access control.',
    'M12 2 3 6v6q0 6 9 10 9-4 9-10V6ZM8 12l3 3 5-6',
    'celion-switchgear highbay-led-au security-cctv-au smart-locks-au'],
  ['hospitality','Hospitality & Water','Refrigeration, commercial kitchens, ice machines, air and water systems.',
    'M12 2Q4 12 4 15a8 7 0 0 0 16 0Q20 12 12 2ZM8 15q0 3 4 3',
    'coldroom-panels-au commercial-fridges-au ice-machines-au stainless-kitchens-au dehumidifiers-au ro-water-au water-filtration-au'],
  ['marine','Marine & Leisure','Marine equipment and hardware, saunas, ice baths and crystal imports.',
    'M12 8a3 3 0 1 0 0-6 3 3 0 1 0 0 6v14M8 11h8M2 15q2 7 10 7t10-7M2 19v-4h4m12 0h4v4',
    'argosy-marine-au marine-hardware-au sauna-icebath-au crystal-imports-au']
];
const industries = [
  ['solar-offgrid','Solar & Off-Grid Installers','celion-batteries caravan-lithium-au solar-inverters-au solar-pumps-au diesel-generators-au celion-switchgear ev-chargers-au'],
  ['caravan-4wd','Caravan, RV & 4WD Outfitters','caravan-lithium-au solar-inverters-au diesel-generators-au water-filtration-au ro-water-au commercial-fridges-au shade-sails-au smart-locks-au'],
  ['ev-fleet','EV Charging & Fleet Depots','ev-chargers-au celion-batteries celion-switchgear highbay-led-au security-cctv-au smart-locks-au diesel-generators-au'],
  ['builders-developers','Commercial Builders & Developers','celion-concrete building-materials-r-us zyl-stone prefab-cabins-au acoustic-panels-au office-pods-au shade-sails-au celion-switchgear highbay-led-au smart-locks-au'],
  ['stone-interiors','Architects, Joiners & Stone Showrooms','zyl-stone acoustic-panels-au office-pods-au building-materials-r-us stainless-kitchens-au highbay-led-au crystal-imports-au'],
  ['civil-landscaping','Civil, Mining & Landscaping Contractors','celion-concrete building-materials-r-us prefab-cabins-au diesel-generators-au solar-pumps-au highbay-led-au security-cctv-au shade-sails-au'],
  ['electrical-contractors','Electrical & Security Integrators','celion-switchgear highbay-led-au security-cctv-au smart-locks-au ev-chargers-au celion-batteries solar-inverters-au'],
  ['hotels-resorts','Hotels, Resorts & Clubs','smart-locks-au commercial-fridges-au ice-machines-au stainless-kitchens-au coffee-supply-au espresso-machines-au sauna-icebath-au shade-sails-au acoustic-panels-au water-filtration-au security-cctv-au'],
  ['cafes-beverage-dist','Cafes, Roasters & Beverage Distributors','coffee-supply-au espresso-machines-au commercial-fridges-au ice-machines-au water-filtration-au ro-water-au stainless-kitchens-au', true],
  ['grocery-convenience','Supermarkets, Convenience & Cold-Chain','coldroom-panels-au commercial-fridges-au ice-machines-au coffee-supply-au security-cctv-au highbay-led-au dehumidifiers-au smart-locks-au', true],
  ['commercial-kitchens','Restaurants, Caterers & Food Factories','stainless-kitchens-au coldroom-panels-au commercial-fridges-au ice-machines-au water-filtration-au ro-water-au dehumidifiers-au espresso-machines-au'],
  ['marine-boatbuilders','Marine Chandlers, Boatbuilders & Marinas','argosy-marine-au marine-hardware-au caravan-lithium-au solar-inverters-au water-filtration-au ro-water-au diesel-generators-au shade-sails-au'],
  ['wellness-gyms','Gyms, Bathhouses & Recovery Studios','sauna-icebath-au water-filtration-au ro-water-au dehumidifiers-au acoustic-panels-au smart-locks-au highbay-led-au ice-machines-au crystal-imports-au'],
  ['agri-remote-drone','Agriculture, Farms & Drone Operators','solar-pumps-au drone-power-au diesel-generators-au celion-batteries solar-inverters-au coldroom-panels-au prefab-cabins-au ro-water-au shade-sails-au'],
  ['corporate-retail-gifts','Offices, Schools & Gift Retailers','office-pods-au acoustic-panels-au coffee-supply-au espresso-machines-au water-filtration-au smart-locks-au security-cctv-au highbay-led-au crystal-imports-au']
].map(([id, name, list, drink = false]) => ({id, name, slugs: new Set(list.split(' ')), drink}));
const departmentBySlug = new Map();
for (const [id,,,, slugs] of departments) {
  for (const slug of slugs.split(' ')) departmentBySlug.set(slug, id);
}
const departmentOf = slug => departmentBySlug.get(slug) || 'Other';
const cart = new Map();
// Pack size a buyer gave us for a product: {per: units per pallet, box: container tier, load: pallets per container}
const packs = new Map();
let compare = [], cleared = null;
const skuIndex = new Map();
const drafts = new Map();
let quoteKey = 'trade';
const quantity = n => Math.max(1, Math.min(999999, Math.floor(Number(n)) || 1));
const lines = () => Array.from(cart, ([p, q]) => ({p, q}));
const tierOf = (q, pack) => !pack?.per || q < pack.per ? 'unit' : pack.box && q >= pack.per * pack.load ? pack.box : 'pallet';
const unitCents = (p, q = 1, pack = packs.get(p)) => Math.round(p.cents * (100 - VOLUME_RATES[tierOf(q, pack)]) / 100);
const lineCents = (p, q, pack = packs.get(p)) => unitCents(p, q, pack) * q;
const total = rows => money(rows.reduce((sum, {p, q}) => sum + lineCents(p, q), 0)) + (rows.some(({p}) => !p.cents) ? ' + unpriced items' : '');
const price = (p, q = 1) => p.cents ? money(unitCents(p, q)) : 'On request';
const lineTotal = (p, q) => p.cents ? money(lineCents(p, q)) : 'On request';
const plural = (n, one) => `${n.toLocaleString('en-AU')} ${one}${n === 1 ? '' : 's'}`;
function packText(q, pack) {
  if (!pack?.per || q < pack.per) return '';
  const pallets = Math.floor(q / pack.per), rest = q % pack.per;
  if (pack.box && !rest && pallets % pack.load === 0) {
    const tier = tierById(pack.box);
    const boxes = pallets / pack.load;
    return `${plural(boxes, tier.one)}, ${plural(pack.load, 'pallet')} of ${pack.per}${boxes > 1 ? ' in each' : ''}`;
  }
  return `${plural(pallets, 'pallet')} of ${pack.per}${rest ? ` + ${plural(rest, 'unit')}` : ''}`;
}
const DEFAULT_VIEWS = ['Front studio view', 'Angle & detail view', 'Commercial application', 'Side profile view', 'Rear & ports view', 'Close-up detail', 'Overhead layout', 'Trade-scale deployment'];
const rootPath = src => /^(?:[a-z]+:)?\/\//i.test(src) || src.startsWith('/') ? src : '/' + src;
function galleryOf(p) {
  const out = [], seen = new Set();
  for (const item of Array.isArray(p.images) ? p.images : []) {
    const raw = typeof item === 'string' ? item : item && item.src;
    if (!raw) continue;
    const src = rootPath(raw);
    if (seen.has(src)) continue;
    seen.add(src);
    out.push({src, label: typeof item === 'string' ? '' : String(item.label || '')});
  }
  return out.length ? out : [{src: p.img ? rootPath(p.img) : '', label: 'Studio view'}];
}
const viewLabel = (g, i) => {
  const label = g[i].label;
  if (!label || label === 'Studio view') return DEFAULT_VIEWS[i] || 'Product view';
  return label === 'New photo' ? 'Alternate view' : label;
};
const photoNote = p => p.photocap || 'Photos are a guide. The exact model is confirmed on your written quote.';
const wrap = (i, n) => ((i % n) + n) % n;
// House codes stay as printed. Supplier and legacy brand codes are shown as CL- numbers.
const HOUSE_SKU = /^(CL|CELION|SC|ACOUST|OFFICE|DIESEL|CI|IV|FL|PF|OB|MP|QC)-[A-Z0-9]+(-[A-Z0-9]+)*$/;
const LEGACY_BRAND_SKU = /REDARC|SKOPE|SUNGROW|BREMA|EUFY|GARMIN|LOCKLY|YALE|PYLON|HELLA|HOSH|ICOM|JABSCO|LEWMAR|MUIR|ROCNA|MATRICE|MAVIC|AGRAS|OCULAR|EVBOX|DRIEAZ|ORION|TIMELY|PAVEMENT|KIVA|ARIGA|ZUA|ITV|DAVEY|SEABOB|RAYMARINE|SIMRAD|LOWRANCE|BENY/;
const displaySku = p => {
  const sku = String(p.sku ?? '');
  return HOUSE_SKU.test(sku) && !LEGACY_BRAND_SKU.test(sku) ? sku : 'CL-' + String(p.id + 1001);
};
const deptList = () => {
  const list = departments.map(([id, title]) => ({id, title}));
  if (divisions.some(d => d.department === 'Other')) list.push({id:'Other', title:'Other'});
  return list;
};
const wordsOf = value => String(value || '').trim().toLowerCase().split(/\s+/).filter(Boolean);
const motion = () => matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';

function info(p) {
  return `<div class="tags"><code>${escapeHTML(displaySku(p))}</code><button type="button" class="tag-btn" data-action="division">${escapeHTML(p.category)}</button></div>`;
}
function description(p, full = false) {
  return `<p>${escapeHTML(p.blurb)}</p><ul>${p.specs.slice(0, full ? undefined : 3).map(s => `<li>${escapeHTML(s)}</li>`).join('')}</ul>
<div class="price">Est. ${price(p)}<small>Confirmed on your quote</small><small class="ship-note">${SHIP_NOTE}</small></div>`;
}
const compareBox = p => `<label class="cmp"><input type="checkbox" data-compare="${p.id}"${compare.includes(p.id) ? ' checked' : ''}>Compare<span class="sr-only"> ${escapeHTML(p.name)}</span></label>`;
function card(p) {
  const g = p.gallery;
  const multi = g.length > 1;
  const badge = p.badge ? `<span class="badge">${escapeHTML(p.badge)}</span>` : '';
  const cap = p.photocap ? '<span class="indicative">Indicative image</span>' : '';
  const dots = g.length > 1 && g.length <= 8
    ? `<div class="dots">${g.map((_, i) => `<button type="button" data-slide-to="${i}" aria-label="Show photo ${i + 1} of ${g.length}" aria-current="${i === 0}"></button>`).join('')}</div>`
    : '';
  const count = multi ? `<span class="photo-count" aria-hidden="true">${g.length} photos</span>` : '';
  const controls = multi
    ? `<button type="button" class="slide prev" data-slide="-1" aria-label="Previous photo">‹</button><button type="button" class="slide next" data-slide="1" aria-label="Next photo">›</button><span class="counter" aria-live="polite">1 / ${g.length}</span>${dots}`
    : '';
  return `<article data-id="${p.id}" data-idx="0"><div class="photo-wrap"><button type="button" class="photo" data-action="view" aria-label="View details: ${escapeHTML(p.name)}"><figure><img loading="lazy" decoding="async" src="${escapeHTML(g[0].src)}" alt="${escapeHTML(p.name)} — ${escapeHTML(viewLabel(g, 0))}"></figure></button>${badge}${cap}${controls}${count}</div>
<div class="body">${info(p)}<h3><button type="button" data-action="view">${escapeHTML(p.name)}</button></h3>${description(p)}
<div class="buy"><label class="qty">Qty<input type="number" min="1" max="999999" value="1" inputmode="numeric" aria-label="Quantity for ${escapeHTML(p.name)}" data-qty></label><button type="button" class="primary" data-action="add">Add to quote</button></div>
<div class="card-foot"><button type="button" class="linkish" data-action="quick">Quote this item only</button>${compareBox(p)}</div></div></article>`;
}
function setCardSlide(art, p, i) {
  const g = p.gallery;
  i = wrap(i, g.length);
  art.dataset.idx = i;
  const img = art.querySelector('.photo img');
  img.src = g[i].src;
  img.alt = `${p.name} — ${viewLabel(g, i)}`;
  const counter = art.querySelector('.counter');
  if (counter) counter.textContent = `${i + 1} / ${g.length}`;
  art.querySelectorAll('.dots button').forEach((d, k) => d.setAttribute('aria-current', k === i));
}
function scopeName() {
  if (division) return divisions.find(d => d.slug === division)?.name || '';
  if (active) return deptList().find(d => d.id === active)?.title || '';
  if (niche) return niche.name;
  return '';
}
function resultText() {
  const scope = scopeName();
  const q = $('search').value.trim();
  let text = `Showing ${shown} of ${matches.length} products`;
  if (scope) text += ` in ${scope}`;
  if (q) text += ` for "${q}"`;
  return text;
}
// Phones show one card per row, so they load half as many at a time.
const pageSize = () => matchMedia('(max-width: 760px)').matches ? 12 : 24;
function append(size = pageSize()) {
  const batch = matches.slice(shown, shown + size);
  productGrid.insertAdjacentHTML('beforeend', batch.map(card).join(''));
  shown += batch.length;
  $('results').textContent = resultText();
  $('pages').hidden = shown >= matches.length || !matches.length;
  if (!shown) {
    const q = $('search').value.trim();
    const scope = scopeName();
    productGrid.innerHTML = `<p class="empty">Nothing matches${q ? ` "${escapeHTML(q)}"` : ''}${scope ? ` in ${escapeHTML(scope)}` : ''}. <button type="button" id="reset">Clear filters</button></p>`;
  }
}
function sortMatches() {
  const sort = $('sort').value;
  if (sort === 'name') matches.sort((a, b) => a.name.localeCompare(b.name, 'en'));
  else if (sort === 'price-asc' || sort === 'price-desc') {
    const dir = sort === 'price-asc' ? 1 : -1;
    matches.sort((a, b) => a.cents && b.cents ? dir * (a.cents - b.cents) : b.cents - a.cents);
  } else matches.sort((a, b) => a.tier - b.tier || (a.tier ? 0 : a.featured_rank - b.featured_rank));
}
function renderActive() {
  const box = $('activeFilters');
  if (!box) return;
  const chips = [];
  const q = $('search').value.trim();
  if (q) chips.push(['q', `Search: ${q}`]);
  if (niche) chips.push(['industry', niche.name]);
  if (active) chips.push(['dept', deptList().find(d => d.id === active)?.title || active]);
  if (division) chips.push(['division', divisions.find(d => d.slug === division)?.name || division]);
  box.innerHTML = chips.map(([k, v]) => `<button type="button" data-clear="${k}">${escapeHTML(v)} <span aria-hidden="true">×</span></button>`).join('')
    + (chips.length > 1 ? '<button type="button" data-clear="all">Clear all</button>' : '');
}
function syncURL() {
  const params = new URLSearchParams();
  const q = $('search').value.trim();
  if (q) params.set('q', q);
  if (niche) params.set('industry', niche.id);
  if (active) params.set('dept', active);
  if (division) params.set('division', division);
  const qs = params.toString();
  history.replaceState(null, '', location.pathname + (qs ? '?' + qs : '') + location.hash);
}
function runFilter() {
  if (!products.length) return;
  const words = wordsOf($('search').value);
  matches = products.filter(p =>
    (!niche || niche.slugs.has(p.division_slug)) &&
    (!active || p.department === active) &&
    (!division || division === p.division_slug) &&
    words.every(w => p.search.includes(w)));
  sortMatches();
  shown = 0;
  productGrid.replaceChildren();
  append();
  renderActive();
  syncURL();
  toggleClear();
}
function hideSuggest() {
  $('suggest').hidden = true;
  $('suggest').innerHTML = '';
  $('search').setAttribute('aria-expanded', 'false');
  $('search').removeAttribute('aria-activedescendant');
  sugIndex = -1;
}
function paintSug() {
  const items = [...$('suggest').children];
  items.forEach((li, i) => {
    li.setAttribute('aria-selected', i === sugIndex);
    if (i === sugIndex) {
      $('search').setAttribute('aria-activedescendant', li.id);
      li.scrollIntoView({block:'nearest'});
    }
  });
  if (sugIndex < 0) $('search').removeAttribute('aria-activedescendant');
}
function renderSuggest() {
  const words = wordsOf($('search').value);
  if (!words.length || document.activeElement !== $('search')) return hideSuggest();
  const q = words.join(' ');
  const source = matches.length ? matches : products.filter(p => words.every(w => p.search.includes(w)));
  const score = p => p.name.toLowerCase().startsWith(q) ? 0 : p.name.toLowerCase().includes(q) ? 1 : 2;
  const rows = source.slice().sort((a, b) => score(a) - score(b) || a.name.localeCompare(b.name)).slice(0, 8);
  if (!rows.length) return hideSuggest();
  sugIndex = -1;
  $('suggest').innerHTML = rows.map((p, i) => `<li role="option" id="sug-${i}" data-id="${p.id}" aria-selected="false"><span class="sug-name">${escapeHTML(p.name)}</span><span class="sug-meta"><code>${escapeHTML(displaySku(p))}</code><span>${escapeHTML(p.category)}</span></span></li>`).join('');
  $('suggest').hidden = false;
  $('search').setAttribute('aria-expanded', 'true');
}
function chooseSuggest(p) {
  $('search').value = p.name;
  hideSuggest();
  const hidden = (active && p.department !== active) || (division && p.division_slug !== division) || (niche && !niche.slugs.has(p.division_slug));
  if (hidden) apply({dept:'', industry:null, slug:'', scroll:true});
  else {
    runFilter();
    $('catalogue').scrollIntoView({block:'start', behavior:motion()});
  }
}
function toggleClear() {
  $('searchClear').hidden = !$('search').value;
}
function paintPressed() {
  for (const card of $('deptGrid').children) card.setAttribute('aria-pressed', card.dataset.dept === active && !niche);
  for (const button of $('deptChips').children) button.setAttribute('aria-pressed', (button.dataset.dept || '') === active && !niche);
  for (const button of $('industryGrid').children) button.setAttribute('aria-pressed', button.dataset.industry === niche?.id);
  $('allIndustries').setAttribute('aria-pressed', !niche);
  for (const button of $('filters').children) {
    if (button.tagName === 'BUTTON') button.setAttribute('aria-pressed', (button.dataset.slug || '') === division);
  }
}
function applyDivFind() {
  const input = $('divFind');
  if (!input) return;
  const q = input.value.trim().toLowerCase();
  for (const button of $('filters').querySelectorAll('button')) {
    if (!button.dataset.slug) { button.hidden = false; continue; }
    button.hidden = !!q && !button.textContent.toLowerCase().includes(q);
  }
}
function renderDivisionChips() {
  const group = niche ? niche.group : active ? divisions.filter(d => d.department === active) : divisions;
  const key = `${niche?.id || ''}|${active}|${group.map(d => d.slug).join(',')}`;
  const label = niche ? 'All in this industry' : active ? 'All in this department' : 'All divisions';
  if (key !== filterKey) {
    filterKey = key;
    $('filters').innerHTML = `<button type="button" data-slug="">${label}</button>` + group.map(d =>
      `<button type="button" data-slug="${escapeHTML(d.slug)}">${escapeHTML(d.name)} <b>${d.count}</b></button>`).join('');
    $('filters').hidden = !group.length;
    $('filters').scrollLeft = 0;
  }
  applyDivFind();
  paintPressed();
  if (division) $('filters').querySelector(`[data-slug="${CSS.escape(division)}"]`)?.scrollIntoView({inline:'nearest', block:'nearest'});
}
function apply({dept = '', industry = null, slug = '', scroll = false, clearSearch = false} = {}) {
  if (clearSearch) $('search').value = '';
  if (industry) dept = '';
  if (slug) {
    const found = divisions.find(d => d.slug === slug);
    if (!found) slug = '';
    else if (industry && !industry.slugs.has(slug)) slug = '';
    else if (dept && found.department !== dept) slug = '';
  }
  niche = industry;
  active = dept;
  division = slug;
  $('nicheBanner').hidden = !niche;
  if (niche) {
    $('nicheName').textContent = niche.name;
    $('nicheRange').textContent = `${niche.group.length} divisions · ${niche.count} products in this industry`;
    $('nicheDrink').hidden = !niche.drink;
  }
  $('drinkBanner').hidden = active !== 'beverages';
  renderDivisionChips();
  runFilter();
  if (scroll) {
    $('catalogue').scrollIntoView({block:'start', behavior:motion()});
    if (ready && !$('catalogue').contains(document.activeElement)) $('catTitle').focus({preventScroll:true});
  }
}
function renderHub() {
  const cards = departments.slice();
  if (divisions.some(d => d.department === 'Other')) {
    cards.push(['Other', 'Other', 'Additional commercial divisions.', 'M4 4h16v16H4ZM4 12h16M12 4v16']);
  }
  $('deptGrid').innerHTML = cards.map(([id, title, desc, path]) => {
    const group = divisions.filter(d => d.department === id);
    const count = group.reduce((sum, d) => sum + d.count, 0);
    return `<button type="button" class="dept-card" data-dept="${id}" aria-pressed="false" aria-controls="catalogue">
      <span class="dept-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="${path}"/></svg></span>
      <span class="dept-title">${escapeHTML(title)}</span>
      <span class="dept-desc">${escapeHTML(desc)}</span>
      <span class="dept-meta"><b>${group.length}</b> divisions · <b>${count}</b> products</span>
      <span class="dept-go">Show this department</span></button>`;
  }).join('');
}
function renderIndustries() {
  $('industryGrid').innerHTML = industries.map(item => {
    item.group = divisions.filter(d => item.slugs.has(d.slug));
    item.count = item.group.reduce((sum, d) => sum + d.count, 0);
    return `<button type="button" data-industry="${item.id}" aria-pressed="false" aria-controls="catalogue">${escapeHTML(item.name)} <b aria-label="${item.count} products">${item.count}</b></button>`;
  }).join('');
}
function renderDeptChips() {
  const rest = deptList().map(({id, title}) => {
    const count = divisions.filter(d => d.department === id).reduce((sum, d) => sum + d.count, 0);
    return `<button type="button" data-dept="${escapeHTML(id)}">${escapeHTML(title)} <b>${count}</b></button>`;
  }).join('');
  $('deptChips').innerHTML = '<button type="button" data-dept="">All departments</button>' + rest;
}
function renderBrowse() {
  const chunks = [];
  for (const {id, title} of deptList()) {
    const group = divisions.filter(d => d.department === id);
    if (!group.length) continue;
    chunks.push(`<section class="bm-dept"><h3>${escapeHTML(title)}</h3><div class="bm-divs">${group.map(d =>
      `<button type="button" data-dept="${escapeHTML(id)}" data-slug="${escapeHTML(d.slug)}">${escapeHTML(d.name)} <b>${d.count}</b></button>`).join('')}</div></section>`);
  }
  $('browseGrid').innerHTML = chunks.join('') || '<p>No divisions loaded.</p>';
}
function setBrowse(open) {
  $('browseMenu').hidden = !open;
  $('browseBtn').setAttribute('aria-expanded', String(open));
  document.body.classList.toggle('menu-open', open);
  if (open) hideSuggest();
}
function setView(mode) {
  const list = mode === 'list';
  document.body.classList.toggle('view-list', list);
  $('viewGrid').setAttribute('aria-pressed', String(!list));
  $('viewList').setAttribute('aria-pressed', String(list));
  try { localStorage.setItem(viewKey, list ? 'list' : 'grid'); } catch {}
}
function measureHeader() {
  const header = $('siteHeader');
  if (header) document.documentElement.style.setProperty('--header-h', header.offsetHeight + 'px');
}
const VIEW_CART = {label: 'View quote cart', run: () => drawer()};
// Dialogs sit in the browser's top layer, so messages have to live inside whichever one is open.
const topHost = () => $('lightbox').open ? $('lightbox') : $('panel').open ? $('panel') : document.body;
function toast(message, action = null) {
  if ($('toast').parentNode !== topHost()) topHost().append($('toast'));
  $('toastMsg').textContent = message;
  $('toastView').hidden = !action;
  if (action) $('toastView').textContent = action.label;
  $('toastView').onclick = () => { $('toast').hidden = true; action?.run(); };
  $('toast').hidden = false;
  say(message);
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { $('toast').hidden = true; }, 5000);
}
function say(message) {
  if ($('live').parentNode !== topHost()) topHost().append($('live'));
  $('live').textContent = '';
  setTimeout(() => { $('live').textContent = message; }, 80); // screen readers need a beat to notice a moved live region
}
function updateCardTotal(input) {
  const art = input.closest('article');
  const p = products[art?.dataset.id];
  const n = Math.floor(Number(input.value));
  if (!art || !p || !n || n < 1) return;
  const priceEl = art.querySelector('.price');
  if (!priceEl?.firstChild) return;
  priceEl.firstChild.nodeValue = n > 1 ? `Est. ${lineTotal(p, quantity(n))}` : `Est. ${price(p)}`;
  const small = priceEl.querySelector('small');
  if (small) small.textContent = n > 1 ? `Estimate for ${n}. Confirmed on your quote` : 'Confirmed on your quote';
}

let detail = null;
function openPanel(title, html, mode) {
  detail = null;
  $('toast').hidden = true;
  setBrowse(false);
  hideSuggest();
  $('heading').textContent = title;
  $('content').innerHTML = html;
  $('request').hidden = mode !== 'quote';
  $('panel').className = mode;
  if (!$('panel').open) $('panel').showModal();
  $('panel').scrollTop = 0;
  if (mode === 'quote') {
    const fields = $('request').elements;
    const first = [fields.company, fields.contact, fields.email].find(el => el && !el.value.trim()) || fields.company;
    first.focus();
  } else $('close').focus();
}
function thumbs(p, i, attr) {
  const g = p.gallery;
  return g.map((x, k) => `<button type="button" ${attr}="${k}" aria-label="Photo ${k + 1}: ${escapeHTML(viewLabel(g, k))}" aria-current="${k === i}"><img src="${escapeHTML(x.src)}" alt="" loading="lazy"></button>`).join('');
}
function viewer(p, i) {
  const g = p.gallery;
  const n = g.length;
  return `<div class="viewer"><div class="vmain"><button type="button" class="vopen" id="vopen" aria-label="Enlarge photos of ${escapeHTML(p.name)}"><img id="vimg" src="${escapeHTML(g[i].src)}" alt="${escapeHTML(p.name)} — ${escapeHTML(viewLabel(g, i))}"><span class="vhint" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M9 4H4v5M15 4h5v5M9 20H4v-5M15 20h5v-5"/></svg>Enlarge</span></button>`
    + (n > 1 ? `<button type="button" class="slide prev" data-vslide="-1" aria-label="Previous photo">‹</button><button type="button" class="slide next" data-vslide="1" aria-label="Next photo">›</button><span class="counter" id="vcount">${i + 1} / ${n}</span>` : '')
    + `</div><p class="vcap" id="vcap">${escapeHTML(viewLabel(g, i))}</p>`
    + (n > 1 ? `<div class="thumbs" role="group" aria-label="Product photos">${thumbs(p, i, 'data-vthumb')}</div>` : '')
    + `<p class="photo-note">${escapeHTML(photoNote(p))}</p></div>`;
}
function setDetailSlide(i) {
  if (!detail) return;
  const {p} = detail;
  const g = p.gallery;
  i = wrap(i, g.length);
  detail.i = i;
  const img = $('vimg');
  img.src = g[i].src;
  img.alt = `${p.name} — ${viewLabel(g, i)}`;
  $('vcap').textContent = viewLabel(g, i);
  if ($('vcount')) $('vcount').textContent = `${i + 1} / ${g.length}`;
  for (const thumb of $('content').querySelectorAll('[data-vthumb]')) {
    const on = +thumb.dataset.vthumb === i;
    thumb.setAttribute('aria-current', on);
    if (on) thumb.scrollIntoView({block:'nearest', inline:'nearest'});
  }
}
function openDetail(p, i = 0) {
  i = Math.min(Math.max(0, i), p.gallery.length - 1);
  const pack = packs.get(p);
  calc = {p, tier: 'unit', n: 1, per: pack?.per || 0, load: Object.fromEntries(TIERS.map(t => [t.id, pack?.box === t.id ? pack.load : t.load]))};
  openPanel(p.name, `<div class="pd"><div class="pd-media">${viewer(p, i)}</div>
  <div class="pd-info">${info(p)}<p class="pd-blurb">${escapeHTML(p.blurb)}</p>
  <ul class="pd-specs">${p.specs.map(s => `<li>${escapeHTML(s)}</li>`).join('')}</ul>
  <div class="price">Est. ${price(p)} <span class="per">each</span><small>Confirmed on your quote</small><small class="ship-note">${SHIP_NOTE}</small></div>
  ${calcHTML()}
  <div class="card-foot"><button type="button" class="linkish" id="oneQuote">Quote this item only</button>${compareBox(p)}</div></div></div>`, 'detail');
  detail = {p, i};
  paintCalc();
}

// Volume calculator. Uses the list estimate unless CELION has approved a rate in VOLUME_RATES.
let calc = null;
const tierUnits = id => id === 'unit' ? 1 : id === 'pallet' ? calc.per : calc.per * calc.load[id];
const tierPack = id => id === 'unit' || !calc.per ? undefined : id === 'pallet' ? {per: calc.per} : {per: calc.per, box: id, load: calc.load[id]};
const presetHTML = tier => (tierById(tier).load ? [1, 2, 3, 4, 5, 10] : presets).map(n => `<button type="button" data-preset="${n}">${n}</button>`).join('');
function calcHTML() {
  return `<form class="calc" id="calc" novalidate>
  <h3 id="calcTitle">Volume, pallet and container estimate</h3>
  <div class="tiers" role="radiogroup" aria-labelledby="calcTitle">${TIERS.map(t => `<label class="tier"><input type="radio" name="tier" value="${t.id}"${t.id === calc.tier ? ' checked' : ''}><span class="t-name">${t.name}</span><span class="t-units" data-units="${t.id}"></span><span class="t-total" data-total="${t.id}"></span></label>`).join('')}</div>
  <div class="calc-in"><label><span id="unitsLabel"></span><input id="units" type="number" min="1" max="999999" value="${calc.n}" inputmode="numeric"></label>
  <label>Units per pallet<input id="perPallet" type="number" min="1" max="99999" value="${calc.per || ''}" placeholder="Not set" inputmode="numeric"></label>
  <label id="loadWrap" hidden>Pallets per container<input id="perLoad" type="number" min="1" max="99" inputmode="numeric"></label></div>
  <div class="qty-presets" id="presets" role="group" aria-label="Quick quantities">${presetHTML('unit')}</div>
  <div class="calc-out" aria-live="polite"><strong id="calcTotal"></strong><span id="calcMath"></span></div>
  <p class="calc-note">Estimated in AUD. ${SHIP_NOTE}. No GST added. <span id="calcRate"></span></p>
  <button type="submit" class="primary" id="include"></button></form>`;
}
function paintCalc() {
  const {p, tier, n, per, load} = calc;
  for (const t of TIERS) {
    const units = tierUnits(t.id);
    $('content').querySelector(`[data-units="${t.id}"]`).textContent = t.id === 'unit' ? 'List estimate, each'
      : t.id === 'pallet' ? (per ? plural(per, 'unit') : 'Enter units per pallet')
        : per ? `${load[t.id]} pallets, ${plural(units, 'unit')}` : `About ${load[t.id]} pallets`;
    $('content').querySelector(`[data-total="${t.id}"]`).textContent = !units ? '' : p.cents ? money(lineCents(p, units, tierPack(t.id))) : 'On request';
  }
  const t = tierById(tier), units = quantity(tierUnits(tier) * n), known = tierUnits(tier) > 0, pack = tierPack(tier);
  const rate = known ? VOLUME_RATES[tierOf(units, pack)] : 0;
  $('unitsLabel').textContent = t.many;
  $('loadWrap').hidden = !t.load;
  if (t.load && document.activeElement !== $('perLoad')) $('perLoad').value = load[tier];
  $('perPallet').classList.toggle('want', !known);
  $('calcTotal').textContent = !known ? 'Pack size needed' : p.cents ? `Est. ${money(lineCents(p, units, pack))}` : 'Price on request';
  $('calcMath').textContent = !known ? 'Enter the units per pallet, or ask us to confirm the pack size on your quote.'
    : p.cents ? `${plural(units, 'unit')} × ${money(unitCents(p, units, pack))}${pack ? ` · ${packText(units, pack)}` : ''}` : plural(units, 'unit');
  $('calcRate').textContent = rate ? `Includes the ${rate}% ${t.name.toLowerCase()} rate.` : 'Volume, pallet and container rates are confirmed on your written quote.';
  $('include').textContent = known ? `Add ${plural(units, 'unit')} to quote` : `Request ${t.name.toLowerCase()} pricing`;
}
function readCalc(el) {
  const n = Math.floor(Number(el.value)) || 0;
  if (el.name === 'tier') { calc.tier = el.value; $('presets').innerHTML = presetHTML(calc.tier); }
  else if (el.id === 'units') calc.n = quantity(n);
  else if (el.id === 'perPallet') calc.per = Math.min(99999, Math.max(0, n));
  else if (el.id === 'perLoad') calc.load[calc.tier] = Math.min(99, Math.max(1, n));
  paintCalc();
}
function submitCalc() {
  const {p, tier, n} = calc, each = tierUnits(tier);
  if (!each) {
    quote([]);
    const notes = $('request').elements.notes;
    const ask = `Please quote ${plural(n, tierById(tier).one)} of ${p.name} (${displaySku(p)}) and confirm the units per pallet.`;
    if (!notes.value.includes(ask)) notes.value = [notes.value.trim(), ask].filter(Boolean).join('\n');
    refresh();
    return;
  }
  const pack = tierPack(tier);
  if (pack) packs.set(p, pack);
  add(p, quantity(each * n));
}

// Photo lightbox: a native scroll-snap track, so touch swipes and button clicks share one mechanism.
let lb = null;
function openLightbox(p, i) {
  const g = p.gallery;
  lb = {p, i, goal: i, zoom: false, x: 50, y: 50, last: null};
  $('lbTitle').textContent = p.name;
  $('lbNote').textContent = photoNote(p);
  $('lbTrack').innerHTML = g.map((x, k) => `<figure class="lb-slide"><img src="${escapeHTML(x.src)}" alt="${escapeHTML(p.name)} — ${escapeHTML(viewLabel(g, k))}" draggable="false" decoding="async"></figure>`).join('');
  $('lbThumbs').innerHTML = thumbs(p, i, 'data-lb');
  for (const id of ['lbPrev', 'lbNext', 'lbCount', 'lbThumbs']) $(id).hidden = g.length < 2;
  $('lightbox').showModal();
  $('lbClose').focus();
  showSlide(i, true);
}
function showSlide(i, instant = false) {
  const n = lb.p.gallery.length, to = wrap(i, n), track = $('lbTrack');
  setZoom(false);
  lb.i = lb.goal = to;
  track.scrollTo({left: to * track.clientWidth, behavior: instant || to !== i ? 'instant' : motion()});
  paintLightbox();
}
function paintLightbox() {
  const g = lb.p.gallery;
  $('lbCount').textContent = `${lb.i + 1} of ${g.length}`;
  $('lbCap').textContent = viewLabel(g, lb.i);
  [...$('lbTrack').children].forEach((slide, k) => slide.setAttribute('aria-hidden', k !== lb.i));
  [...$('lbThumbs').children].forEach((thumb, k) => {
    thumb.setAttribute('aria-current', k === lb.i);
    if (k === lb.i) thumb.scrollIntoView({block: 'nearest', inline: 'nearest'});
  });
}
function setZoom(on, x = 50, y = 50) {
  lb.zoom = on;
  $('lbStage').classList.toggle('zoomed', on);
  $('lbZoom').textContent = on ? 'Zoom out' : 'Zoom in';
  panTo(x, y);
}
function panTo(x, y) {
  lb.x = Math.min(100, Math.max(0, x));
  lb.y = Math.min(100, Math.max(0, y));
  const img = $('lbTrack').children[lb.i]?.firstElementChild;
  if (img) img.style.transformOrigin = `${lb.x}% ${lb.y}%`;
}
const lbPoint = e => {
  const r = $('lbTrack').getBoundingClientRect();
  return [(e.clientX - r.left) / r.width * 100, (e.clientY - r.top) / r.height * 100];
};

// Specs arrive as free text. Each one is shown word for word, filed under the first topic it matches,
// so like sits beside like without rewriting what the listing says.
const SPEC_TOPICS = [
  ['Supply and documents', /\b(?:quote[ds]?|trade|bulk|(?:volume|stack|project) (?:pricing|discounts?|rates?|quotes?|orders?)|freight|warranty|documentation|datasheet|compliance|specification sheet|australia-wide|on request)\b/i],
  ['Weight and load', /^(?:about |approx\.? )?[\d.,]+\s?kg$|(?:about|approx\.?)\s[\d.,]+\s?kg\b(?!\/)|\bkg\b[^,]*\b(?:rated|load|per shelf|per tier|unit weight|empty)\b|\b(?:load|weight|displacement)\s(?:to\s)?(?:capacity\s)?[\d.,]+|\bstated weight\b|\bworking load\b|\bmax(?:imum)? (?:load|pull)\b/i],
  ['Capacity and output', /\bkg\s?(?:\/|per |[a-z ]{0,14}per )\s?(?:24|day)|\bkg storage\b|\bL\s?\/\s?(?:day|min|h|hr|24 ?h)\b|\blitres per\b|\bGPD\b|\d\s?lm\b|\d\s?L\b|\d\s?ml\b|\bm³|\b\d+\s?(?:person|people)\b|\b\d+[- ]channels?\b|\b\d+\s?TB\b|\boutput\b|\bhead (?:to|of) \d/i],
  ['Power and electrical', /\d\s?(?:kWh|Wh|kWp|kW|W|kVA|VA|kV|V|mAh|Ah|A|HP|Hz)\b|\b(?:three|single)[- ]phase\b|\bMPPT\b|\bPoE\b|\bpure sine\b|\bcycles\b|\bsurge\b/i],
  ['Size', /\d\s?×\s?[\d.]|\d\s?(?:mm|cm|m²|m2|m|ft)\b|\d[- ]?inch\b|\bfootprint\b/i],
  ['Controls and connectivity', /\b(?:bluetooth|wi-?fi|app|OCPP|RFID|CAN|RS485|PID|keypad|touch(?:screen)?|remote|sensors?|controls?|controller|thermostat|hygrostat|programmable|timer|alarms?|DALI(?:-2)?|codes?|fingerprint|PIN|monitoring|autopilot|scheduling)\b/i],
  ['Materials and protection', /\bIP\s?\d\d|\b(?:stainless|steel|304|316|430|alumini?um|cedar|hemlock|oak|walnut|timber|glass|copper|brass|HDPE|PVC|PET|PIR|PU|MDF|acrylic|polyester|polyethylene|carbon fibre|galvanised|galvanized|coated|coating|veneer|felt|foam|rubber|weatherproof|waterproof|insulated)\b/i]
];
const TOPIC_ORDER = ['Power and electrical', 'Capacity and output', 'Size', 'Weight and load', 'Materials and protection', 'Controls and connectivity', 'Features', 'Supply and documents'];
const topicOf = spec => (SPEC_TOPICS.find(([, pattern]) => pattern.test(spec)) || ['Features'])[0];
const cmp = {qty: 1, only: false};
function toggleCompare(p, on) {
  if (on && !compare.includes(p.id)) {
    if (compare.length >= COMPARE_MAX) {
      toast(`You can compare up to ${COMPARE_MAX} products. Remove one first.`, {label: 'Open comparison', run: openCompare});
      return paintCompare();
    }
    compare.push(p.id);
    say(`${p.name} added to compare. ${compare.length} of ${COMPARE_MAX}.`);
  } else if (!on) compare = compare.filter(id => id !== p.id);
  paintCompare();
}
function paintCompare() {
  const n = compare.length;
  $('tray').hidden = !n;
  document.body.classList.toggle('has-tray', n > 0);
  $('trayItems').innerHTML = compare.map(id => products[id]).map(p => `<li><img src="${escapeHTML(p.gallery[0].src)}" alt=""><button type="button" data-uncompare="${p.id}" aria-label="Remove ${escapeHTML(p.name)} from compare">×</button></li>`).join('');
  $('trayText').textContent = n === 1 ? 'Add another product to compare' : `${n} of ${COMPARE_MAX} products to compare`;
  for (const box of document.querySelectorAll('[data-compare]')) box.checked = compare.includes(+box.dataset.compare);
  try { localStorage.setItem(compareKey, JSON.stringify(compare.map(id => products[id].sku))); } catch {}
}
function compareRows(items) {
  const rows = [];
  const row = (label, cells, keys = cells) => rows.push({label, cells, same: items.length > 1 && keys.every(k => k === keys[0])});
  const priced = items.map(p => p.cents).filter(Boolean), low = Math.min(...priced), spread = priced.length > 1 && Math.max(...priced) > low;
  row('Est. unit price', items.map(p => `<b class="cmp-price">${price(p)}</b>` + (!spread || !p.cents ? '' : p.cents === low ? '<small class="best">Lowest estimate</small>'
    : `<small>${money(p.cents - low)} more (${Math.round((p.cents / low - 1) * 100) || '<1'}%)</small>`)), items.map(p => p.cents));
  if (cmp.qty > 1) row(`Est. total for ${cmp.qty.toLocaleString('en-AU')}`, items.map(p => `<b class="cmp-price">${lineTotal(p, cmp.qty)}</b>`));
  row('Code', items.map(p => `<code>${escapeHTML(displaySku(p))}</code>`));
  row('Division', items.map(p => escapeHTML(p.category)));
  for (const topic of TOPIC_ORDER) {
    const cells = items.map(p => p.specs.filter(s => topicOf(s) === topic));
    if (!cells.some(list => list.length)) continue;
    row(topic, cells.map(list => list.length ? `<ul>${list.map(s => `<li>${escapeHTML(s)}</li>`).join('')}</ul>` : '<span class="none">Not listed</span>'));
  }
  return rows;
}
function compareHTML() {
  const items = compare.map(id => products[id]);
  if (!items.length) return `<p class="panel-lead">Nothing to compare yet. Tick Compare on any product, then open it here.</p><div class="actions"><button type="button" class="btn-quiet" id="browse">Browse the catalogue</button></div>`;
  const last = items[items.length - 1];
  const options = products.filter(p => p.division_slug === last.division_slug && !compare.includes(p.id)).sort((a, b) => a.name.localeCompare(b.name, 'en'));
  return `<div class="cmp-bar"><label>Quantity<input type="number" id="cmpQty" min="1" max="999999" value="${cmp.qty}" inputmode="numeric"></label>
  ${items.length < COMPARE_MAX && options.length ? `<label class="cmp-pick">Add from ${escapeHTML(last.category)}<select id="cmpAdd"><option value="">Choose a product</option>${options.map(p => `<option value="${p.id}">${escapeHTML(p.name)}</option>`).join('')}</select></label>` : ''}
  ${items.length > 1 ? `<label class="cmp"><input type="checkbox" id="cmpOnly"${cmp.only ? ' checked' : ''}>Only show differences</label>` : ''}</div>
  <div class="cmp-scroll" tabindex="0" role="region" aria-label="Product comparison">${compareTable(items)}</div>
  <p class="fine">Estimated unit prices in AUD, confirmed on your quote. ${SHIP_NOTE}. No GST added. Specifications are shown as listed.</p>`;
}
function compareTable(items) {
  const rows = compareRows(items), shownRows = cmp.only ? rows.filter(r => !r.same) : rows;
  return `<table class="cmp-table" style="--n:${items.length}">
  <thead><tr><td></td>${items.map(p => `<th scope="col"><img src="${escapeHTML(p.gallery[0].src)}" alt=""><button type="button" class="linkish" data-cmp-open="${p.id}">${escapeHTML(p.name)}</button><button type="button" class="btn-text" data-uncompare="${p.id}">Remove<span class="sr-only"> ${escapeHTML(p.name)}</span></button></th>`).join('')}</tr></thead>
  <tbody>${shownRows.map(r => `<tr${r.same ? ' class="same"' : ''}><th scope="row">${r.label}</th>${r.cells.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody>
  <tfoot><tr><td></td>${items.map(p => `<td><button type="button" class="primary" data-cmp-add="${p.id}">Add ${cmp.qty > 1 ? cmp.qty.toLocaleString('en-AU') + ' ' : ''}to quote<span class="sr-only">: ${escapeHTML(p.name)}</span></button></td>`).join('')}</tr></tfoot></table>`;
}
function openCompare() {
  openPanel('Compare products', compareHTML(), 'compare');
}
function renderCompare(focusId) {
  const scroll = $('content').querySelector('.cmp-scroll'), left = scroll?.scrollLeft || 0, top = scroll?.scrollTop || 0;
  $('content').innerHTML = compareHTML();
  $('content').querySelector('.cmp-scroll')?.scrollTo(left, top);
  ($(focusId) || $('content').querySelector('[data-uncompare]') || $('close')).focus();
}
function add(p, q) {
  cart.set(p, quantity((cart.get(p) || 0) + q));
  sync();
  if ($('panel').open && $('panel').className === 'drawer') {
    $('heading').textContent = 'Trade quote cart';
    $('content').innerHTML = drawerHTML(lines());
    $('request').hidden = true;
    return;
  }
  const name = p.name.length > 72 ? p.name.slice(0, 69) + '…' : p.name;
  toast(`Added ${q.toLocaleString('en-AU')} × ${name}`, VIEW_CART);
}
function sync() {
  const rows = lines(), units = rows.reduce((sum, row) => sum + row.q, 0);
  $('count').textContent = units;
  $('estimate').textContent = rows.length ? `Est. ${total(rows)} — ${SHIP_NOTE}` : `Est. A$0.00 — ${SHIP_NOTE}`;
  $('cart').setAttribute('aria-label', `Trade Quote Cart, ${plural(units, 'unit')}, estimated ${rows.length ? total(rows) : 'A$0.00'}. ${SHIP_NOTE}`);
  for (const p of packs.keys()) if (!cart.has(p)) packs.delete(p);
  try { localStorage.setItem(key, JSON.stringify(rows.map(({p, q}) => packs.has(p) ? [p.sku, q, packs.get(p)] : [p.sku, q]))); } catch {}
}
const cartCode = p => `${escapeHTML(displaySku(p))} · ${escapeHTML(p.category)}`;
function drawerHTML(rows) {
  if (!rows.length) {
    return `<p class="panel-lead">Your quote cart is empty. Add products from the catalogue, or paste codes with Quick Order.</p>
    <div class="actions"><button type="button" class="primary" id="browse">Browse the catalogue</button><button type="button" class="btn-quiet" id="emptyPad">Quick Order by SKU</button>${cleared ? '<button type="button" class="btn-text" id="restore">Undo clear cart</button>' : ''}</div>`;
  }
  return rows.map(({p, q}) => `<section class="line" data-id="${p.id}"><img src="${escapeHTML(p.gallery[0].src)}" alt="">
  <div class="l-name"><strong>${escapeHTML(p.name)}</strong><small>${cartCode(p)}</small><small><span class="l-each">${price(p, q)}</span> each</small></div>
  <button type="button" class="btn-text" data-remove aria-label="Remove ${escapeHTML(p.name)}">Remove</button>
  <div class="l-qty"><div class="stepper"><button type="button" data-step="-1" aria-label="Decrease quantity">−</button><input aria-label="Quantity for ${escapeHTML(p.name)}" type="number" min="1" max="999999" value="${q}" inputmode="numeric"><button type="button" data-step="1" aria-label="Increase quantity">+</button></div>
  <div class="l-sets" role="group" aria-label="Set quantity">${presets.map(n => `<button type="button" data-set="${n}">${n}</button>`).join('')}</div></div>
  <div class="l-foot"><small class="l-pack">${packText(q, packs.get(p))}</small><p><strong class="l-sum">${lineTotal(p, q)}</strong><small class="ship-note">${SHIP_NOTE}</small></p></div></section>`).join('')
  + `<div class="cart-foot"><div class="row"><b>Estimated subtotal</b><button type="button" class="btn-text" id="clear">Clear cart</button></div>
  <div class="price" id="subtotal">${total(rows)}<small>Confirmed on your quote. No GST added.</small><small class="ship-note">${SHIP_NOTE}</small></div>
  <button type="button" class="primary" id="formal">Request a written quote</button>
  <div class="cart-more"><button type="button" class="btn-quiet" id="cartSheet">Print or save as PDF</button><button type="button" class="btn-quiet" id="cartCsv">Download spreadsheet</button></div>
  <p class="fine">Pallet, container and repeat-supply rates are confirmed in writing. Nothing is charged now.</p></div>`;
}
function drawer() {
  openPanel('Trade quote cart', drawerHTML(lines()), 'drawer');
}
function updateLine(el) {
  const line = el.closest('.line');
  if (!line) return;
  const p = products[line.dataset.id];
  if (!p) return;
  if (el.hasAttribute('data-remove')) cart.delete(p);
  else {
    const q = quantity(el.dataset.set ?? (el.dataset.step ? (cart.get(p) || 1) + Number(el.dataset.step) : el.value));
    cart.set(p, q);
    line.querySelector('input').value = q;
    line.querySelector('.l-sum').textContent = lineTotal(p, q);
    line.querySelector('.l-each').textContent = price(p, q);
    line.querySelector('.l-pack').textContent = packText(q, packs.get(p));
  }
  sync();
  if (!cart.size) return drawer();
  if (!cart.has(p)) {
    // Keep keyboard focus in the cart after its button disappears.
    const next = line.nextElementSibling?.matches('.line') ? line.nextElementSibling : line.previousElementSibling;
    line.remove();
    (next?.querySelector('[data-remove]') || $('close')).focus();
  }
  const sub = $('subtotal');
  if (sub?.firstChild) sub.firstChild.nodeValue = total(lines());
}
function loadAccount() {
  try { return JSON.parse(localStorage.getItem(accountKey) || 'null'); } catch { return null; }
}
function readAccountFields() {
  const f = $('request').elements;
  return {
    company: f.company.value.trim(),
    tax: f.tax.value.trim(),
    contact: f.contact.value.trim(),
    email: f.email.value.trim(),
    phone: f.phone.value.trim(),
    delivery: f.delivery.value.trim(),
    ordertype: f.ordertype.value
  };
}
function prefillEnquiry(account = loadAccount()) {
  if (!account) return;
  const form = $('enqForm');
  const map = {name: account.contact, company: account.company, email: account.email, phone: account.phone};
  for (const [name, value] of Object.entries(map)) {
    if (value && form.elements[name] && !form.elements[name].value.trim()) form.elements[name].value = value;
  }
}
function fillRequest() {
  const account = loadAccount();
  if (!account) return;
  const f = $('request').elements;
  for (const name of ['company', 'tax', 'contact', 'email', 'phone', 'delivery', 'ordertype']) {
    if (f[name] && !String(f[name].value).trim() && account[name]) f[name].value = account[name];
  }
}
function renderAccountStatus() {
  const account = loadAccount();
  const el = $('accountStatus');
  if (!el) return;
  if (!account?.company) {
    el.hidden = true;
    if ($('accountOpen')) $('accountOpen').textContent = 'Register a Trade Account';
    return;
  }
  el.hidden = false;
  el.textContent = `${account.company} is saved on this computer. Quote and enquiry forms will use these details.`;
  $('accountOpen').textContent = 'Update trade account';
}
function saveAccountChoice() {
  if ($('request').elements.remember.checked) {
    const account = readAccountFields();
    try { localStorage.setItem(accountKey, JSON.stringify(account)); } catch {}
    prefillEnquiry(account);
  } else {
    try { localStorage.removeItem(accountKey); } catch {}
  }
  renderAccountStatus();
}
// Same items on the same day give the same reference, so a printed sheet can be matched to its email.
function quoteRef(rows) {
  let hash = 2166136261;
  for (const ch of rows.map(({p, q}) => `${p.sku}*${q}`).sort().join('|')) hash = Math.imul(hash ^ ch.codePointAt(0), 16777619);
  const now = new Date(), two = n => String(n).padStart(2, '0');
  return `CEL-${now.getFullYear()}${two(now.getMonth() + 1)}${two(now.getDate())}-${(hash >>> 0).toString(36).toUpperCase().padStart(7, '0').slice(-5)}`;
}
const qtyText = (p, q) => q + (packText(q, packs.get(p)) ? ` (${packText(q, packs.get(p))})` : '');
function summary() {
  const f = $('request').elements;
  const pairs = [
    ['Company', f.company.value],
    ['ABN / Tax ID', f.tax.value],
    ['Contact', f.contact.value],
    ['Email', f.email.value],
    ['Phone', f.phone.value],
    ['Delivery', f.delivery.value],
    ['Order type', f.ordertype.value],
    ['Required by', f.needed.value],
    ['Notes', f.notes.value]
  ].filter(([, value]) => String(value).trim()).map(([label, value]) => `${label}: ${String(value).trim()}`);
  const intro = quoteKind === 'account'
    ? 'Please register this business as a CELION trade account.'
    : quoteKind === 'drink'
      ? interest
      : quoteKind === 'industry'
        ? `Please quote the full ${quoteIndustry.name} range (${quoteIndustry.count} products).`
        : 'Please provide a CELION trade quote.';
  const itemLines = order.length ? [
    `Reference: ${quoteRef(order)}`,
    `Estimated subtotal: ${total(order)} — ${SHIP_NOTE}`,
    `Code | Product | Division | Quantity | Estimated unit price (${SHIP_NOTE})`,
    ...order.map(({p, q}) => [displaySku(p), p.name, p.category, qtyText(p, q), `${price(p, q)} (${SHIP_NOTE})`].join(' | '))
  ] : [];
  return [intro, '', ...pairs, '', ...itemLines, LEGAL].join('\r\n');
}
function subjectLine() {
  const company = $('request').elements.company.value.trim();
  const base = quoteKind === 'account'
    ? 'CELION | Trade account registration'
    : quoteKind === 'drink'
      ? interest
      : quoteKind === 'industry'
        ? `CELION | ${quoteIndustry.name} stockist quote`
        : 'CELION | Trade quote';
  return company ? `${base} — ${company}` : base;
}
function emailLink(body) {
  return `mailto:${SALES}?subject=${encodeURIComponent(subjectLine())}&body=${encodeURIComponent(body)}`;
}
function refresh() {
  clearTimeout(timer);
  $('copy').textContent = 'Copy summary';
  $('manual').hidden = true;
  $('csv').hidden = $('formSheet').hidden = !order.length;
  const send = $('sendQuote');
  if (send) send.textContent = quoteKind === 'account' ? 'Email account request' : quoteKind === 'drink' ? 'Email Expression of Interest' : 'Email quote request';
  $('notice').textContent = emailLink(summary()).length > 1800
    ? `This request is long, so we copy the summary for you to paste into the email to ${SALES}.`
    : 'This opens your email app so you can review the request before it sends.';
}
function quote(rows, isDrink = false, industry = null, kind) {
  const notes = $('request').elements.notes;
  drafts.set(quoteKey, notes.value);
  accountMode = kind === 'account';
  quoteKind = accountMode ? 'account' : industry ? 'industry' : isDrink ? 'drink' : 'trade';
  $('request').elements.delivery.parentElement.firstChild.nodeValue = quoteKind === 'drink' ? 'Sales Region' : 'Delivery Suburb, Postcode & Country';
  quoteIndustry = industry;
  quoteKey = accountMode ? 'account' : industry?.id || (isDrink ? 'drink' : 'trade');
  const initial = quoteKind === 'account'
    ? 'Please register this business as a CELION trade account for repeat quotes and stockist pricing.'
    : quoteKind === 'drink'
      ? interest
      : quoteKind === 'industry'
        ? `Full ${industry.name} range.${industry.drink ? '\nCELION Drink pre-launch: please include distributor details.' : ''}`
        : '';
  notes.value = drafts.get(quoteKey) || initial;
  order = rows;
  fillRequest();
  const lead = quoteKind === 'account'
    ? '<p class="panel-lead">Register your business for repeat quotes and stockist pricing. We reply by email. Nothing is charged now.</p>'
    : quoteKind === 'drink'
      ? '<p class="panel-lead">Register for CELION Drink distribution. Add your sales region and expected volumes in Notes. No stock is on hand yet, and no health claims are made.</p>'
      : quoteKind === 'industry'
        ? `<p class="panel-lead">Ask for stockist pricing across ${industry.count} products in ${industry.group.length} divisions. Add your delivery location and expected volumes in Notes.</p>`
        : rows.length
          ? `<div class="items"><table><thead><tr><th>Code</th><th>Product</th><th>Qty</th><th>Est. unit (excl. shipping)</th></tr></thead><tbody>
            ${rows.map(({p, q}) => `<tr><td>${escapeHTML(displaySku(p))}</td><td>${escapeHTML(p.name)}</td><td>${escapeHTML(qtyText(p, q))}</td><td>${price(p, q)}<small class="ship-note">${SHIP_NOTE}</small></td></tr>`).join('')}
            </tbody></table></div><p class="panel-lead">Estimated subtotal ${total(rows)} — ${SHIP_NOTE}. Confirmed on your written quote. No GST added.</p>`
          : '<p class="panel-lead">Tell us the products and quantities you need in Notes. Pallet and container rates are confirmed on the quote.</p>';
  const title = quoteKind === 'account' ? 'Trade account' : quoteKind === 'drink' ? 'Distributor interest' : quoteKind === 'industry' ? 'Stockist quote' : 'Trade quote';
  openPanel(title, lead, 'quote');
  $('manual').hidden = true;
  refresh();
}
function csvCell(value) {
  let cell = String(value ?? '');
  if (/^[=+\-@]/.test(cell)) cell = "'" + cell;
  return /[",\r\n]/.test(cell) ? `"${cell.replace(/"/g, '""')}"` : cell;
}
function downloadCsv(rows = order) {
  const packed = rows.some(({p, q}) => packText(q, packs.get(p)));
  const header = ['Code', 'Product', 'Division', 'Quantity', 'Est unit AUD (excl. shipping)', 'Shipping', 'Est line AUD (excl. shipping)', ...(packed ? ['Pack size given by buyer'] : [])];
  const body = rows.map(({p, q}) => [
    displaySku(p), p.name, p.category, q,
    p.cents ? (unitCents(p, q) / 100).toFixed(2) : '',
    SHIP_NOTE,
    p.cents ? (lineCents(p, q) / 100).toFixed(2) : '',
    ...(packed ? [packText(q, packs.get(p))] : [])
  ].map(csvCell).join(','));
  // The byte-order mark makes Excel read ×, — and ² correctly.
  const blob = new Blob(['\ufeff' + [header.join(','), ...body].join('\r\n')], {type:'text/csv;charset=utf-8'});
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = 'celion-trade-quote.csv';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}
function sheetHTML(rows) {
  const f = $('request').elements, value = name => f[name].value.trim();
  const needed = value('needed') ? new Date(value('needed') + 'T00:00').toLocaleDateString('en-AU', {dateStyle: 'long'}) : '';
  const field = (label, text) => `<div><dt>${label}</dt><dd>${escapeHTML(text) || '<span class="rule"></span>'}</dd></div>`;
  // Page margin boxes put the reference and page number on every sheet in browsers that support them.
  return `<style>@page{@bottom-left{content:"CELION quote sheet ${quoteRef(rows)}";font:8pt Barlow,sans-serif;color:#516175}@bottom-right{content:"Page " counter(page) " of " counter(pages);font:8pt Barlow,sans-serif;color:#516175}}</style>
  <header class="sh-head"><div class="sh-brand"><svg viewBox="0 0 40 44" fill="currentColor" aria-hidden="true"><path d="M20 0 39 11 31 16 20 10 9 16v12l11 6 11-6 8 5-19 11L1 33V11Z"/><path d="m20 15 12 7-12 7-6-4v-6Z"/></svg><p><b>CELION</b>Global B2B Wholesale</p></div>
  <div class="sh-title"><h1>Commercial Quote Sheet</h1><p>Reference <b>${quoteRef(rows)}</b></p><p>Date <b>${new Date().toLocaleDateString('en-AU', {dateStyle: 'long'})}</b></p></div></header>
  <div class="sh-parties"><section><h2>Supplier</h2><p><b>Every Voice Pty Ltd</b><br>CELION is a registered business name of Every Voice Pty Ltd<br>ABN 37 696 098 218 · ACN 696 098 218<br>Brisbane, QLD, Australia<br>${SALES} · celionsupply.com</p></section>
  <section><h2>Prepared for</h2><dl>${field('Company', value('company'))}${field('ABN / Tax ID', value('tax'))}${field('Contact', [value('contact'), value('email'), value('phone')].filter(Boolean).join('\n'))}${field('Delivery to', value('delivery'))}${needed ? field('Required by', needed) : ''}${value('ordertype') ? field('Order type', value('ordertype')) : ''}</dl></section></div>
  <table><thead><tr><th>Item</th><th>Code</th><th>Description</th><th>Qty</th><th>Est. unit (AUD)</th><th>Est. total (AUD)</th></tr></thead>
  <tbody>${rows.map(({p, q}, i) => `<tr><td>${i + 1}</td><td>${escapeHTML(displaySku(p))}</td><td><b>${escapeHTML(p.name)}</b><small>${escapeHTML(p.category)}${packText(q, packs.get(p)) ? ` · ${escapeHTML(packText(q, packs.get(p)))}, pack size given by buyer` : ''}</small></td><td>${q.toLocaleString('en-AU')}</td><td>${price(p, q)}</td><td>${lineTotal(p, q)}</td></tr>`).join('')}</tbody></table>
  <dl class="sh-totals"><div><dt>Shipping</dt><dd>Excluded. AU freight quoted per order</dd></div><div><dt>GST</dt><dd>No GST added</dd></div><div class="sum"><dt>Estimated total (excludes shipping)</dt><dd>${total(rows)}</dd></div></dl>
  ${value('notes') ? `<section class="sh-notes"><h2>Buyer notes</h2><p>${escapeHTML(value('notes'))}</p></section>` : ''}
  <section class="sh-terms"><h2>Terms</h2><ol><li>Prices are estimates in Australian dollars until CELION confirms them on a written quote.</li><li>${SHIP_NOTE}.</li><li>Stock, lead time, and any volume, pallet or container rate are confirmed in writing before you pay.</li><li>Every Voice Pty Ltd issues ABN invoices, not GST tax invoices, until it is registered for GST. No GST is added.</li><li>Payment of an approved invoice is through Stripe.</li></ol></section>
  <dl class="sh-sign">${['Approved by', 'Purchase order no.', 'Date'].map(label => `<div><dd><span class="rule"></span></dd><dt>${label}</dt></div>`).join('')}</dl>
  <p class="sh-send">To confirm this quote, email it to ${SALES} with the reference above.</p>`;
}
const pageTitle = document.title;
function stageSheet(rows) {
  $('sheet').innerHTML = sheetHTML(rows);
  document.body.classList.add('printing');
  document.title = `CELION quote sheet ${quoteRef(rows)}`; // becomes the suggested PDF file name
}
function clearSheet() {
  document.body.classList.remove('printing');
  document.title = pageTitle;
  $('sheet').replaceChildren();
}
function printSheet(rows) {
  if (!rows.length) return;
  stageSheet(rows);
  print();
}
function parseOrderLines(text) {
  const matched = [], missed = [];
  for (const raw of String(text).split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const parts = line.match(/^(.+?)(?:\s*[x×,]\s*|\s+)(\d+)\s*$/i);
    let code = line, qty = 1;
    if (parts && parts[1].trim().length > 1) {
      code = parts[1].trim();
      qty = quantity(parts[2]);
    }
    const product = skuIndex.get(code.toLowerCase());
    if (product) matched.push({p: product, q: qty});
    else missed.push(line);
  }
  return {matched, missed};
}
function openQuickOrder() {
  if (!ready) return toast(loadFailed ? 'The catalogue did not load. Refresh the page.' : 'The catalogue is still loading.');
  openPanel('Quick Order by SKU', `<p class="panel-lead">Paste one product code per line. Add a quantity after a space or comma, for example SC-PET-24PK, 24.</p>
  <textarea id="pad" rows="8" aria-label="Product codes and quantities, one per line" placeholder="SC-PET-24PK, 24"></textarea>
  <div class="actions"><button type="button" class="primary" id="padGo">Add lines to quote cart</button></div>
  <div id="padReport" role="status"></div>`, 'pad');
}
function runPad() {
  const parsed = parseOrderLines($('pad')?.value || '');
  const merged = new Map();
  for (const {p, q} of parsed.matched) merged.set(p, (merged.get(p) || 0) + q);
  const matched = [...merged].map(([p, q]) => ({p, q}));
  for (const {p, q} of matched) cart.set(p, quantity((cart.get(p) || 0) + q));
  if (matched.length) sync();
  const ok = matched.map(({p, q}) => `<li>${escapeHTML(displaySku(p))} × ${q} — ${escapeHTML(p.name)}</li>`).join('');
  const bad = parsed.missed.map(line => `<li>${escapeHTML(line)}</li>`).join('');
  $('padReport').innerHTML = (matched.length
    ? `<p class="panel-lead">Added ${matched.length} line${matched.length > 1 ? 's' : ''} to your quote cart.</p><ul>${ok}</ul>`
    : '<p class="panel-lead">No codes matched.</p>')
    + (bad ? `<p class="pad-miss">Not found</p><ul class="pad-miss">${bad}</ul><p class="fine">Use the code printed on the product, such as SC-PET-24PK or CL-1012.</p>` : '')
    + (matched.length ? '<div class="actions"><button type="button" class="primary" id="padCart">View quote cart</button></div>' : '');
}
function openAccount() {
  if (!ready) return toast(loadFailed ? 'The catalogue did not load. Refresh the page.' : 'The catalogue is still loading.');
  quote([], false, null, 'account');
  $('request').elements.remember.checked = true;
}
function cardClick(e) {
  if (e.target.id === 'reset') {
    if ($('divFind')) $('divFind').value = '';
    apply({dept:'', industry:null, slug:'', scroll:false, clearSearch:true});
    return;
  }
  const button = e.target.closest('button');
  if (!button) return;
  const art = button.closest('article');
  if (!art) return;
  const p = products[art.dataset.id];
  if (!p) return;
  if (button.dataset.slide) return setCardSlide(art, p, +art.dataset.idx + Number(button.dataset.slide));
  if (button.dataset.slideTo !== undefined) return setCardSlide(art, p, +button.dataset.slideTo);
  if (button.dataset.action === 'division') return apply({dept: p.department, industry:null, slug: p.division_slug, scroll:true});
  if (button.dataset.action === 'quick') return quote([{p, q: quantity(art.querySelector('[data-qty]')?.value || 1)}]);
  if (button.dataset.action === 'add') return add(p, quantity(art.querySelector('[data-qty]')?.value || 1));
  openDetail(p, +art.dataset.idx || 0);
}

$('search').addEventListener('input', () => { runFilter(); renderSuggest(); });
$('search').addEventListener('keydown', e => {
  const open = !$('suggest').hidden;
  const items = open ? [...$('suggest').children] : [];
  if (e.key === 'ArrowDown' && items.length) {
    e.preventDefault();
    sugIndex = (sugIndex + 1) % items.length;
    paintSug();
  } else if (e.key === 'ArrowUp' && items.length) {
    e.preventDefault();
    sugIndex = (sugIndex - 1 + items.length) % items.length;
    paintSug();
  } else if (e.key === 'Enter') {
    e.preventDefault();
    if (open && sugIndex >= 0) chooseSuggest(products[items[sugIndex].dataset.id]);
    else { hideSuggest(); $('catalogue').scrollIntoView({block:'start', behavior:motion()}); }
  } else if (e.key === 'Escape' && open) {
    e.preventDefault();
    hideSuggest();
  }
});
$('searchClear').onclick = () => {
  $('search').value = '';
  hideSuggest();
  runFilter();
  $('search').focus();
};
$('suggest').addEventListener('mousedown', e => e.preventDefault());
$('suggest').onclick = e => {
  const item = e.target.closest('[data-id]');
  if (item) chooseSuggest(products[item.dataset.id]);
};
$('sort').onchange = runFilter;
// Move focus to the first new product, so keyboard users carry on from there when the button goes away.
const showMore = size => {
  const first = shown;
  append(size);
  productGrid.children[first]?.querySelector('h3 button').focus({preventScroll:true});
};
$('more').onclick = () => showMore();
$('all').onclick = () => showMore(matches.length);
$('viewGrid').onclick = () => setView('grid');
$('viewList').onclick = () => setView('list');
$('deptChips').onclick = e => {
  const button = e.target.closest('button');
  if (!button) return;
  const id = button.dataset.dept || '';
  apply({dept: id && id === active && !niche ? '' : id, industry:null, slug:'', scroll:true});
};
$('deptGrid').onclick = e => {
  const card = e.target.closest('[data-dept]');
  if (!card) return;
  const id = card.dataset.dept;
  apply({dept: id === active && !division && !niche ? '' : id, industry:null, slug:'', scroll:true});
};
$('industryGrid').onclick = e => {
  const button = e.target.closest('[data-industry]');
  if (!button) return;
  const item = industries.find(entry => entry.id === button.dataset.industry);
  if (!item) return;
  if (niche?.id === item.id) apply({dept:'', industry:null, slug:'', scroll:true});
  else apply({dept:'', industry:item, slug:'', scroll:true});
};
$('allIndustries').onclick = () => apply({dept:'', industry:null, slug:'', scroll:true});
$('filters').onclick = e => {
  const pill = e.target.closest('button');
  if (!pill || pill.hidden) return;
  const slug = pill.dataset.slug || '';
  apply({dept:active, industry:niche, slug: slug && slug === division ? '' : slug, scroll:false});
};
$('divFind').addEventListener('input', applyDivFind);
$('divFind').addEventListener('keydown', e => {
  if (e.key !== 'Enter') return;
  e.preventDefault();
  const visible = [...$('filters').querySelectorAll('button')].filter(button => button.dataset.slug && !button.hidden);
  if (visible.length === 1) visible[0].click();
});
$('activeFilters').onclick = e => {
  const button = e.target.closest('[data-clear]');
  if (!button) return;
  const kind = button.dataset.clear;
  if (kind === 'all') {
    if ($('divFind')) $('divFind').value = '';
    apply({dept:'', industry:null, slug:'', scroll:false, clearSearch:true});
    return;
  }
  apply({
    dept: kind === 'dept' || kind === 'industry' ? '' : active,
    industry: kind === 'industry' ? null : niche,
    slug: kind === 'division' || kind === 'dept' || kind === 'industry' ? '' : division,
    scroll: false,
    clearSearch: kind === 'q'
  });
};
$('browseBtn').onclick = () => setBrowse($('browseMenu').hidden);
$('browseGrid').onclick = e => {
  const button = e.target.closest('[data-slug]');
  if (!button) return;
  apply({dept: button.dataset.dept || '', industry:null, slug: button.dataset.slug, scroll:true});
  setBrowse(false);
};
$('browseMenu').addEventListener('click', e => { if (e.target.closest('a')) setBrowse(false); });
document.addEventListener('click', e => {
  if (!$('browseMenu').hidden && !e.target.closest('#browseMenu') && !e.target.closest('#browseBtn')) setBrowse(false);
  if (!e.target.closest('.search')) hideSuggest();
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    if (!$('suggest').hidden) { hideSuggest(); return; }
    if (!$('browseMenu').hidden) { setBrowse(false); $('browseBtn').focus(); return; }
  }
  if (!detail || !$('panel').open || $('lightbox').open || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return;
  if (e.target.closest?.('input,select,textarea')) return;
  e.preventDefault();
  setDetailSlide(detail.i + (e.key === 'ArrowRight' ? 1 : -1));
});
document.addEventListener('input', e => { if (e.target.matches?.('[data-qty]')) updateCardTotal(e.target); });
$('heroBrowse').addEventListener('click', () => {
  if ($('divFind')) $('divFind').value = '';
  apply({dept:'', industry:null, slug:'', scroll:false, clearSearch:true});
});
$('drinkDivisions').onclick = () => apply({dept:'beverages', industry:null, slug:'', scroll:true});
$('close').onclick = () => $('panel').close();
$('panel').onclose = () => { if (!$('panel').open) detail = calc = null; };
$('panel').onclick = e => {
  if (e.target !== $('panel')) return;
  const rect = e.target.getBoundingClientRect();
  if (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom) $('panel').close();
};
productGrid.onclick = cardClick;
$('featuredGrid').onclick = cardClick;
$('cart').onclick = () => { if (ready) drawer(); };
$('content').oninput = e => {
  if (calc && e.target.closest('#calc')) return readCalc(e.target);
  // Repaint while typing, not on blur, so the click that follows still lands on its button.
  if (e.target.id !== 'cmpQty') return;
  cmp.qty = quantity(e.target.value);
  $('content').querySelector('.cmp-scroll').innerHTML = compareTable(compare.map(id => products[id]));
};
$('content').onsubmit = e => { e.preventDefault(); if (calc) submitCalc(); };
$('content').onchange = e => {
  const el = e.target;
  if (el.id === 'units' && calc) { el.value = calc.n; return; }
  if (el.id === 'perPallet' && calc) { el.value = calc.per || ''; return; }
  if (el.id === 'perLoad' && calc) { el.value = calc.load[calc.tier]; return; }
  if (el.id === 'cmpAdd') { if (el.value) toggleCompare(products[el.value], true); return renderCompare('cmpAdd'); }
  if (el.id === 'cmpOnly') { cmp.only = el.checked; return renderCompare('cmpOnly'); }
  if (el.id === 'cmpQty') { el.value = cmp.qty; return; }
  updateLine(el);
};
$('content').onclick = e => {
  const button = e.target.closest('button');
  if (!button) return;
  if (button.dataset.action === 'division' && detail?.p) {
    const p = detail.p;
    $('panel').close();
    apply({dept: p.department, industry:null, slug: p.division_slug, scroll:true});
    return;
  }
  if (button.dataset.vslide) return setDetailSlide(detail.i + Number(button.dataset.vslide));
  if (button.dataset.vthumb !== undefined) return setDetailSlide(+button.dataset.vthumb);
  if (button.dataset.preset && $('units')) { $('units').value = button.dataset.preset; return readCalc($('units')); }
  if (button.id === 'vopen') return openLightbox(detail.p, detail.i);
  if (button.id === 'oneQuote') return quote([{p: calc.p, q: quantity((tierUnits(calc.tier) || 1) * calc.n)}]);
  if (button.dataset.cmpOpen) return openDetail(products[button.dataset.cmpOpen]);
  if (button.dataset.cmpAdd) return add(products[button.dataset.cmpAdd], cmp.qty);
  if (button.dataset.uncompare) { toggleCompare(products[button.dataset.uncompare], false); return renderCompare(); }
  if (button.id === 'formal') return quote(lines());
  if (button.id === 'cartSheet') return printSheet(lines());
  if (button.id === 'cartCsv') return downloadCsv(lines());
  if (button.id === 'clear') { cleared = {rows: lines(), packs: new Map(packs)}; cart.clear(); sync(); return drawer(); }
  if (button.id === 'restore') {
    for (const {p, q} of cleared.rows) cart.set(p, q);
    for (const [p, pack] of cleared.packs) packs.set(p, pack);
    cleared = null;
    sync();
    return drawer();
  }
  if (button.id === 'browse') { $('panel').close(); $('catalogue').scrollIntoView({block:'start', behavior:motion()}); return; }
  if (button.id === 'emptyPad') return openQuickOrder();
  if (button.id === 'padGo') return runPad();
  if (button.id === 'padCart') return drawer();
  if (button.id === 'include') return;
  updateLine(button);
};
$('bulk').onclick = () => quote(lines());
$('catQuote').onclick = () => quote(lines());
$('drinkRfq').onclick = $('drinkBannerRfq').onclick = () => quote([], true);
$('nicheRfq').onclick = () => quote([], false, niche);
for (const id of ['padOpen', 'padOpen2', 'padOpen3']) $(id).onclick = openQuickOrder;
$('accountOpen').onclick = openAccount;
document.body.addEventListener('click', e => {
  const button = e.target.closest('[data-open]');
  if (!button) return;
  const kind = button.dataset.open;
  if (!ready) return toast(loadFailed ? 'The catalogue did not load. Refresh the page.' : 'The catalogue is still loading.');
  if (kind === 'pad') openQuickOrder();
  else if (kind === 'account') openAccount();
  else if (kind === 'quote') quote(lines());
});

// Hero section drawing: plain clicks filter the catalogue here, anything else follows the storefront link.
document.querySelector('.site').addEventListener('click', e => {
  const space = e.target.closest('a[data-slug]');
  if (!space || !ready || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  const slug = space.dataset.slug;
  if ($('divFind')) $('divFind').value = '';
  apply({dept: departmentOf(slug), industry:null, slug, scroll:true, clearSearch:true});
});

document.addEventListener('change', e => {
  if (e.target.matches?.('[data-compare]')) toggleCompare(products[e.target.dataset.compare], e.target.checked);
});
$('trayGo').onclick = openCompare;
$('trayClear').onclick = () => { compare = []; paintCompare(); say('Comparison cleared.'); };
$('trayItems').onclick = e => {
  const button = e.target.closest('[data-uncompare]');
  if (!button) return;
  toggleCompare(products[button.dataset.uncompare], false);
  if (compare.length) $('trayGo').focus();
};

$('lbClose').onclick = () => $('lightbox').close();
$('lightbox').onclose = () => {
  if (lb && detail?.p === lb.p) setDetailSlide(lb.i);
  lb = null;
  $('lbTrack').replaceChildren();
};
$('lbPrev').onclick = () => showSlide(lb.i - 1);
$('lbNext').onclick = () => showSlide(lb.i + 1);
$('lbZoom').onclick = () => setZoom(!lb.zoom);
$('lbThumbs').onclick = e => {
  const thumb = e.target.closest('[data-lb]');
  if (thumb) showSlide(+thumb.dataset.lb);
};
$('lightbox').addEventListener('keydown', e => {
  const step = {ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1]}[e.key];
  if (!step || !lb) return;
  e.preventDefault();
  if (lb.zoom) panTo(lb.x + step[0] * 12, lb.y + step[1] * 12);
  else if (step[0]) showSlide(lb.i + step[0]);
});
$('lbTrack').addEventListener('scroll', () => {
  if (!lb) return;
  const i = Math.round($('lbTrack').scrollLeft / $('lbTrack').clientWidth);
  if (lb.goal !== null) { if (i === lb.goal) lb.goal = null; return; }
  if (i !== lb.i && lb.p.gallery[i]) { lb.i = i; paintLightbox(); }
}, {passive:true});
$('lbTrack').addEventListener('click', e => {
  if (e.target.tagName === 'IMG') setZoom(!lb.zoom, ...lbPoint(e));
  else $('lightbox').close();
});
$('lbTrack').addEventListener('pointerdown', e => { if (lb) lb.last = [e.clientX, e.clientY]; });
$('lbTrack').addEventListener('pointermove', e => {
  if (!lb?.zoom) return;
  if (e.pointerType === 'mouse') return panTo(...lbPoint(e));
  const [x, y] = lb.last || [e.clientX, e.clientY];
  panTo(lb.x - (e.clientX - x) / $('lbTrack').clientWidth * 110, lb.y - (e.clientY - y) / $('lbTrack').clientHeight * 110);
  lb.last = [e.clientX, e.clientY];
});
addEventListener('resize', () => { if (lb) showSlide(lb.i, true); });

$('formSheet').onclick = () => printSheet(order);
// Ctrl+P from the cart or quote form prints the quote sheet instead of the page behind it.
addEventListener('beforeprint', () => {
  if (document.body.classList.contains('printing') || !$('panel').open) return;
  const mode = $('panel').className, rows = mode === 'drawer' ? lines() : mode === 'quote' ? order : [];
  if (rows.length) stageSheet(rows);
});
addEventListener('afterprint', clearSheet);
$('request').oninput = refresh;
$('request').onsubmit = async e => {
  e.preventDefault();
  saveAccountChoice();
  const link = emailLink(summary());
  if (link.length <= 1800) { location.href = link; return; }
  // Too long for an email link: copy the summary first, because the email asks the buyer to paste it.
  if (!await copySummary()) return;
  $('notice').textContent = 'Summary copied. Paste it into the email that opens, then send.';
  location.href = emailLink('CELION trade request. Paste the copied summary into this email before sending.');
};
async function copySummary() {
  const value = summary();
  try { await navigator.clipboard.writeText(value); }
  catch {
    $('manual').hidden = false;
    $('manual').value = value;
    $('manual').select();
    if (!document.execCommand?.('copy')) {
      $('notice').textContent = `Copy the selected summary below and email it to ${SALES}.`;
      return false;
    }
    $('manual').hidden = true;
  }
  $('copy').textContent = 'Copied';
  clearTimeout(timer);
  return true;
}
$('copy').onclick = async () => { if (await copySummary()) timer = setTimeout(refresh, 2500); };
$('csv').onclick = () => downloadCsv();
document.querySelector('.rail-btns')?.addEventListener('click', e => {
  const button = e.target.closest('[data-rail]');
  if (!button) return;
  $('featuredGrid').scrollBy({left: $('featuredGrid').clientWidth * 0.85 * Number(button.dataset.rail), behavior:motion()});
});
addEventListener('resize', measureHeader);
document.fonts?.ready?.then(measureHeader);
try { if (localStorage.getItem(viewKey) === 'list') setView('list'); } catch {}
measureHeader();
fillRequest();
if (loadAccount()) $('request').elements.remember.checked = true;
renderAccountStatus();
prefillEnquiry();

async function load() {
  const get = async file => {
    const response = await fetch('/data/' + file + '.json');
    if (!response.ok) throw Error(file);
    return response.json();
  };
  // Division names also sit on every product, so a missing category list is not fatal.
  const [data, categories] = await Promise.all([get('products'), get('categories').catch(() => [])]);
  const names = new Map(categories.map(c => [c.slug, c.name]));
  const counts = new Map();
  for (const p of data) {
    const slug = p.division_slug;
    if (!names.has(slug)) names.set(slug, p.category || slug || 'Other');
    counts.set(slug, (counts.get(slug) || 0) + 1);
  }
  divisions = Array.from(names, ([slug, name]) => ({slug, name, department: departmentOf(slug), count: counts.get(slug) || 0}));
  $('productCount').textContent = data.length;
  $('divisionCount').textContent = divisions.length;
  $('deptCount').textContent = deptList().length;
  $('industryCount').textContent = industries.length;
  $('storeCount').textContent = divisions.length;
  if ($('year')) $('year').textContent = new Date().getFullYear();
  products = data.map((p, id) => {
    const item = {...p, id, department: departmentOf(p.division_slug), specs: p.specs || [], cents: Math.round(p.price_num * 100) || 0};
    item.search = [p.sku, displaySku(item), p.name, p.category, names.get(p.division_slug), p.division_slug, p.division_full_name, p.blurb, p.supply_type, ...(p.specs || [])].join(' ').toLowerCase();
    item.gallery = galleryOf(item);
    item.tier = item.featured ? 0 : (item.gallery.length > 1 && !item.photocap) ? 1 : /best seller/i.test(item.badge || '') ? 2 : 3;
    item.featured_rank = item.featured ? Number(item.featured_rank) || 99 : 99;
    return item;
  });
  skuIndex.clear();
  for (const p of products) skuIndex.set(String(p.sku).toLowerCase(), p);
  for (const p of products) {
    const code = displaySku(p).toLowerCase();
    if (!skuIndex.has(code)) skuIndex.set(code, p);
  }
  const flagship = products.filter(p => p.featured).sort((a, b) => a.featured_rank - b.featured_rank);
  $('featuredGrid').innerHTML = flagship.map(card).join('');
  $('best-sellers').hidden = !flagship.length;
  renderHub();
  renderIndustries();
  renderBrowse();
  renderDeptChips();
  try {
    const bySku = new Map(products.map(p => [p.sku, p]));
    for (const [sku, q, pack] of JSON.parse(localStorage.getItem(key) || '[]')) {
      const p = bySku.get(sku);
      if (!p) continue;
      cart.set(p, quantity(q));
      if (pack?.per > 0) packs.set(p, {per: quantity(pack.per), ...(tierById(pack.box).load && pack.load > 0 ? {box: pack.box, load: quantity(pack.load)} : {})});
    }
    compare = JSON.parse(localStorage.getItem(compareKey) || '[]').map(sku => bySku.get(sku)?.id).filter(id => id !== undefined).slice(0, COMPARE_MAX);
  } catch {}
  sync();
  paintCompare();
  for (const space of document.querySelectorAll('.site a[data-slug]')) {
    const found = divisions.find(d => d.slug === space.dataset.slug);
    if (!found) continue;
    space.querySelector('tspan').textContent = found.count;
    space.setAttribute('aria-label', space.getAttribute('aria-label').replace(/\d+(?= products)/, found.count));
  }
  for (const id of ['cart', 'bulk', 'padOpen', 'padOpen2', 'padOpen3', 'accountOpen', 'catQuote']) {
    if ($(id)) $(id).disabled = false;
  }
  const params = new URLSearchParams(location.search);
  const skuQuery = params.get('sku');
  const askedQ = params.get('q') || '';
  if (askedQ && !$('search').value.trim()) $('search').value = askedQ;
  const askedDiv = params.get('division') || '';
  const askedDept = params.get('dept') || '';
  const askedIndustry = params.get('industry') || '';
  const validDiv = divisions.some(d => d.slug === askedDiv) ? askedDiv : '';
  const industry = !validDiv ? industries.find(item => item.id === askedIndustry) || null : null;
  let dept = '';
  if (validDiv) dept = departmentOf(validDiv);
  else if (!industry && (departments.some(item => item[0] === askedDept) || askedDept === 'Other')) dept = askedDept;
  apply({
    dept,
    industry,
    slug: validDiv,
    scroll: Boolean((askedQ || validDiv || dept || industry) && !skuQuery && !location.hash),
    clearSearch: false
  });
  ready = true;
  if (skuQuery) {
    const found = skuIndex.get(skuQuery.toLowerCase());
    if (found) openDetail(found);
  }
}
load().catch(() => {
  loadFailed = true;
  document.body.classList.add('load-failed');
  $('results').textContent = 'The catalogue did not load.';
  for (const id of ['best-sellers', 'departments', 'industries']) $(id).hidden = true;
  const help = `<a href="">refresh the page</a>, <a href="/products/">browse the full product list</a>, or email <a href="mailto:${SALES}">${SALES}</a>.`;
  productGrid.innerHTML = `<p class="empty">You can still order: ${help}</p>`;
  $('browseGrid').innerHTML = `<p class="bm-loading">Divisions did not load. ${help}</p>`;
});

(() => {
  const form = $('enqForm');
  if (!form) return;
  const status = $('enqNotice');
  const box = $('enqManual');
  let wait;
  const read = () => Object.fromEntries(['name', 'company', 'email', 'phone', 'message'].map(name => [name, form.elements[name].value.trim()]));
  const text = data => ['To: ' + SALES, 'Subject: CELION | Trade enquiry — ' + data.company, '', 'Name: ' + data.name, 'Company: ' + data.company, 'Email: ' + data.email, data.phone ? 'Phone: ' + data.phone : '', '', 'Message / Product Interest:', data.message].filter(line => line !== undefined).join('\r\n');
  const fail = (name, message) => {
    const field = form.elements[name];
    field.setAttribute('aria-invalid', 'true');
    field.setAttribute('aria-describedby', 'enqNotice');
    field.focus();
    status.textContent = message;
    return null;
  };
  form.addEventListener('input', e => e.target.removeAttribute('aria-invalid'));
  const check = () => {
    const data = read();
    for (const field of form.elements) field.removeAttribute('aria-invalid');
    const missing = [['name', 'your name'], ['company', 'your company'], ['email', 'your email address'], ['message', 'a message']].find(([name]) => !data[name]);
    if (missing) return fail(missing[0], `Enter ${missing[1]}.`);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) return fail('email', 'Enter an email address like name@company.com.');
    return data;
  };
  form.onsubmit = e => {
    e.preventDefault();
    const data = check();
    if (!data) return;
    const body = ['Name: ' + data.name, 'Company: ' + data.company, 'Email: ' + data.email, data.phone ? 'Phone: ' + data.phone : '', '', 'Message / Product Interest:', data.message].filter(Boolean).join('\r\n');
    const link = 'mailto:' + SALES + '?subject=' + encodeURIComponent('CELION | Trade enquiry — ' + data.company) + '&body=' + encodeURIComponent(body);
    status.textContent = link.length > 1800
      ? `This message is long. Copy it and email ${SALES}.`
      : 'Opening your email app so you can review the enquiry before it sends.';
    if (link.length <= 1800) location.href = link;
  };
  $('enqCopy').onclick = async () => {
    const data = check();
    if (!data) return;
    const value = text(data);
    try { await navigator.clipboard.writeText(value); }
    catch {
      box.hidden = false;
      box.value = value;
      box.select();
      if (!document.execCommand?.('copy')) { status.textContent = `Copy the selected text and email it to ${SALES}.`; return; }
      box.hidden = true;
    }
    $('enqCopy').textContent = 'Copied';
    status.textContent = `Enquiry copied. Paste it into an email to ${SALES}.`;
    clearTimeout(wait);
    wait = setTimeout(() => { $('enqCopy').textContent = 'Copy Enquiry'; }, 2500);
  };
})();
