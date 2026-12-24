'use strict';
const $ = id => document.getElementById(id);
const escapeHTML = value => String(value ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money = cents => 'AUD ' + (cents/100).toLocaleString('en-AU',{style:'currency',currency:'AUD'});
const key = 'celion.trade.v1';
let products=[], matches=[], shown=0, division='', order=[], timer;
// The hero SVG also contains a pattern named grid.
const productGrid = document.querySelector('#catalogue #grid');
const presets = [1,5,10,25,50];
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
  ['cafes-beverage-dist','Cafes, Roasters & Beverage Distributors','coffee-supply-au espresso-machines-au commercial-fridges-au ice-machines-au water-filtration-au ro-water-au stainless-kitchens-au',true],
  ['grocery-convenience','Supermarkets, Convenience & Cold-Chain','coldroom-panels-au commercial-fridges-au ice-machines-au coffee-supply-au security-cctv-au highbay-led-au dehumidifiers-au smart-locks-au',true],
  ['commercial-kitchens','Restaurants, Caterers & Food Factories','stainless-kitchens-au coldroom-panels-au commercial-fridges-au ice-machines-au water-filtration-au ro-water-au dehumidifiers-au espresso-machines-au'],
  ['marine-boatbuilders','Marine Chandlers, Boatbuilders & Marinas','argosy-marine-au marine-hardware-au caravan-lithium-au solar-inverters-au water-filtration-au ro-water-au diesel-generators-au shade-sails-au'],
  ['wellness-gyms','Gyms, Bathhouses & Recovery Studios','sauna-icebath-au water-filtration-au ro-water-au dehumidifiers-au acoustic-panels-au smart-locks-au highbay-led-au ice-machines-au crystal-imports-au'],
  ['agri-remote-drone','Agriculture, Farms & Drone Operators','solar-pumps-au drone-power-au diesel-generators-au celion-batteries solar-inverters-au coldroom-panels-au prefab-cabins-au ro-water-au shade-sails-au'],
  ['corporate-retail-gifts','Offices, Schools & Gift Retailers','office-pods-au acoustic-panels-au coffee-supply-au espresso-machines-au water-filtration-au smart-locks-au security-cctv-au highbay-led-au crystal-imports-au']
].map(([id,name,list,drink=false])=>({id,name,slugs:new Set(list.split(' ')),drink}));
let niche=null;
const departmentBySlug = new Map();
for(const [id,,,,slugs] of departments){
  for(const slug of slugs.split(' ')) departmentBySlug.set(slug,id);
}
const departmentOf = slug => departmentBySlug.get(slug) || 'Other';
let active='', divisions=[];
const cart = new Map();
const quantity = n => Math.max(1,Math.min(999999,Math.floor(Number(n))||1));
const lines = () => Array.from(cart,([p,q])=>({p,q}));
const total = rows => money(rows.reduce((sum,{p,q})=>sum+p.cents*q,0)) +
  (rows.some(({p})=>!p.cents)?' + unpriced items':'');
