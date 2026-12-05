// ExpoHop — router, home, car list, car page, search, lightbox.
import { $, $$, esc, fmt, short, toast, safeUrl, BODY, ADAS, ptChip, boothChip, insuranceEstimate, compulsory, roadTax, installment, tco, TCO_LABEL } from './util.js';
import { matchQ, pickCount, trackVisit, PICK, fullName, S, F0, BANDS, loadData, brandOf, vPrice, defaultVariant, hasPrice, card, imgTag, placeholder, bindCardActions, mountMap, SPEC_ROWS, specText, saveOpts, warrantyHTML } from './core.js';
import * as more from './more.js';

const view = $('#view');
let cleanup = null, lastHash = null, navType = 'push', navCount = 0;
const ovPush = () => { try { history.pushState({ ov: 1 }, ''); } catch { } };
const ovPop = () => { if (history.state?.ov) history.back(); };
const closeOverlays = () => { $$('.sheet').forEach(s => s.hidden = true); document.getElementById('flt')?.classList.remove('open'); };
addEventListener('popstate', closeOverlays);
const scrollPos = {};
window.navigation?.addEventListener('navigate', e => { navType = e.navigationType; });

(async () => {
  try {
    await loadData(n => { $('#bootBar').style.width = Math.min(96, 4 + n / 25000) + '%'; $('#bootMsg').textContent = `รับข้อมูลแล้ว ${(n / 1024).toFixed(0)} KB`; });
    $('#dataStamp').textContent = 'อัปเดตข้อมูล ' + new Date(S.data.generatedAt).toLocaleString('th-TH', { dateStyle: 'medium', timeStyle: 'short' });
    bindCardActions();
    bindGlobal();
    trackVisit();
    route();
    addEventListener('hashchange', route);
    if ('serviceWorker' in navigator && !/claude|anthropic|localhost/.test(location.hostname)) navigator.serviceWorker.register('sw.js').catch(() => { });
  } catch (e) {
    console.error(e);
    view.innerHTML = `<section class="band boot"><h1>โหลดข้อมูลไม่สำเร็จ</h1><p class="muted">${esc(e.message)}</p><a class="btn" href="./">ลองใหม่</a></section>`;
  }
})();

