import { buttonLabel, coverOf, withAllPicks, filterProducts, nextIndex, prevIndex, safeUrl } from './catalog-helpers.js';

const PLACEHOLDER = 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="1" height="1"/>';
const state = { catalog:{products:[],categories:[]}, category:'All Picks', query:'', lb:{media:[],i:0}, detail:{i:0} };

const $ = (s)=>document.querySelector(s);
const grid=$('#grid'), tabsEl=$('#tabs'), emptyEl=$('#empty'), searchEl=$('#search');
const browseEl=$('#browse'), detailEl=$('#detail');
const lb=$('#lightbox'), lbMedia=$('#lb-media'), lbTitle=$('#lb-title'), lbCta=$('#lb-cta');

async function load(){
  let data;
  try { const r=await fetch('products.json',{cache:'no-store'}); if(!r.ok) throw new Error('no products.json'); data=await r.json(); }
  catch { data=await (await fetch('products.sample.json')).json(); }
  state.catalog = data;
  renderTabs(); renderGrid(); route();
}

const productById=(id)=>state.catalog.products.find(p=>String(p.id)===String(id))||null;
function storeCta(p, cls){
  const a=document.createElement('a'); a.className=cls; a.href=safeUrl(p.link);
  a.target='_blank'; a.rel='nofollow sponsored noopener'; a.textContent=buttonLabel(p.channel);
  return a;
}

/* ---------------- Browse ---------------- */
function renderTabs(){
  const cats = withAllPicks(state.catalog.categories || []);
  tabsEl.replaceChildren();
  for(const c of cats){
    const b=document.createElement('button');
    b.className='tab'+(c===state.category?' active':'');
    b.textContent=c;
    b.onclick=()=>{ state.category=c; renderTabs(); renderGrid(); };
    tabsEl.appendChild(b);
  }
}

function renderGrid(){
  const items=filterProducts(state.catalog.products, {category:state.category, query:state.query});
  grid.replaceChildren();
  emptyEl.hidden = items.length>0;
  for(const p of items){
    const cover=coverOf(p);
    const card=document.createElement('article'); card.className='card';
    const coverWrap=document.createElement('div'); coverWrap.className='cover-wrap';
    const img=document.createElement('img'); img.className='cover'; img.loading='lazy';
    img.src = cover ? cover.src : PLACEHOLDER;
    img.alt=p.name; img.onclick=()=>openProduct(p.id);
    const badge=document.createElement('span'); badge.className='badge'; badge.textContent=p.channel;
    coverWrap.appendChild(img); coverWrap.appendChild(badge);
    const body=document.createElement('div'); body.className='body';
    const meta=document.createElement('div'); meta.className='meta'; meta.textContent=p.category;
    const h3=document.createElement('h3'); h3.className='name link'; h3.textContent=p.name; h3.onclick=()=>openProduct(p.id);
    const desc=document.createElement('p'); desc.className='desc'; desc.textContent=p.description||'';
    body.appendChild(meta); body.appendChild(h3); body.appendChild(desc);
    body.appendChild(storeCta(p,'btn'));
    card.appendChild(coverWrap); card.appendChild(body); grid.appendChild(card);
  }
}