const price = p => p.cents ? money(p.cents) : 'On request';
const DEFAULT_VIEWS = ['Front studio view','Angle & detail view','Commercial application'];
// Accepts {src,label} objects or plain string paths; de-duplicates and falls back to the single studio photo.
const rootPath = src => /^(?:[a-z]+:)?\/\//i.test(src) || src.startsWith('/') ? src : '/' + src;
function galleryOf(p){
  const out=[], seen=new Set();
  for(const item of Array.isArray(p.images)?p.images:[]){
    const raw=typeof item==='string'?item:item&&item.src;
    if(!raw)continue;
    const src=rootPath(raw);
    if(seen.has(src))continue;
    seen.add(src);
    out.push({src,label:typeof item==='string'?'':String(item.label||'')});
  }
  return out.length?out:[{src:p.img?rootPath(p.img):'',label:'Studio view'}];
}
const viewLabel = (g,i) => g[i].label&&g[i].label!=='Studio view'?g[i].label:(DEFAULT_VIEWS[i]||'Product view');
const wrap = (i,n) => ((i%n)+n)%n;
// Only house SKU families are shown to buyers as-is. Every other code (supplier model numbers,
// legacy brand prefixes, manufacturer part codes) is replaced with a clean CL-<id+1001> code.
const HOUSE_SKU = /^(CL|CELION|SC|ACOUST|OFFICE|DIESEL|CI|IV|FL|PF|OB|MP|QC)-[A-Z0-9]+(-[A-Z0-9]+)*$/;
const LEGACY_BRAND_SKU = /REDARC|SKOPE|SUNGROW|BREMA|EUFY|GARMIN|LOCKLY|YALE|PYLON|HELLA|HOSH|ICOM|JABSCO|LEWMAR|MUIR|ROCNA|MATRICE|MAVIC|AGRAS|OCULAR|EVBOX|DRIEAZ|ORION|TIMELY|PAVEMENT|KIVA|ARIGA|ZUA|ITV|DAVEY|SEABOB|RAYMARINE|SIMRAD|LOWRANCE|BENY/;
// p.sku itself is untouched (it is still used for cart storage keys).
const displaySku = p => {
  const sku = String(p.sku ?? '');
  return HOUSE_SKU.test(sku) && !LEGACY_BRAND_SKU.test(sku) ? sku : 'CL-' + String(p.id + 1001);
};
const info = p => `<div class="tags"><code>${escapeHTML(displaySku(p))}</code><span>${escapeHTML(p.category)}</span></div>`;
const description = (p,full=false) => `<p>${escapeHTML(p.blurb)}</p><ul>${p.specs.slice(0,full?undefined:3).map(s=>`<li>${escapeHTML(s)}</li>`).join('')}</ul>
<div class="price">Est. ${price(p)}<small>Confirmed on your quote</small></div>`;
function card(p){
  const g=p.gallery, multi=g.length>1;
  const shots=(g.length>2?g.slice(0,1):g).map((x,i)=>`<img loading="lazy" src="${escapeHTML(x.src)}" alt="${escapeHTML(p.name)} — ${escapeHTML(viewLabel(g,i))}">`).join('');
  const figure=g.length===2?`<figure class="pair">${shots}</figure>`:`<figure>${shots}</figure>`;
  return `<article data-id="${p.id}" data-idx="0"><div class="photo-wrap"><button class="photo" data-action="view" aria-label="View details: ${escapeHTML(p.name)}">${figure}</button>`+
  (g.length>2?`<button class="slide prev" data-slide="-1" aria-label="Previous photo">‹</button><button class="slide next" data-slide="1" aria-label="Next photo">›</button><span class="counter" aria-live="polite">1 / ${g.length}</span><div class="dots">${g.map((_,i)=>`<button data-slide-to="${i}" aria-label="Show photo ${i+1} of ${g.length}" aria-current="${i===0}"></button>`).join('')}</div>`:'')+`</div>
  <div class="body">${info(p)}<h3><button data-action="view">${escapeHTML(p.name)}</button></h3>${description(p)}
  <div class="actions"><button class="primary" data-action="add">+ Add to Quote Cart</button><button data-action="quick">Quick Quote</button></div></div></article>`;
}
// Change only this card's photo, counter and active dot (no dialog).
function setCardSlide(art,p,i){
  const g=p.gallery;
  i=wrap(i,g.length);
  art.dataset.idx=i;
  const img=art.querySelector('.photo img');
  img.src=g[i].src;
  img.alt=`${p.name} — ${viewLabel(g,i)}`;
  const counter=art.querySelector('.counter');
  if(counter)counter.textContent=`${i+1} / ${g.length}`;
  art.querySelectorAll('.dots button').forEach((d,k)=>d.setAttribute('aria-current',k===i));
}
function append(size=24){
  const batch=matches.slice(shown,shown+size);
  productGrid.insertAdjacentHTML('beforeend',batch.map(card).join(''));
  shown+=batch.length;
  $('results').textContent=`Showing ${shown} of ${matches.length} products`;
  $('pages').hidden=shown>=matches.length;
  if(!shown) productGrid.innerHTML='<p class="empty">No matching products. <button id="reset">Clear filters</button></p>';
}
function filter(){
  const words=$('search').value.trim().toLowerCase().split(/\s+/);
  matches=products.filter(p=>(!niche||niche.slugs.has(p.division_slug))&&(!active||p.department===active)&&(!division||division===p.division_slug)&&words.every(w=>p.search.includes(w)));
  const sort=$('sort').selectedIndex;
  if(!sort) matches.sort((a,b)=>a.tier-b.tier||(a.tier?0:a.featured_rank-b.featured_rank));
  else if(sort===3) matches.sort((a,b)=>a.name.localeCompare(b.name));
  else if(sort) matches.sort((a,b)=>a.cents&&b.cents?(sort===1?1:-1)*(a.cents-b.cents):b.cents-a.cents);
  shown=0;
  productGrid.replaceChildren();
  append();
}
$('search').oninput=()=>filter();
$('search').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();$('catalogue').scrollIntoView();}});
$('sort').onchange=filter;
$('more').onclick=()=>append();
$('all').onclick=()=>append(matches.length);
function renderHub(){
  const cards=departments.slice();
  if(divisions.some(d=>d.department==='Other')){
    cards.push(['Other','Other','Additional commercial divisions.','M4 4h16v16H4ZM4 12h16M12 4v16']);
  }
  $('deptGrid').innerHTML=cards.map(([id,title,desc,path])=>{
    const group=divisions.filter(d=>d.department===id);
    const count=group.reduce((sum,d)=>sum+d.count,0);
    return `<button class="dept-card" data-dept="${id}" aria-pressed="false" aria-controls="catalogue">
      <span class="dept-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="${path}"/></svg></span>
      <span class="dept-title">${escapeHTML(title)}</span>
      <span class="dept-desc">${escapeHTML(desc)}</span>
      <span class="dept-meta"><b>${group.length}</b> divisions · <b>${count}</b> products</span>
      <span class="dept-go">Explore department →</span></button>`;
  }).join('');
}
function renderIndustries(){
  $('industryGrid').innerHTML=industries.map(item=>{
    item.group=divisions.filter(d=>item.slugs.has(d.slug));
    item.count=item.group.reduce((sum,d)=>sum+d.count,0);
    return `<button data-industry="${item.id}" aria-pressed="false" aria-controls="catalogue">
      ${escapeHTML(item.name)} <b aria-label="${item.count} products">${item.count}</b></button>`;
  }).join('');
}
$('industryGrid').onclick=e=>{
  const button=e.target.closest('[data-industry]');
  if(button) selectRange('',industries.find(item=>item.id===button.dataset.industry));
};
$('allIndustries').onclick=()=>selectRange('');
function selectRange(id,industry=null,scroll=true){
  niche=industry;
  for(const button of $('industryGrid').children)
    button.setAttribute('aria-pressed',button.dataset.industry===niche?.id);
  $('allIndustries').setAttribute('aria-pressed',!niche&&!id);
  $('nicheBanner').hidden=!niche;
  if(niche){
    $('nicheName').textContent=niche.name;
    $('nicheRange').textContent=`Full stockist range · ${niche.group.length} divisions · ${niche.count} products`;
    $('nicheDrink').hidden=!niche.drink;
  }
  active=id;
  division='';
  if(scroll) $('search').value='';
  for(const card of $('deptGrid').children) card.setAttribute('aria-pressed',card.dataset.dept===active);
  $('drinkBanner').hidden=active!=='beverages';
  const group=niche?niche.group:divisions.filter(d=>d.department===active);
  const pills=group.map(d=>
    `<button data-slug="${escapeHTML(d.slug)}" aria-pressed="false">${escapeHTML(d.name)} (${d.count})</button>`).join('');
  const scopeLabel=niche?'All in this industry':active?'All in this department':`All ${divisions.length} divisions`;
  $('filters').innerHTML=`<button data-slug="" aria-pressed="${!division}">${scopeLabel}</button>`+
    (pills||'<span class="pill-hint">Choose a department above to filter by division.</span>');
  filter();
  $('filters').scrollLeft=0;
  if(scroll) $('catalogue').scrollIntoView();
}
$('deptGrid').onclick=e=>{
  const card=e.target.closest('[data-dept]');
  if(card) selectRange(card.dataset.dept);
};
$('drinkDivisions').onclick=()=>selectRange('beverages');
document.querySelector('.mast a[href="#catalogue"]').onclick=()=>selectRange('');
$('filters').onclick=e=>{
  const pill=e.target.closest('button');
  if(!pill)return;
  if(!pill.dataset.slug){
    division='';
    if(!niche&&!active)return selectRange('');
    for(const b of $('filters').children)if(b.dataset)b.setAttribute('aria-pressed',!b.dataset.slug);
    filter();
    return;
  }
  division=division===pill.dataset.slug?'':pill.dataset.slug;
  for(const b of $('filters').children)if(b.tagName==='BUTTON')b.setAttribute('aria-pressed',(b.dataset.slug||'')===division);
  filter();
};
let detail=null;
function openPanel(title,html,mode){
  detail=null;
  $('heading').textContent=title;
  $('content').innerHTML=html;
  $('request').hidden=mode!=='quote';
  $('panel').className=mode;
  if(!$('panel').open)$('panel').showModal();
  $('panel').scrollTop=0;
  $('close').focus();
}
$('close').onclick=()=>$('panel').close();
$('panel').onclose=()=>{detail=null};
$('panel').onclick=e=>{
  if(e.target!==$('panel'))return;
  const r=e.target.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)$('panel').close();
};
function viewer(p,i){
  const g=p.gallery, n=g.length, multi=n>1;
  const pics=n===2
    ? `<div class="pair">${g.map((x,k)=>`<img ${k===0?'id="vimg"':''} src="${escapeHTML(x.src)}" alt="${escapeHTML(p.name)} — ${escapeHTML(viewLabel(g,k))}">`).join('')}</div>`
    : `<img id="vimg" src="${escapeHTML(g[i].src)}" alt="${escapeHTML(p.name)} — ${escapeHTML(viewLabel(g,i))}">`;
  return `<div class="viewer"><div class="vmain">${pics}`+
  (g.length>2?`<button class="slide prev" data-vslide="-1" aria-label="Previous photo">‹</button><button class="slide next" data-vslide="1" aria-label="Next photo">›</button><span class="counter" id="vcount" aria-live="polite">${i+1} / ${n}</span>`:'')+
  `${p.photocap?'<span class="indicative">Studio photo</span>':''}</div>
  <p class="vcap" id="vcap">${escapeHTML(viewLabel(g,i))}</p>`+
  (multi?`<div class="thumbs" role="group" aria-label="Product photos">${g.map((x,k)=>`<button data-vthumb="${k}" aria-label="Photo ${k+1}: ${escapeHTML(viewLabel(g,k))}" aria-current="${k===i}"><img loading="lazy" src="${escapeHTML(x.src)}" alt=""></button>`).join('')}</div>`:'')+`</div>`;
}
function setDetailSlide(i){
  if(!detail)return;
  const {p}=detail, g=p.gallery;
  i=wrap(i,g.length);
  detail.i=i;
  const img=$('vimg');
  img.src=g[i].src;
  img.alt=`${p.name} — ${viewLabel(g,i)}`;
  $('vcap').textContent=viewLabel(g,i);
  if($('vcount'))$('vcount').textContent=`${i+1} / ${g.length}`;
  for(const t of $('content').querySelectorAll('[data-vthumb]')){
    const on=+t.dataset.vthumb===i;
    t.setAttribute('aria-current',on);
    if(on)t.scrollIntoView({block:'nearest',inline:'nearest'});
  }
}
function openDetail(p,i=0){
  i=Math.min(Math.max(0,i),p.gallery.length-1);
  openPanel('Product details',`${viewer(p,i)}${info(p)}<h2>${escapeHTML(p.name)}</h2>
  ${description(p,true)}
  <div class="actions"><label>Quantity <select id="units">${presets.map(n=>`<option>${n}</option>`).join('')}</select></label><button class="primary" id="include">+ Add to Quote Cart</button></div>`,'detail');
  detail={p,i};
  $('include').onclick=()=>add(p,+$('units').value);
}
document.addEventListener('keydown',e=>{
  if(!detail||!$('panel').open||(e.key!=='ArrowLeft'&&e.key!=='ArrowRight'))return;
  if(e.target.closest?.('input,select,textarea'))return;
  e.preventDefault();
  setDetailSlide(detail.i+(e.key==='ArrowRight'?1:-1));
});
function cardClick(e){
  if(e.target.id==='reset'){
    $('search').value='';
    $('filters').firstElementChild.click();
    $('filters').scrollLeft=0;
    return;
  }
  const b=e.target.closest('button');
  const art=b&&b.closest('article');
  if(!art)return;
  const p=products[art.dataset.id];
  if(b.dataset.slide)return setCardSlide(art,p,+art.dataset.idx+Number(b.dataset.slide));
  if(b.dataset.slideTo!==undefined)return setCardSlide(art,p,+b.dataset.slideTo);
  if(b.dataset.action==='quick')return quote([{p,q:1}]);
  if(b.dataset.action==='add')return add(p,1);
  openDetail(p,+art.dataset.idx||0);
}
productGrid.onclick=cardClick;
$('featuredGrid').onclick=cardClick;
function add(p,q){
  cart.set(p,quantity((cart.get(p)||0)+q));
  sync();
  drawer();
}
function sync(){
  const rows=lines();
  $('count').textContent=rows.reduce((s,r)=>s+r.q,0);
  $('estimate').textContent='Est. '+total(rows);
  try{localStorage.setItem(key,JSON.stringify(rows.map(({p,q})=>[p.sku,q])))}catch{}
}
function drawer(){
  const rows=lines();
  openPanel('Trade Quote Cart',rows.length?rows.map(({p,q})=>`
  <section class="line" data-id="${p.id}"><strong>${escapeHTML(p.name)}</strong>
  <small>${escapeHTML(displaySku(p))} · ${price(p)} each</small>
  <div class="actions"><button data-step="-1" aria-label="Decrease quantity">−</button>
  <input aria-label="Quantity for ${escapeHTML(displaySku(p))}" type="number" min="1" max="999999" value="${q}">
  <button data-step="1" aria-label="Increase quantity">+</button>
  ${presets.map(n=>`<button data-set="${n}">${n}x</button>`).join('')}</div>
  <div class="row"><strong>${p.cents?money(p.cents*q):price(p)}</strong><button data-remove>Remove</button></div></section>`).join('')+
  `<div class="row"><b>Estimated subtotal</b><button id="clear">Clear cart</button></div>
  <div class="price" id="subtotal">${total(rows)}<small>Confirmed on your quote</small></div>
  <button class="primary" id="formal">Request Formal Quote / Invoice</button>`:
  '<p>Your cart is empty.</p><button id="browse">Browse Full Catalogue</button>','drawer');
}
$('cart').onclick=drawer;
function updateLine(el){
  const line=el.closest('.line');
  if(!line)return;
  const p=products[line.dataset.id];
  if(el.hasAttribute('data-remove'))cart.delete(p);
  else{
    const q=quantity(el.dataset.set??(el.dataset.step?cart.get(p)+Number(el.dataset.step):el.value));
    cart.set(p,q);
    line.querySelector('input').value=q;
    line.querySelector('.row strong').textContent=p.cents?money(p.cents*q):price(p);
  }
  sync();
  if(!cart.size)return drawer();
  if(!cart.has(p))line.remove();
  $('subtotal').firstChild.nodeValue=total(lines());
}
$('content').onchange=e=>updateLine(e.target);
$('content').onclick=e=>{
  const b=e.target.closest('button');
  if(!b)return;
  if(b.dataset.vslide)return setDetailSlide(detail.i+Number(b.dataset.vslide));
  if(b.dataset.vthumb!==undefined)return setDetailSlide(+b.dataset.vthumb);
  if(b.id==='formal')quote(lines());
  else if(b.id==='clear'){cart.clear();sync();drawer()}
  else if(b.id==='browse'){$('panel').close();$('catalogue').scrollIntoView()}
  else updateLine(b);
};
$('bulk').onclick=()=>quote(lines());
$('drinkRfq').onclick=$('drinkBannerRfq').onclick=()=>quote([],true);
let distributor=false;
$('nicheRfq').onclick=()=>quote([],false,niche);
let quoteKey='trade', stockistSubject='';
const drafts=new Map();
function quote(rows,isDrink=false,industry=null){
  const notes=$('request').elements.notes;
  drafts.set(quoteKey,notes.value);
  distributor=isDrink;
  quoteKey=industry?.id||(isDrink?'drink':'trade');
  stockistSubject=industry?`CELION — ${industry.name} Full Range / Stockist Quote Request`:'';
  const initial=stockistSubject+(industry?.drink?'\nCELION Drink Pre-Launch EOI — please include distributor details.':'');
  notes.value=drafts.get(quoteKey)||(distributor?interest:initial);
  order=rows;
  const f=$('request').elements;
  f.delivery.parentElement.firstChild.textContent=distributor?'Sales Region':'Delivery City & Country';
  $('request').querySelector('.actions .primary').textContent=distributor?'Email Expression of Interest':'Email Quote Request';
  openPanel(distributor?'CELION Drink Distributor Interest':'Commercial RFQ',distributor?
  '<p>Register for CELION Drink pre-launch distribution. Include your sales region and expected volumes in Notes.</p>':industry?
  `<p>Request stockist pricing for all ${industry.count} products across ${industry.group.length} divisions. Include your delivery region and expected volumes in Notes.</p>`:rows.length?`
  <div class="items"><table><thead><tr><th>SKU</th><th>Qty</th><th>Est. unit price</th></tr></thead><tbody>
  ${rows.map(({p,q})=>`<tr><td>${escapeHTML(displaySku(p))}</td><td>${q}</td><td>${price(p)}</td></tr>`).join('')}
  </tbody></table></div><p>Estimated subtotal · ${total(rows)} · confirmed on your quote</p>`:
  '<p>Describe the products and quantities you need in Notes.</p>','quote');
  $('manual').hidden=true;
  refresh();
}
function summary(){
  const fields=Array.from($('request').querySelectorAll('label'),l=>l.textContent.trim()+': '+l.firstElementChild.value.trim());
  const header=[distributor?interest:'Please provide a CELION trade quote / invoice.','',...fields,'',
    ...(order.length?['Estimated subtotal: '+total(order),'SKU | Quantity | Estimated unit price']:[])];
  const items=order.map(({p,q})=>[displaySku(p),q,price(p)].join(' | '));
  return [...header,...items].join('\r\n');
}
function emailLink(body){
  return 'mailto:jeremy@everyvoicegroup.com?subject='+encodeURIComponent(stockistSubject|| (distributor?interest:'CELION | Trade quote / invoice request'))+'&body='+encodeURIComponent(body);
}
function refresh(){
  clearTimeout(timer);
  $('copy').textContent='Copy Quote Summary';
  $('manual').hidden=true;
  $('notice').textContent=emailLink(summary()).length>1800?'Large request. Copy the full summary and paste it into the email draft.':'Opens your email app for review before sending.';
}
$('request').oninput=refresh;
$('request').onsubmit=e=>{
  e.preventDefault();
  const link=emailLink(summary());
  location.href=link.length<=1800?link:emailLink('CELION trade request — paste the full copied quote summary here before sending.');
};
$('copy').onclick=async()=>{
  const value=summary();
  try{await navigator.clipboard.writeText(value)}
  catch{
    $('manual').hidden=false;
    $('manual').value=value;
    $('manual').select();
    if(!document.execCommand?.('copy')){$('notice').textContent='Copy the selected summary below.';return}
    $('manual').hidden=true;
  }
  $('copy').textContent='Copied!';
  clearTimeout(timer);
  timer=setTimeout(refresh,2500);
};
async function load(){
  const [data,categories]=await Promise.all(['products','categories'].map(async file=>{
    const response=await fetch('/data/'+file+'.json');
    if(!response.ok)throw Error(file);
    return response.json();
  }));
  const names=new Map(categories.map(c=>[c.slug,c.name]));
  const counts=new Map();
  for(const p of data){
    const slug=p.division_slug;
    if(!names.has(slug))names.set(slug,p.category||slug||'Other');
    counts.set(slug,(counts.get(slug)||0)+1);
  }
  divisions=Array.from(names,([slug,name])=>({slug,name,department:departmentOf(slug),count:counts.get(slug)||0}));
  $('productCount').textContent=data.length;
  $('divisionCount').textContent=divisions.length;
  products=data.map((p,id)=>{
    const q={...p,id,department:departmentOf(p.division_slug),specs:p.specs||[],cents:Math.round(p.price_num*100)||0,
      search:[displaySku({sku:p.sku,id}),p.name,p.category,names.get(p.division_slug),p.division_slug,p.division_full_name,p.blurb,p.supply_type,...(p.specs||[])].join(' ').toLowerCase()};
    q.gallery=galleryOf(q);
    // Featured sort tiers: flagship rank, multi-photo verified photos, best-seller badges, rest.
    q.tier=q.featured?0:(q.gallery.length>1&&!q.photocap)?1:/best seller/i.test(q.badge||'')?2:3;
    q.featured_rank=q.featured?Number(q.featured_rank)||99:99;
    return q;
  });
  const flagship=products.filter(p=>p.featured).sort((a,b)=>a.featured_rank-b.featured_rank);
  $('featuredGrid').innerHTML=flagship.map(card).join('');
  $('best-sellers').hidden=!flagship.length;
  renderHub();
  renderIndustries();
  try{
    const bySku=new Map(products.map(p=>[p.sku,p]));
    for(const [sku,q] of JSON.parse(localStorage.getItem(key)||'[]'))if(bySku.has(sku))cart.set(bySku.get(sku),quantity(q));
  }catch{}
  sync();
  selectRange(active,null,false);
  $('cart').disabled=$('bulk').disabled=false;
}
load().catch(()=>{$('results').innerHTML='Catalogue unavailable. <a href="">Retry</a>'});