function route() {
  const h = decodeURIComponent(location.hash.slice(1)) || 'home';
  if (lastHash != null) { scrollPos[lastHash] = scrollY; navCount++; }
  closeOverlays();
  try { cleanup?.(); } catch { } cleanup = null;
  document.body.classList.toggle('on-hero', h === 'home');
  const nav = /^(car|brand)-/.test(h) || h === 'brands' ? 'cars' : h === 'quiz' || h === 'info' || h.startsWith('mine') ? 'home' : h;
  $$('[data-nav]').forEach(a => a.dataset.nav === nav ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  const R = { home, cars, plan: more.plan, map: more.map, compare: more.compare, deals: more.deals, brands: more.brands, quiz: home, info: more.info, stats: more.stats };
  let out;
  try {
    if (h.startsWith('car-') && S.byId[h.slice(4)]) out = detail(S.byId[h.slice(4)]);
    else if (h.startsWith('brand-') && S.brands[h.slice(6)]) out = more.brandPage(S.brands[h.slice(6)]);
    else if (h.startsWith('mine')) out = more.mine(h);
    else out = (R[h] || home)();
  } catch (e) {
    console.error(e);
    view.innerHTML = `<section class="band"><div class="wrap"><h1>หน้านี้มีปัญหา</h1><p class="muted">ขออภัย เปิดหน้านี้ไม่สำเร็จ</p><a class="btn" href="#home">กลับหน้าแรก</a></div></section>`;
  }
  cleanup = typeof out === 'function' ? out : null;
  scrollTo({ top: navType === 'traverse' ? (scrollPos[h] || 0) : 0, behavior: 'instant' });
  lastHash = h; navType = 'push';
  document.title = h === 'home' ? 'ExpoHop · Motor Expo 2026' : (view.querySelector('h1')?.textContent || 'ExpoHop') + ' · ExpoHop';
}

const IC = {
  cars: 'M4 15l2-6h12l2 6v4h-2v-2H6v2H4zM7 13h10l-1-3H8z', deals: 'M3 12V4h8l10 10-8 8zM7.5 7.5h.01', compare: 'M5 4h5v16H5zM14 9h5v11h-5z',
  plan: 'M5 20c0-6 6-4 6-10a3 3 0 1 0-6 0M15 6l4 4-4 4M19 10h-6', map: 'M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14',
  quiz: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6V14M12 17h.01', search: 'M11 17a6 6 0 1 0 0-12 6 6 0 0 0 0 12zM16 16l5 5'
};
const ic = k => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${IC[k]}"/></svg>`;

// ---------- home ----------
function home() {
  const ms = S.models, priced = ms.filter(hasPrice);
  const nBrands = Object.values(S.brands).filter(b => b.models).length;
  const days = Math.max(0, Math.ceil((new Date(2026, 11, 13, 22) - new Date()) / 864e5));
  const pct = m => Math.max(0, ...m.variants.map(v => v.discount && v.priceList ? v.discount / v.priceList : 0));
  const deals = priced.filter(m => m.maxDisc > 0 && m.images.length).sort((a, b) => pct(b) - pct(a)).slice(0, 12);
  const fresh = ms.filter(m => m.newAtShow && m.images.length).slice(0, 12);
  const TYPES = [['suv', 'SUV'], ['sedan', 'ซีดาน'], ['hatchback', 'แฮทช์แบ็ก'], ['mpv', 'MPV 7 ที่นั่ง'], ['pickup', 'กระบะ'], ['ppv', 'PPV'], ['coupe', 'สปอร์ต'], ['van', 'รถตู้']];
  const brandsAZ = Object.values(S.brands).sort((a, b) => a.name.localeCompare(b.name));
  const ACTS = [
    ['cars', 'cars', 'ดูรถทั้งหมด', `${fmt(ms.length)} รุ่น กรองตามงบ ประเภทรถ และพลังงาน`],
    ['deals', 'deals', 'โปรโมชันในงาน', 'ส่วนลด ประกันฟรี และดอกเบี้ยพิเศษของทุกรุ่น'],
    ['compare', 'compare', 'เทียบรถ', 'เลือกได้สูงสุด 4 คัน เทียบราคา สเปค และค่าใช้จ่าย'],
    ['plan', 'plan', 'วางแผนเดินงาน', 'ใส่งบ แล้วรับลำดับบูธที่ควรไปพร้อมแผนที่'],
    ['map', 'map', 'แผนที่บูธ', 'ดูว่าแต่ละแบรนด์อยู่ตรงไหนของฮอลล์'],
    ['cars', 'brands', 'เลือกตามแบรนด์', 'ดูรถและโปรของแต่ละค่าย พร้อมเลขบูธ']
  ];
  view.innerHTML = `
  <section class="hero">
    <div class="hero-bg"><img src="img/ui/hero-b.webp" alt="" fetchpriority="high"></div>
    <div class="hero-in">
      <p class="live"><i></i>Motor Expo 2026 · 2–13 ธ.ค. · IMPACT Challenger 1–3${days > 0 ? ` · เหลืออีก ${days} วัน` : ''}</p>
      <h1 class="display">ให้ AI ช่วยเลือกรถ<br>ที่เหมาะกับคุณ</h1>
      <p class="lede">คัดจากรถ ${fmt(ms.length)} รุ่น ${nBrands} แบรนด์ในงาน ออกมาเป็นโบรชัวร์ส่วนตัวพร้อมราคาโปรและแผนที่เดินไปดู แค่ตอบ 3 ข้อ ใช้ฟรี</p>
      <div class="pick" id="pick"></div>
      <button class="hsearch" id="hs" type="button">${ic('search')}<span>รู้รุ่นที่อยากดูแล้ว? ค้นหารุ่นหรือแบรนด์</span></button>
    </div>
  </section>
  <section class="band"><div class="wrap">
    <h2>หรือเลือกดูเอง</h2>
    <div class="acts6">${ACTS.map(([k, href, t, d]) => `<a class="act" href="#${href}"><span class="aic">${ic(k)}</span><b>${t}</b><span>${d}</span></a>`).join('')}</div>
  </div></section>
  <section class="band nt"><div class="wrap">
    <div class="sec-h"><h2>เลือกตามประเภทรถ</h2><a href="#cars" data-reset>ดูทุกประเภท</a></div>
    <div class="types">${TYPES.map(([k, n]) => { const l = priced.filter(m => m.bodyType === k); return l.length ? `<a class="ty" href="#cars" data-type="${k}"><img src="img/ui/type-${k}.webp" alt="" loading="lazy"><b>${n}</b><span>${l.length} รุ่น · เริ่มต้น ${short(Math.min(...l.map(m => m.netMin)))} บาท</span></a>` : ''; }).join('')}</div>
  </div></section>
  ${deals.length ? `<section class="band nt"><div class="wrap"><div class="sec-h"><h2>ลดราคามากที่สุดในงาน</h2><a href="#deals">ดูโปรทั้งหมด</a></div><div class="hscroll">${deals.map(card).join('')}</div></div></section>` : ''}
  ${fresh.length ? `<section class="band nt"><div class="wrap"><div class="sec-h"><h2>รถเปิดตัวใหม่ในงาน</h2></div><div class="hscroll">${fresh.map(card).join('')}</div></div></section>` : ''}
  <section class="band nt"><div class="wrap"><div class="sec-h"><h2>เลือกตามแบรนด์</h2><a href="#brands">ดูโปรแต่ละค่าย</a></div>
    <div class="bwall">${brandsAZ.map(b => `<a class="bw" href="#brand-${esc(b.id)}"><b>${esc(b.name)}</b><span>บูธ ${esc(b.booth)} · ฮอลล์ ${b.hall}${b.models ? ' · ' + b.models + ' รุ่น' : ''}</span></a>`).join('')}</div>
  </div></section>
  <section class="band nt"><div class="wrap"><div class="panel infobox"><div><h3>ข้อมูลงาน</h3><p>2–13 ธันวาคม 2569 · IMPACT Challenger 1–3 เมืองทองธานี<br>จันทร์–ศุกร์ 12:00–22:00 · เสาร์–อาทิตย์และวันหยุด 11:00–22:00</p></div><a class="btn ghost" href="#info">การเดินทาง บัตร และคำถามที่ควรถามเซลส์</a></div></div></section>`;
  $('#hs').addEventListener('click', () => $('#openSearch').click());
  const ans = {}; let step = 0;
  const drawPick = () => {
    const s = PICK[step];
    for (let i = step; i < PICK.length; i++) delete ans[PICK[i].k];
    $('#pick').innerHTML = `<div class="pick-top"><span class="pick-n">ข้อ ${step + 1} จาก ${PICK.length}</span><div class="pick-steps">${PICK.map((_, i) => `<i class="${i <= step ? 'on' : ''}"></i>`).join('')}</div>${step ? '<button class="pick-back" type="button" id="pkb">‹ ย้อนกลับ</button>' : ''}</div>
      <p class="pick-q">${s.q}</p><div class="pick-opts n${s.o.length}">${s.o.map(([k, t, d]) => { const n = pickCount({ ...ans, [s.k]: k }); return `<button class="popt" type="button" data-k="${k}"${n ? '' : ' disabled'}><b>${t}</b><span>${n ? (d ? d + ' · ' : '') + n + ' รุ่น' : 'ไม่มีรุ่นที่ตรงในงาน'}</span></button>`; }).join('')}</div>`;
    $('#pkb')?.addEventListener('click', () => { step--; drawPick(); });
    $$('.popt', view).forEach(b => b.addEventListener('click', () => { ans[s.k] = b.dataset.k; if (++step < PICK.length) drawPick(); else location.hash = `mine-${ans.pt}-${ans.band}-${ans.use}`; }));
  };
  drawPick();
  $$('[data-band]', view).forEach(b => b.addEventListener('click', () => { S.f = { ...F0, band: b.dataset.band }; S.fLimit = 48; location.hash = 'cars'; }));
  $$('.ty', view).forEach(a => a.addEventListener('click', () => { S.f = { ...F0, body: [a.dataset.type] }; S.fLimit = 48; }));
  $$('[data-reset]', view).forEach(a => a.addEventListener('click', () => { S.f = { ...F0 }; S.fLimit = 48; }));
}

// ---------- car list ----------
const PTG = [['น้ำมัน', ['ICE', 'DIESEL']], ['ไฮบริด', ['HEV', 'MHEV']], ['ปลั๊กอินไฮบริด', ['PHEV', 'EREV']], ['ไฟฟ้า', ['BEV']]];
function cars() {
  const f = S.f, G = Object.fromEntries(PTG);
  const brands = Object.values(S.brands).filter(b => b.models).sort((a, b) => a.name.localeCompare(b.name));
  const bodies = Object.entries(BODY).filter(([k]) => S.models.some(m => m.bodyType === k));
  const pill = (attr, val, label, on) => `<button class="pill" type="button" ${attr}="${esc(val)}" aria-pressed="${on}">${label}</button>`;
  view.innerHTML = `<section class="band"><div class="layout">
   <aside class="filters" id="flt" aria-label="ตัวกรอง">
     <div class="row" style="justify-content:space-between"><h2 style="margin:0">กรองรถ</h2><button class="btn ghost sm" id="freset" type="button">ล้างทั้งหมด</button></div>
     <div class="fgroup"><b>งบประมาณ (ราคาในงาน)</b><div class="pills">${BANDS.map(([k, n]) => pill('data-band', k, n, f.band === k)).join('')}</div></div>
     <div class="fgroup"><b>ประเภทรถ</b><div class="pills">${bodies.map(([k, n]) => pill('data-fb', k, n, f.body.includes(k))).join('')}</div></div>
     <div class="fgroup"><b>พลังงาน</b><div class="pills">${PTG.map(([n]) => pill('data-fp', n, n, f.pts.includes(n))).join('')}</div></div>
     <div class="fgroup"><b>แบรนด์</b><select id="fbr" aria-label="แบรนด์"><option value="">ทุกแบรนด์</option>${brands.map(b => `<option value="${esc(b.id)}"${f.brand === b.id ? ' selected' : ''}>${esc(b.name)} (${b.models})</option>`).join('')}</select></div>
     <div class="fgroup"><b>จำนวนที่นั่ง</b><div class="pills">${[[0, 'ไม่จำกัด'], [5, '5 ที่นั่งขึ้นไป'], [7, '7 ที่นั่งขึ้นไป']].map(([n, t]) => pill('data-fs', n, t, f.seats === n)).join('')}</div></div>
     <div class="fgroup"><div class="pills">${pill('data-promo', 1, 'เฉพาะรุ่นที่มีส่วนลดในงาน', f.promo)}</div></div>
     <button class="btn ftoggle" id="fdone" type="button">ดูผลลัพธ์</button>
   </aside>
   <div>
     <div class="resbar"><h1 id="rc" style="margin:0"></h1>
       <div class="row"><button class="btn ghost sm ftoggle" id="fopen" type="button">ตัวกรอง</button>
       <select id="fsort" aria-label="เรียงตาม" style="width:auto"><option value="price">ราคาต่ำ → สูง</option><option value="priceD">ราคาสูง → ต่ำ</option><option value="disc">ส่วนลดมากสุด</option><option value="name">ชื่อ A–Z</option></select></div></div>
     <input class="inp" id="fq" type="search" value="${esc(f.q)}" placeholder="ค้นหารุ่นหรือแบรนด์" aria-label="ค้นหารุ่นหรือแบรนด์">
     <div class="row" id="active" style="margin:12px 0 18px"></div>
     <div class="grid" id="res"></div><div id="more" class="row" style="justify-content:center;margin-top:24px"></div>
   </div></div></section>`;
  $('#fsort').value = f.sort;
  const flt = $('#flt');
  const sync = () => {
    $$('[data-band]', flt).forEach(x => x.setAttribute('aria-pressed', f.band === x.dataset.band));
    $$('[data-fb]', flt).forEach(x => x.setAttribute('aria-pressed', f.body.includes(x.dataset.fb)));
    $$('[data-fp]', flt).forEach(x => x.setAttribute('aria-pressed', f.pts.includes(x.dataset.fp)));
    $$('[data-fs]', flt).forEach(x => x.setAttribute('aria-pressed', f.seats === +x.dataset.fs));
    $('[data-promo]', flt).setAttribute('aria-pressed', f.promo);
    $('#fbr').value = f.brand; if ($('#fq').value !== f.q) $('#fq').value = f.q;
  };
  const apply = () => {
    const band = BANDS.find(b => b[0] === f.band), q = f.q.trim().toLowerCase(), pts = f.pts.flatMap(n => G[n] || []);
    const list = S.models.filter(m => {
      if (f.ids && !f.ids.includes(m.id)) return false;
      if (q && !matchQ(m, q)) return false;
      if (f.brand && m.brandId !== f.brand) return false;
      if (f.body.length && !f.body.includes(m.bodyType)) return false;
      if (pts.length && !m.pts.some(p => pts.includes(p))) return false;
      if (band && !m.variants.some(v => { const p = vPrice(v); return p && p > band[2] && p <= band[3]; })) return false;
      if (f.seats && !m.variants.some(v => (v.specs.seats || 0) >= f.seats)) return false;
      if (f.promo && !m.maxDisc) return false;
      return true;
    });
    const S2 = { price: (a, b) => (a.netMin ?? 1e12) - (b.netMin ?? 1e12), priceD: (a, b) => (b.netMin ?? -1) - (a.netMin ?? -1), disc: (a, b) => b.maxDisc - a.maxDisc, name: (a, b) => fullName(a).localeCompare(fullName(b)) };
    list.sort(S2[f.sort] || S2.price);
    $('#rc').textContent = `รถ ${fmt(list.length)} รุ่น`;
    const chips = [];
    if (band) chips.push(['band', band[1]]);
    f.body.forEach(k => chips.push(['body:' + k, BODY[k]]));
    f.pts.forEach(k => chips.push(['pts:' + k, k]));
    if (f.brand) chips.push(['brand', S.brands[f.brand]?.name]);
    if (f.seats) chips.push(['seats', f.seats + ' ที่นั่งขึ้นไป']);
    if (f.promo) chips.push(['promo', 'มีส่วนลดในงาน']);
    if (q) chips.push(['q', `"${f.q}"`]);
    if (f.ids) chips.push(['ids', 'รายการจากโบรชัวร์ของคุณ']);
    $('#active').innerHTML = chips.length ? chips.map(([k, t]) => `<button class="fchip" type="button" data-clear="${esc(k)}" aria-label="เอาตัวกรอง ${esc(t)} ออก">${esc(t)} <span aria-hidden="true">×</span></button>`).join('') + (chips.length > 1 ? '<button class="fchip all" type="button" data-clear="all">ล้างทั้งหมด</button>' : '') : '<span class="muted small">ใช้ตัวกรองเพื่อเลือกงบ ประเภทรถ และพลังงาน แตะรูปรถเพื่อดูรายละเอียด</span>';
    $('#res').innerHTML = list.length ? list.slice(0, S.fLimit).map(x => card(x, band ? [band[2], band[3]] : null)).join('') : `<p class="empty">ไม่มีรุ่นที่ตรงกับตัวกรอง ลองเอาตัวกรองบางอันออก</p>`;
    $('#more').innerHTML = list.length > S.fLimit ? `<button class="btn ghost" id="mbtn" type="button">แสดงเพิ่มอีก ${Math.min(48, list.length - S.fLimit)} รุ่น (เหลือ ${list.length - S.fLimit})</button>` : '';
    $('#mbtn')?.addEventListener('click', () => { S.fLimit += 48; apply(); });
    $('#fdone').textContent = `ดูผลลัพธ์ ${fmt(list.length)} รุ่น`;
  };
  const changed = () => { S.fLimit = 48; sync(); apply(); };
  const toggle = (arr, v) => arr.includes(v) ? arr.filter(x => x !== v) : [...arr, v];
  flt.addEventListener('click', e => {
    const t = e.target.closest('button'); if (!t) return; const d = t.dataset;
    if (d.band) f.band = f.band === d.band ? '' : d.band;
    else if (d.fb) f.body = toggle(f.body, d.fb);
    else if (d.fp) f.pts = toggle(f.pts, d.fp);
    else if (d.fs != null) f.seats = +d.fs;
    else if (d.promo) f.promo = !f.promo;
    else if (t.id === 'freset') Object.assign(f, { ...F0, sort: f.sort });
    else if (t.id === 'fdone') { flt.classList.remove('open'); ovPop(); return; }
    else return;
    changed();
  });
  $('#active').addEventListener('click', e => {
    const k = e.target.closest('[data-clear]')?.dataset.clear; if (!k) return;
    if (k === 'all') Object.assign(f, { ...F0, sort: f.sort });
    else if (k.startsWith('body:')) f.body = f.body.filter(x => x !== k.slice(5));
    else if (k.startsWith('pts:')) f.pts = f.pts.filter(x => x !== k.slice(4));
    else if (k === 'seats') f.seats = 0; else if (k === 'promo') f.promo = false; else f[k] = '';
    changed();
  });
  let qt; $('#fq').addEventListener('input', e => { clearTimeout(qt); qt = setTimeout(() => { f.q = e.target.value; S.fLimit = 48; apply(); }, 200); });
  $('#fbr').addEventListener('change', e => { f.brand = e.target.value; changed(); });
  $('#fsort').addEventListener('change', e => { f.sort = e.target.value; apply(); });
  $('#fopen').addEventListener('click', () => { ovPush(); flt.classList.add('open'); });
  apply();
}

// ---------- car page ----------
function detail(m) {
  const b = brandOf(m), hasV = m.variants.length > 0, o = S.opts; let vi = defaultVariant(m);
  const sim = S.models.filter(x => x !== m && x.bodyType === m.bodyType && x.netMin && m.netMin && Math.abs(x.netMin - m.netMin) / m.netMin < 0.2).sort((a, c) => Math.abs(a.netMin - m.netMin) - Math.abs(c.netMin - m.netMin)).slice(0, 8);
  const status = { 'pre-sale': 'เปิดรับจอง', 'coming-soon': 'เร็ว ๆ นี้', concept: 'รถต้นแบบ' }[m.status];
  const srcs = [...new Set(m.variants.flatMap(v => [v.priceSource, v.promoSource]).filter(Boolean))];
  const lv = hasV ? m.variants[vi] : null, lp = lv ? vPrice(lv) : null, loff = lv && lv.net && lv.priceList && lv.net < lv.priceList;
  const lead = lp ? `<p class="lead-price">${m.variants.length > 1 ? 'เริ่มต้น ' : ''}<b class="num">${fmt(lp)}</b> บาท${loff ? ` <span class="was num">${fmt(lv.priceList)}</span> ลด ${fmt(lv.priceList - lv.net)}` : ''} · ผ่อนประมาณ ${fmt(installment(lp, o.down, o.loanYears, o.rate))} บาท/เดือน</p>` : '';
  view.innerHTML = `<section class="band"><div class="wrap fade">
    <a class="back" href="#cars" id="bk">‹ กลับ</a>
    <div class="dhead">${b.logo ? `<img src="${esc(b.logo)}" alt="" style="height:30px;width:auto">` : ''}<a href="#brand-${esc(b.id)}"><b>${esc(b.name)}</b></a>${boothChip(b)}${status ? `<span class="chip">${status}</span>` : ''}${m.newAtShow ? '<span class="chip on">เปิดตัวในงาน</span>' : m.atShow ? '<span class="chip">จัดแสดงในงาน</span>' : ''}${m.origin ? `<span class="chip">${esc(m.origin)}</span>` : ''}</div>
    <h1>${esc(m.name)}${m.nameTh ? ` <span class="muted" style="font-size:.5em;font-weight:500">${esc(m.nameTh)}</span>` : ''}</h1>
    ${lead}
    <div class="row" style="margin-bottom:16px"><button class="btn ghost sm" type="button" data-fav="${esc(m.id)}" aria-pressed="${S.fav.has(m.id)}">♡ บันทึกไว้ดูในงาน</button>${hasV ? `<button class="btn ghost sm" type="button" data-cmp="${esc(m.id)}" aria-pressed="${S.cmp.some(c => c.m === m.id)}">+ เพิ่มเข้าเทียบ</button>` : ''}<a class="btn sm" href="#map" data-booth="${esc(b.id)}">ดูตำแหน่งบูธ ${esc(b.booth)}</a></div>
    ${m.images.length ? `<div class="gal" id="gal">${m.images.map((im, i) => `<button type="button" data-i="${i}" aria-label="ขยายภาพ ${i + 1}">${imgTag(m, i, true)}</button>`).join('')}</div>${m.images.length > 1 ? `<div class="galnav"><span class="small muted" style="margin-right:auto">${m.images.length} ภาพ · แตะภาพเพื่อขยาย</span><button class="btn ghost sm" type="button" id="gp" aria-label="ภาพก่อนหน้า">‹</button><button class="btn ghost sm" type="button" id="gn" aria-label="ภาพถัดไป">›</button></div>` : ''}` : `<div class="panel noimg">${placeholder(m)}<span class="muted small">ยังไม่มีภาพของรุ่นนี้</span></div>`}
    <div class="two car" style="margin-top:20px">
      <div>
        ${hasV ? `<div class="panel" id="pv"><h3>${m.variants.length > 1 ? 'เลือกรุ่นย่อย' : 'รุ่นย่อยและราคา'} <span class="small muted">${m.variants.length} รุ่นย่อย</span></h3><div class="scroll"><table class="stack-t" id="vt"></table></div></div>`
      : `<div class="panel" id="pv"><h3>ราคาและรุ่นย่อย</h3><p class="muted" style="margin:0">${m.status === 'concept' ? 'รถต้นแบบสำหรับจัดแสดง ยังไม่มีราคาจำหน่าย' : 'ผู้ผลิตยังไม่ประกาศรุ่นย่อยและราคาในไทย สอบถามที่บูธได้โดยตรง'}</p></div>`}
        ${m.highlights.length ? `<div class="panel hl"><h3>จุดเด่น</h3><ul>${m.highlights.map(h => `<li>${esc(h)}</li>`).join('')}</ul></div>` : ''}
        ${hasV ? `<div class="panel specp"><h3>สเปค <span class="small muted" id="specv"></span></h3><div class="scroll"><table id="spec"></table></div></div>` : ''}
      </div>
      <div>
        ${hasV ? `<div class="panel" id="pricep"></div><div class="panel calc" id="calc"></div><div class="panel" id="costp"></div>` : ''}
        <div class="panel warp"><h3>การรับประกัน</h3>${warrantyHTML(m.warranty)}</div>
        <div class="panel boothp"><h3>ตำแหน่งบูธ ${esc(b.booth)} <span class="small muted">Challenger ${b.hall}</span></h3><div id="mini"></div></div>
      </div>
    </div>
    ${sim.length ? `<div class="sec-h" style="margin-top:14px"><h2>รถประเภทเดียวกัน ราคาใกล้กัน</h2></div><div class="hscroll">${sim.map(card).join('')}</div>` : ''}
    <details class="panel" style="margin-top:18px"><summary>แหล่งที่มาข้อมูลและเครดิตภาพ</summary>
      <ul class="small">${srcs.map(u => `<li><a href="${esc(safeUrl(u))}" target="_blank" rel="noopener">${esc(u)}</a></li>`).join('')}
      ${m.images.map((im, i) => `<li>ภาพ ${i + 1}: ${esc(im.cr || '')} ${im.src ? `<a href="${esc(safeUrl(im.src))}" target="_blank" rel="noopener">ที่มา</a>` : ''}</li>`).join('')}</ul>
      ${b.notes ? `<p class="small muted">หมายเหตุผู้รวบรวม: ${esc(b.notes)}</p>` : ''}</details>
  </div></section>`;
  $('#bk').addEventListener('click', e => { if (navCount > 0) { e.preventDefault(); history.back(); } });
  const gal = $('#gal');
  if (gal) {
    gal.addEventListener('click', e => { const t = e.target.closest('[data-i]'); if (t) lightbox(m, +t.dataset.i); });
    const step = d => gal.scrollBy({ left: d * gal.clientWidth * 0.9, behavior: 'smooth' });
    $('#gp')?.addEventListener('click', () => step(-1)); $('#gn')?.addEventListener('click', () => step(1));
  }
  if (hasV) {
    $('#calc').innerHTML = `<h3>ค่างวดโดยประมาณ</h3><div id="cBody"><div class="out num"><span id="cMo"></span> <span style="font-size:.5em">บาท/เดือน</span></div><div class="small muted" id="cSub"></div>
      <label for="cDownI">เงินดาวน์ <b id="cDown"></b></label><input id="cDownI" type="range" min="0" max="60" step="5" value="${o.down}" data-k="down">
      <label for="cYearI">ระยะผ่อน <b id="cYear"></b></label><input id="cYearI" type="range" min="1" max="7" step="1" value="${o.loanYears}" data-k="loanYears">
      <label for="cRateI">ดอกเบี้ยต่อปี <b id="cRate"></b></label><input id="cRateI" type="range" min="0" max="7" step="0.01" value="${o.rate}" data-k="rate">
      <p class="small muted" id="cNote" style="margin:8px 0 0"></p></div><p class="muted" id="cNone" hidden>รุ่นย่อยนี้ยังไม่ประกาศราคา</p>`;
    const calcUpd = () => {
      const v = m.variants[vi], price = vPrice(v);
      $('#cBody').hidden = !price; $('#cNone').hidden = !!price; if (!price) return;
      $('#cMo').textContent = fmt(installment(price, o.down, o.loanYears, o.rate));
      $('#cSub').textContent = `เงินดาวน์ ${fmt(price * o.down / 100)} บาท · ยอดจัด ${fmt(price * (1 - o.down / 100))} บาท`;
      $('#cDown').textContent = o.down + '%'; $('#cYear').textContent = `${o.loanYears} ปี (${o.loanYears * 12} งวด)`; $('#cRate').textContent = o.rate + '%';
      $('#cNote').textContent = (v.financeText ? 'โปรไฟแนนซ์ของรุ่นนี้: ' + v.financeText + ' · ' : '') + 'คิดแบบดอกเบี้ยคงที่ ตัวเลขจริงขึ้นกับไฟแนนซ์';
    };
    const costs = () => {
      const v = m.variants[vi], price = vPrice(v), t = tco(v, m, o), ins = insuranceEstimate(v.priceList || price, v.powertrain, m.bodyType);
      if (!t) { $('#costp').innerHTML = '<h3>ประกันภัยและค่าใช้จ่าย</h3><p class="muted" style="margin:0">คำนวณได้เมื่อมีราคา</p>'; return; }
      $('#costp').innerHTML = `<h3>ประกันภัยและค่าใช้จ่าย</h3>
        <dl class="kv"><dt>ประกันชั้น 1 ปีแรก (ประมาณ)</dt><dd class="num">${ins ? fmt(ins[0]) + '–' + fmt(ins[1]) + ' บาท' : '–'}${v.freeIns ? `<br><b style="color:var(--good)">ค่ายแถมฟรี ${v.freeIns} ปี</b>` : ''}</dd>
        <dt>พ.ร.บ. ต่อปี</dt><dd class="num">${fmt(compulsory(m.bodyType, v.specs.seats))} บาท</dd>
        <dt>ภาษีรถต่อปี (ประมาณ)</dt><dd class="num">${fmt(roadTax(v, m.bodyType))} บาท</dd>
        <dt>ค่าพลังงานต่อเดือน</dt><dd class="num">${fmt(t.parts.energy / o.years / 12)} บาท<br><span class="muted small">${esc(t.energyNote)}</span></dd></dl>
        <p style="margin:14px 0 4px">รวมค่าใช้จ่าย 5 ปี ประมาณ <b class="num">${fmt(t.total)}</b> บาท</p>
        <div class="stack">${Object.entries(t.parts).map(([k, x]) => `<i style="width:${x / t.total * 100}%;background:${TCO_LABEL[k][1]}" title="${TCO_LABEL[k][0]} ${fmt(x)}"></i>`).join('')}</div>
        <div class="legend">${Object.entries(t.parts).map(([k, x]) => `<span><i style="background:${TCO_LABEL[k][1]}"></i>${TCO_LABEL[k][0]} ${short(x)}</span>`).join('')}</div>
        <p class="small muted" style="margin:10px 0 0">สมมติวิ่ง ${fmt(o.kmYear)} กม./ปี ไม่รวมค่าเสื่อมราคา เบี้ยประกันจริงขึ้นกับผู้ขับและทุนประกัน <a href="#info">วิธีคำนวณ</a></p>`;
    };
    const renderV = () => {
      const v = m.variants[vi]; S.vsel[m.id] = vi;
      $('#vt').innerHTML = `<thead><tr><th>รุ่นย่อย</th><th>พลังงาน</th><th class="n">ราคาปกติ</th><th class="n">ราคาในงาน</th></tr></thead><tbody>${m.variants.map((x, i) => [x, i]).sort((p, q) => (vPrice(p[0]) ?? 1e12) - (vPrice(q[0]) ?? 1e12)).map(([x, i]) => `<tr class="${i === vi ? 'sel' : ''}" data-v="${i}"><td data-l="รุ่นย่อย"><label><input type="radio" name="vsel" ${i === vi ? 'checked' : ''}> ${esc(x.name)}</label></td><td data-l="พลังงาน">${ptChip(x.powertrain)}</td><td class="n" data-l="ราคาปกติ">${x.priceList ? fmt(x.priceList) : 'ยังไม่ประกาศ'}</td><td class="n" data-l="ราคาในงาน">${x.net && x.net < x.priceList ? `<b style="color:var(--acc-ink)">${fmt(x.net)}</b>` : x.priceList ? '<span class="muted">เท่าราคาปกติ</span>' : '–'}</td></tr>`).join('')}</tbody>`;
      $('#specv').textContent = v.name;
      $('#spec').innerHTML = SPEC_ROWS.map(([g, rows]) => { const tr = rows.filter(r => specText(v, r, ADAS) !== '–'); return tr.length ? `<tr class="grp"><td colspan="2">${g}</td></tr>` + tr.map(r => `<tr><td>${r[1]}</td><td class="${r[3] === 'n' ? 'n' : ''}">${esc(specText(v, r, ADAS))}</td></tr>`).join('') : ''; }).join('') || '<tr><td class="muted">ยังไม่มีข้อมูลสเปคของรุ่นย่อยนี้</td></tr>';
      const off = v.net && v.priceList && v.net < v.priceList;
      $('#pricep').innerHTML = `<h3>${esc(v.name)}</h3>
        ${v.priceList ? (off ? `<div class="small muted">ราคาในงาน หลังหักส่วนลดเงินสด</div><div class="big" style="color:var(--acc-ink)">${fmt(v.net)} <span class="unit">บาท</span></div><div>ราคาปกติ <span class="was num">${fmt(v.priceList)}</span> · ประหยัด <b>${fmt(v.priceList - v.net)}</b> บาท</div>` : `<div class="small muted">ราคาจำหน่าย</div><div class="big">${fmt(v.priceList)} <span class="unit">บาท</span></div>`) : '<p class="muted">ยังไม่ประกาศราคา</p>'}
        ${v.promoText ? `<div class="promo" style="margin-top:12px"><b>โปรในงาน</b><br>${esc(v.promoText)}</div>` : '<p class="small muted" style="margin:12px 0 0">ยังไม่พบโปรเฉพาะรุ่นนี้ สอบถามที่บูธได้</p>'}
        ${v.freeIns || v.financeText || v.gifts ? `<dl class="kv" style="margin-top:12px">${v.freeIns ? `<dt>ประกันชั้น 1 ฟรี</dt><dd>${v.freeIns} ปี</dd>` : ''}${v.financeText ? `<dt>ไฟแนนซ์</dt><dd>${esc(v.financeText)}</dd>` : ''}${v.gifts ? `<dt>ของแถม</dt><dd>${esc(v.gifts)}</dd>` : ''}</dl>` : ''}
        <p class="small muted" style="margin:10px 0 0">${v.asOf ? 'ข้อมูล ณ ' + esc(v.asOf) + ' · ' : ''}${v.promoSource ? `<a href="${esc(safeUrl(v.promoSource))}" target="_blank" rel="noopener">ที่มาโปร</a> · ` : ''}${v.priceSource ? `<a href="${esc(safeUrl(v.priceSource))}" target="_blank" rel="noopener">ที่มาราคา</a> · ` : ''}ยืนยันกับเซลส์ที่บูธอีกครั้ง</p>`;
      calcUpd(); costs();
    };
    $$('#calc input').forEach(i => i.addEventListener('input', () => { o[i.dataset.k] = +i.value; saveOpts(); calcUpd(); costs(); }));
    $('#vt').addEventListener('click', e => { const r = e.target.closest('[data-v]'); if (r && +r.dataset.v !== vi) { vi = +r.dataset.v; renderV(); if (innerWidth < 861) { toast('เลือกรุ่น ' + m.variants[vi].name + ' แล้ว'); $('#pricep').scrollIntoView({ behavior: 'smooth', block: 'start' }); } } });
    renderV();
  }
  const mini = mountMap($('#mini'), { highlight: new Set([S.boothOf[b.id]]), height: 240, onPick: id => S.brands[id] && (location.hash = 'brand-' + id) });
  return () => mini.destroy();
}

// ---------- search, lightbox, global ----------
function bindGlobal() {
  const onScroll = () => document.body.classList.toggle('scrolled', scrollY > 24);
  addEventListener('scroll', onScroll, { passive: true }); onScroll();
  const sh = $('#searchSheet'), q = $('#q'), res = $('#qres');
  const close = () => { sh.hidden = true; };
  const render = t => {
    t = t.trim().toLowerCase();
    const list = (t ? S.models.filter(m => matchQ(m, t)) : S.models.filter(m => m.maxDisc && m.images.length).sort((a, b) => b.maxDisc - a.maxDisc).slice(0, 8)).slice(0, 30);
    res.innerHTML = (t ? '' : '<p class="small muted">ตัวอย่าง: รุ่นที่มีส่วนลดในงาน</p>') + (list.map(m => `<a href="#car-${esc(m.id)}">${m.images[0] ? `<img src="${esc(m.images[0].t)}" alt="" loading="lazy">` : `<span style="width:76px;flex:none">${placeholder(m)}</span>`}<span><b>${esc(fullName(m))}</b><br><span class="small muted">${m.netMin ? 'เริ่ม ' + fmt(m.netMin) + ' บาท' : 'ยังไม่ประกาศราคา'} · บูธ ${esc(brandOf(m).booth)}</span></span></a>`).join('') || '<p class="empty">ไม่พบรุ่นที่ค้นหา ลองพิมพ์ชื่อแบรนด์หรือประเภทรถ</p>');
  };
  $('#openSearch').addEventListener('click', () => { ovPush(); sh.hidden = false; q.value = ''; render(''); setTimeout(() => q.focus(), 30); });
  q.addEventListener('input', () => render(q.value));
  q.addEventListener('keydown', e => { if (e.key === 'Enter') { const a = res.querySelector('a'); if (a) { location.hash = a.getAttribute('href').slice(1); close(); } } });
  res.addEventListener('click', e => { if (e.target.closest('a')) close(); });
  document.addEventListener('click', e => { if (e.target.closest('[data-close]') || e.target.classList.contains('sheet')) { e.target.closest('.sheet').hidden = true; ovPop(); } });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && $$('.sheet').some(s => !s.hidden)) { closeOverlays(); ovPop(); }
    if (!$('#lightbox').hidden && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) $(e.key === 'ArrowLeft' ? '#lbPrev' : '#lbNext').click();
  });
  $$('[data-nav="cars"]').forEach(a => a.addEventListener('click', () => { if (location.hash === '#cars') return; }));
}
let lb = { m: null, i: 0 };
function lightbox(m, i) {
  lb = { m, i }; ovPush(); $('#lightbox').hidden = false; showLb();
  $('#lbPrev').onclick = () => { lb.i = (lb.i - 1 + m.images.length) % m.images.length; showLb(); };
  $('#lbNext').onclick = () => { lb.i = (lb.i + 1) % m.images.length; showLb(); };
  $('.lb-nav').style.display = m.images.length > 1 ? '' : 'none';
}
function showLb() { const im = lb.m.images[lb.i]; $('#lbImg').src = im.f; $('#lbImg').alt = lb.m.name; $('#lbCap').textContent = `${lb.i + 1}/${lb.m.images.length}${im.cr ? ' · ภาพ: ' + im.cr : ''}`; }
