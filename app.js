'use strict';
const $ = id => document.getElementById(id);
const escapeHTML = value => String(value ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money = cents => 'AUD ' + (cents/100).toLocaleString('en-AU',{style:'currency',currency:'AUD'});
const key = 'celion.trade.v1';
let products=[], matches=[], shown=0, division='', order=[], timer;
const cart = new Map();
const quantity = n => Math.max(1,Math.min(999999,Math.floor(Number(n))||1));
const lines = () => Array.from(cart,([p,q])=>({p,q}));
const total = rows => money(rows.reduce((sum,{p,q})=>sum+p.cents*q,0)) +
  (rows.some(({p})=>!p.cents)?' + unpriced items':'');
const price = p => p.cents ? money(p.cents) : 'On request';
const picture = p => `<figure><img loading="lazy" src="${escapeHTML(p.img)}" alt="${escapeHTML(p.name)}">${p.photocap?'<figcaption>Indicative visual</figcaption>':''}</figure>`;
const info = p => `<div class="tags"><code>${escapeHTML(p.sku)}</code><span>${escapeHTML(p.category)}</span></div>`;
const description = (p,full=false) => `<p>${escapeHTML(p.blurb)}</p><ul>${p.specs.slice(0,full?undefined:3).map(s=>`<li>${escapeHTML(s)}</li>`).join('')}</ul>
<div class="price">Est. ${price(p)}<small>No GST added</small></div>`;
function card(p){
  return `<article data-id="${p.id}"><button class="photo" data-action="view">${picture(p)}</button>
  <div class="body">${info(p)}<h3><button data-action="view">${escapeHTML(p.name)}</button></h3>${description(p)}
  <div class="actions"><button class="primary" data-action="add">+ Add to Quote Cart</button><button data-action="quick">Quick Quote</button></div></div></article>`;
}
function append(size=24){
  const batch=matches.slice(shown,shown+size);
  $('grid').insertAdjacentHTML('beforeend',batch.map(card).join(''));
  shown+=batch.length;
  $('results').textContent=`Showing ${shown} of ${matches.length} products`;
  $('pages').hidden=shown>=matches.length;
  if(!shown) $('grid').innerHTML='<p>No matching products. <button id="reset">Clear filters</button></p>';
}
function filter(){
  const words=$('search').value.trim().toLowerCase().split(/\s+/);
  matches=products.filter(p=>(!division||division===p.division_slug)&&words.every(w=>p.search.includes(w)));
  const sort=$('sort').selectedIndex;
  if(sort===3) matches.sort((a,b)=>a.name.localeCompare(b.name));
  else if(sort) matches.sort((a,b)=>a.cents&&b.cents?(sort===1?1:-1)*(a.cents-b.cents):b.cents-a.cents);
  shown=0;
  $('grid').replaceChildren();
  append();
}
$('search').oninput=()=>{
  filter();
  $('catalogue').scrollIntoView();
};
$('sort').onchange=filter;
$('more').onclick=()=>append();
$('all').onclick=()=>append(matches.length);
$('expand').onclick=()=>{
  const open=$('filters').classList.toggle('expanded');
  $('expand').setAttribute('aria-expanded',open);
  $('expand').textContent=open?'Collapse divisions −':'View all divisions ＋';
  if(!open) $('filters').querySelector('[aria-pressed=true]')?.scrollIntoView({block:'nearest',inline:'nearest'});
};
$('filters').onclick=e=>{
  const pill=e.target.closest('button');
  if(!pill)return;
  division=pill.dataset.slug;
  for(const b of $('filters').children)b.setAttribute('aria-pressed',b===pill);
  filter();
};
function openPanel(title,html,mode){
  $('heading').textContent=title;
  $('content').innerHTML=html;
  $('request').hidden=mode!=='quote';
  $('panel').className=mode;
  if(!$('panel').open)$('panel').showModal();
  $('panel').scrollTop=0;
  $('close').focus();
}
$('close').onclick=()=>$('panel').close();
$('panel').onclick=e=>{
  if(e.target!==$('panel'))return;
  const r=e.target.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)$('panel').close();
};
$('grid').onclick=e=>{
  if(e.target.id==='reset'){
    $('search').value='';
    $('filters').firstElementChild.click();
    $('filters').scrollLeft=0;
    return;
  }
  const b=e.target.closest('button');
  if(!b)return;
  const p=products[b.closest('article').dataset.id];
  if(b.dataset.action==='quick')return quote([{p,q:1}]);
  if(b.dataset.action==='add')return add(p,1);
  openPanel('Product details',`${picture(p)}${info(p)}<h2>${escapeHTML(p.name)}</h2>${description(p,true)}
  <div class="actions"><label>Quantity <select id="units">${[1,5,10,25,50].map(n=>`<option>${n}</option>`).join('')}</select></label><button class="primary" id="include">+ Add to Quote Cart</button></div>`,'detail');
  $('include').onclick=()=>add(p,+$('units').value);
};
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
  <small>${escapeHTML(p.sku)} · ${price(p)} each</small>
  <div class="actions"><button data-step="-1" aria-label="Decrease quantity">−</button>
  <input aria-label="Quantity for ${escapeHTML(p.sku)}" type="number" min="1" max="999999" value="${q}">
  <button data-step="1" aria-label="Increase quantity">+</button>
  ${[5,10,25].map(n=>`<button data-set="${n}">${n}x</button>`).join('')}</div>
  <div class="row"><strong>${p.cents?money(p.cents*q):price(p)}</strong><button data-remove>Remove</button></div></section>`).join('')+
  `<div class="row"><b>Estimated subtotal</b><button id="clear">Clear cart</button></div>
  <div class="price" id="subtotal">${total(rows)}<small>No GST added</small></div>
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
  if(b.id==='formal')quote(lines());
  else if(b.id==='clear'){cart.clear();sync();drawer()}
  else if(b.id==='browse'){$('panel').close();$('catalogue').scrollIntoView()}
  else updateLine(b);
};
$('bulk').onclick=()=>quote(lines());
function quote(rows){
  order=rows;
  openPanel('Request a formal quote / invoice',rows.length?`
  <div class="items"><table><thead><tr><th>SKU</th><th>Qty</th><th>Est. unit price</th></tr></thead><tbody>
  ${rows.map(({p,q})=>`<tr><td>${escapeHTML(p.sku)}</td><td>${q}</td><td>${price(p)}</td></tr>`).join('')}
  </tbody></table></div><p>Estimated subtotal · ${total(rows)} · No GST added</p>`:
  '<p>Describe the products and quantities you need in Notes.</p>','quote');
  $('manual').hidden=true;
  refresh();
}
function summary(){
  const fields=Array.from($('request').querySelectorAll('label'),l=>l.textContent.trim()+': '+l.firstElementChild.value.trim());
  const header=['Please provide a CELION trade quote / invoice.','',...fields,'',
    ...(order.length?['Estimated subtotal: '+total(order)+' (no GST added)','SKU | Quantity | Estimated unit price']:[])];
  const items=order.map(({p,q})=>[p.sku,q,price(p)].join(' | '));
  return [...header,...items].join('\r\n');
}
function emailLink(body){
  return 'mailto:jeremy@everyvoicegroup.com?subject='+encodeURIComponent('CELION | Trade quote / invoice request')+'&body='+encodeURIComponent(body);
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
    if(!document.execCommand('copy')){$('notice').textContent='Copy the selected summary below.';return}
    $('manual').hidden=true;
  }
  $('copy').textContent='Copied!';
  clearTimeout(timer);
  timer=setTimeout(refresh,2500);
};
async function load(){
  const [data,categories]=await Promise.all(['products','categories'].map(async file=>{
    const response=await fetch('data/'+file+'.json');
    if(!response.ok)throw Error(file);
    return response.json();
  }));
  products=data.map((p,id)=>({...p,id,specs:p.specs||[],cents:Math.round(p.price_num*100)||0,
    search:[p.sku,p.name,p.category,p.division_full_name,p.blurb,...(p.specs||[])].join(' ').toLowerCase()}));
  $('filters').innerHTML=[{slug:'',name:'All '+categories.length+' Divisions',count:data.length},...categories].map(c=>
    `<button data-slug="${escapeHTML(c.slug)}" aria-pressed="${!c.slug}">${escapeHTML(c.name)} (${c.count})</button>`).join('');
  try{
    const bySku=new Map(products.map(p=>[p.sku,p]));
    for(const [sku,q] of JSON.parse(localStorage.getItem(key)||'[]'))if(bySku.has(sku))cart.set(bySku.get(sku),quantity(q));
  }catch{}
  sync();
  filter();
  $('cart').disabled=$('bulk').disabled=false;
}
load().catch(()=>{$('results').innerHTML='Catalogue unavailable. <a href="">Retry</a>'});