/* ---------------- Routing ---------------- */
function openProduct(id){ location.hash='p/'+encodeURIComponent(id); }
function route(){
  const m=location.hash.match(/^#p\/(.+)$/);
  const p=m?productById(decodeURIComponent(m[1])):null;
  if(p) showDetail(p); else showBrowse();
}
function showBrowse(){ detailEl.hidden=true; browseEl.hidden=false; }

/* ---------------- Product detail ---------------- */
function relatedProducts(p){
  const all=state.catalog.products.filter(x=>x.id!==p.id);
  const same=all.filter(x=>x.category===p.category);
  const rest=all.filter(x=>x.category!==p.category);
  return [...same, ...rest].slice(0,4);
}

function showDetail(p){
  state.detail={i:0};
  browseEl.hidden=true; detailEl.hidden=false;
  renderDetail(p);
  window.scrollTo(0,0);
}

function renderDetail(p){
  detailEl.replaceChildren();
  const media=(p.media&&p.media.length)?p.media:[];

  const back=document.createElement('button'); back.className='back-btn'; back.type='button';
  back.textContent='← All picks'; back.onclick=()=>{ location.hash=''; };
  detailEl.appendChild(back);

  const dgrid=document.createElement('div'); dgrid.className='detail-grid';

  // Gallery
  const gallery=document.createElement('div'); gallery.className='gallery';
  const mainWrap=document.createElement('div'); mainWrap.className='gallery-main';
  const mainMedia=document.createElement('div'); mainMedia.className='main-media';
  mainWrap.appendChild(mainMedia);
  const thumbEls=[];

  function paintMain(){
    mainMedia.replaceChildren();
    if(!media.length){ const ph=document.createElement('div'); ph.className='ph'; mainMedia.appendChild(ph); return; }
    const m=media[state.detail.i]; let el;
    if(m.type==='video'){ el=document.createElement('video'); el.src=m.src; el.controls=true; }
    else { el=document.createElement('img'); el.src=m.src; el.alt=p.name; el.onclick=()=>openLightbox(p,state.detail.i); }
    mainMedia.appendChild(el);
  }
  function setMain(idx){ state.detail.i=idx; paintMain(); thumbEls.forEach((t,j)=>t.classList.toggle('active',j===idx)); }

  if(media.length>1){
    const prev=document.createElement('button'); prev.className='g-prev'; prev.type='button'; prev.setAttribute('aria-label','Previous'); prev.textContent='‹';
    const next=document.createElement('button'); next.className='g-next'; next.type='button'; next.setAttribute('aria-label','Next'); next.textContent='›';
    prev.onclick=()=>setMain(prevIndex(state.detail.i,media.length));
    next.onclick=()=>setMain(nextIndex(state.detail.i,media.length));
    mainWrap.appendChild(prev); mainWrap.appendChild(next);
  }
  gallery.appendChild(mainWrap);

  if(media.length>1){
    const thumbs=document.createElement('div'); thumbs.className='gallery-thumbs';
    media.forEach((m,idx)=>{
      const t=document.createElement('button'); t.className='thumb'+(idx===0?' active':''); t.type='button';
      const ti=document.createElement('img'); ti.src=m.src; ti.alt='';
      t.appendChild(ti); t.onclick=()=>setMain(idx);
      thumbs.appendChild(t); thumbEls.push(t);
    });
    gallery.appendChild(thumbs);
  }

  // Info
  const info=document.createElement('div'); info.className='detail-info';
  const cat=document.createElement('div'); cat.className='d-cat'; cat.textContent=`${p.category} · ${p.channel}`;
  const name=document.createElement('h1'); name.className='d-name'; name.textContent=p.name;
  const desc=document.createElement('p'); desc.className='d-desc'; desc.textContent=p.description||'';
  const cta=storeCta(p,'btn d-cta');
  const note=document.createElement('p'); note.className='d-note'; note.textContent=`Opens ${p.channel} in a new tab.`;
  info.append(cat,name,desc,cta,note);

  dgrid.append(gallery,info);
  detailEl.appendChild(dgrid);

  // About this item (full description)
  if(p.details && p.details.length){
    const about=document.createElement('section'); about.className='d-about';
    const ah=document.createElement('h2'); ah.className='d-section-title'; ah.textContent='About this item';
    const ul=document.createElement('ul'); ul.className='d-details';
    for(const line of p.details){ const li=document.createElement('li'); li.textContent=line; ul.appendChild(li); }
    about.append(ah,ul); detailEl.appendChild(about);
  }

  // Related
  const rel=relatedProducts(p);
  if(rel.length){
    const sec=document.createElement('section'); sec.className='related';
    const h=document.createElement('h2'); h.className='related-title'; h.textContent='You might also like';
    const rgrid=document.createElement('div'); rgrid.className='related-grid';
    for(const rp of rel){
      const c=document.createElement('article'); c.className='card rcard'; c.onclick=()=>openProduct(rp.id);
      const cw=document.createElement('div'); cw.className='cover-wrap';
      const im=document.createElement('img'); im.className='cover'; im.loading='lazy'; im.alt=rp.name;
      const cov=coverOf(rp); im.src=cov?cov.src:PLACEHOLDER;
      const bd=document.createElement('span'); bd.className='badge'; bd.textContent=rp.channel;
      cw.append(im,bd);
      const b=document.createElement('div'); b.className='body';
      const mt=document.createElement('div'); mt.className='meta'; mt.textContent=rp.category;
      const nm=document.createElement('h3'); nm.className='name'; nm.textContent=rp.name;
      b.append(mt,nm);
      c.append(cw,b); rgrid.appendChild(c);
    }
    sec.append(h,rgrid); detailEl.appendChild(sec);
  }

  paintMain();
}

/* ---------------- Lightbox (fullscreen zoom) ---------------- */
function openLightbox(p, start=0){
  if(!p.media || !p.media.length){ const u=safeUrl(p.link); if(u!=='#') window.open(u,'_blank','noopener'); return; }
  state.lb={media:p.media,i:Math.min(start,p.media.length-1)};
  lbTitle.textContent=p.name; lbCta.href=safeUrl(p.link); lbCta.textContent=buttonLabel(p.channel);
  lb.hidden=false; renderLbMedia();
}
function renderLbMedia(){
  const m=state.lb.media[state.lb.i];
  lbMedia.textContent='';
  let el;
  if(m.type==='video'){ el=document.createElement('video'); el.src=m.src; el.controls=true; el.autoplay=true; el.playsInline=true; }
  else { el=document.createElement('img'); el.src=m.src; el.alt=''; }
  lbMedia.appendChild(el);
}
function closeLb(){ lb.hidden=true; lbMedia.replaceChildren(); }
function stepLb(d){ const {media,i}=state.lb; state.lb.i = d>0?nextIndex(i,media.length):prevIndex(i,media.length); renderLbMedia(); }

$('.lb-close').onclick=closeLb;
$('.lb-prev').onclick=()=>stepLb(-1);
$('.lb-next').onclick=()=>stepLb(1);
lb.onclick=(e)=>{ if(e.target===lb) closeLb(); };
document.addEventListener('keydown',(e)=>{ if(lb.hidden)return; if(e.key==='Escape')closeLb(); if(e.key==='ArrowRight')stepLb(1); if(e.key==='ArrowLeft')stepLb(-1); });
searchEl.oninput=(e)=>{ state.query=e.target.value; renderGrid(); };
window.addEventListener('hashchange', route);

load();