// Trade Enquiries form: validate, then open the visitor's email app. The address is the one in the footer.
(()=>{
  const form=$('enqForm');
  if(!form)return;
  const to='jeremy@everyvoicegroup.com', status=$('enqNotice'), box=$('enqManual');
  let t;
  const read=()=>Object.fromEntries(['name','company','email','message'].map(k=>[k,form.elements[k].value.trim()]));
  const text=d=>['To: '+to,'Subject: CELION | Trade enquiry — '+d.company,'','Name: '+d.name,'Company: '+d.company,'Email: '+d.email,'','Message / Product Interest:',d.message].join('\r\n');
  const check=()=>{
    const d=read();
    const bad=['name','company','email','message'].find(k=>!d[k]);
    if(bad){form.elements[bad].focus();status.textContent='Please fill in all fields.';return null}
    if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email)){form.elements.email.focus();status.textContent='Please enter a valid email address.';return null}
    return d;
  };
  form.onsubmit=e=>{
    e.preventDefault();
    const d=check();
    if(!d)return;
    const body=['Name: '+d.name,'Company: '+d.company,'Email: '+d.email,'','Message / Product Interest:',d.message].join('\r\n');
    const link='mailto:'+to+'?subject='+encodeURIComponent('CELION | Trade enquiry — '+d.company)+'&body='+encodeURIComponent(body);
    status.textContent=link.length>1800?'Long message: use Copy Enquiry and paste it into an email to the address in the footer.':'Opening your email app. No mail app? Use Copy Enquiry and send it to the address in the footer.';
    if(link.length<=1800)location.href=link;
  };
  $('enqCopy').onclick=async()=>{
    const d=check();
    if(!d)return;
    const value=text(d);
    try{await navigator.clipboard.writeText(value)}
    catch{
      box.hidden=false;box.value=value;box.select();
      if(!document.execCommand?.('copy')){status.textContent='Copy the selected text and email it to the address in the footer.';return}
      box.hidden=true;
    }
    $('enqCopy').textContent='Copied!';
    status.textContent='Enquiry copied. Paste it into an email to the address in the footer.';
    clearTimeout(t);
    t=setTimeout(()=>{$('enqCopy').textContent='Copy Enquiry'},2500);
  };
})();
