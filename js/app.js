// ExpoHop — router, home, browse, car detail, search, lightbox.
import { $, $$, esc, fmt, baht, short, clamp, store, toast, safeUrl, PT, PT_GROUP, PT_COLOR, BODY, ADAS, ptChip, boothChip, insuranceEstimate, compulsory, roadTax, energyYear, installment, tco, TCO_LABEL } from './util.js';
import { fullName, S, loadData, brandOf, vPrice, defaultVariant, hasPrice, card, priceBlock, imgTag, placeholder, bindCardActions, mountMap, SPEC_ROWS, specText, saveOpts, ICONS, budgetFromSlider, sliderFromBudget, warrantyHTML } from './core.js';
import { planTour } from './route.js';
import { mapSVG } from './map2d.js';
import * as more from './more.js';

const view = $('#view');
let cleanup = null;

// ---------- boot ----------
(async () => {
  try {
    await loadData(n => { $('#bootBar').style.width = Math.min(96, 4 + n / 25000) + '%'; $('#bootMsg').textContent = `รับข้อมูลแล้ว ${(n / 1024).toFixed(0)} KB`; });
    const d = new Date(S.data.generatedAt);
    $('#dataStamp').textContent = 'อัปเดตข้อมูล ' + d.toLocaleString('th-TH', { dateStyle: 'medium', timeStyle: 'short' });
    bindCardActions();
    bindGlobal();
    route();
    addEventListener('hashchange', route);
    if ('serviceWorker' in navigator && !/claude|anthropic/.test(location.hostname)) navigator.serviceWorker.register('sw.js').catch(() => { });
  } catch (e) {
    view.innerHTML = `<section class="band boot"><h1>โหลดข้อมูลไม่สำเร็จ</h1><p class="muted">${esc(e.message)}</p><button class="btn" onclick="location.reload()">ลองใหม่</button></section>`;
  }
})();

function route() {
  const h = decodeURIComponent(location.hash.slice(1)) || 'home';
  cleanup?.(); cleanup = null;
  document.body.classList.toggle('on-hero', h === 'home');
  const nav = h.startsWith('car-') ? 'cars' : h.startsWith('brand-') ? 'cars' : h;
  $$('[data-nav]').forEach(a => a.dataset.nav === nav ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  const R = {
    home, cars, plan: more.plan, map: more.map, compare: more.compare, deals: more.deals, brands: more.brands, quiz: more.quiz, info: more.info
  };
  let out;
  if (h.startsWith('car-') && S.byId[h.slice(4)]) out = detail(S.byId[h.slice(4)]);
  else if (h.startsWith('brand-') && S.brands[h.slice(6)]) out = more.brandPage(S.brands[h.slice(6)]);
  else out = (R[h] || home)();
  cleanup = out || null;
  scrollTo({ top: 0, behavior: 'instant' });
  document.title = (h === 'home' ? 'ExpoHop · Motor Expo 2026' : (view.querySelector('h1')?.textContent || 'ExpoHop') + ' · ExpoHop');
}
export { route };

// ---------- home ----------


function home() {
  const ms = S.models, priced = ms.filter(hasPrice);
  const nBrands = Object.values(S.brands).filter(b => b.models).length;
  const nVar = ms.reduce((s, m) => s + m.variants.length, 0), nImg = ms.reduce((s, m) => s + m.images.length, 0);
  const deals = [...priced].filter(m => m.maxDisc > 0).sort((a, b) => b.maxDisc - a.maxDisc).slice(0, 12);
  const fresh = ms.filter(m => m.newAtShow && m.images.length).slice(0, 12);
  const end = new Date(2026, 11, 13, 22), now = new Date(), days = Math.max(0, Math.ceil((end - now) / 864e5));
  const evTax = Math.max(0, Math.ceil((new Date(2027, 0, 1) - now) / 864e5));
  const budget = store.get('budget', 1000000), top = deals[0];
  const TYPES = [['suv', 'SUV'], ['sedan', 'ซีดาน'], ['hatchback', 'แฮทช์แบ็ก'], ['mpv', 'MPV 7 ที่นั่ง'], ['pickup', 'กระบะ'], ['ppv', 'PPV'], ['coupe', 'สปอร์ต'], ['van', 'รถตู้']];
  const brandsAZ = Object.values(S.brands).sort((a, b) => a.name.localeCompare(b.name));
  const marq = brandsAZ.map(b => `<a href="#brand-${esc(b.id)}">${esc(b.name)}</a>`).join('');
  view.innerHTML = `
  <section class="hero">
    <div class="hero-bg"><img src="img/ui/hero-b.webp" alt="" fetchpriority="high"></div>
    <div class="hero-in">
      <div class="hero-grid">
        <div>
          <p class="live"><i></i>Motor Expo 2026 ${days > 0 ? `กำลังจัดอยู่ · เหลืออีก ${days} วัน` : '· 2–13 ธ.ค. 2569'}</p>
          <h1 class="display">รู้ก่อนเดิน<br>บูธไหนคุ้มสุด</h1>
          <p class="lede">ราคาปกติเทียบราคาโปรในงานของรถ ${fmt(ms.length)} รุ่น พร้อมสเปค ประกัน การรับประกัน และเส้นทางเดินตามงบของคุณ ใช้ฟรี ไม่มีโฆษณา</p>
        </div>
        <form class="budget" id="bq">
          <label for="bqr">งบของคุณ หลังหักโปร</label>
          <span class="budget-out" id="bqo">${baht(budget)}</span>
          <input type="range" id="bqr" min="0" max="100" step="0.5" value="${sliderFromBudget(budget)}" aria-describedby="bqo">
          <span class="small" id="bqn" style="color:rgb(255 255 255/.7)"></span>
          <button class="btn" type="submit">วางแผนเดินงานตามงบนี้ <span class="arr">→</span></button>
          <a class="btn ghost" href="#quiz">ยังไม่แน่ใจ ช่วยเลือกใน 5 ข้อ</a>
        </form>
      </div>
      <div class="hero-stats">
        <div><b>${fmt(ms.length)}</b><span>รุ่นรถในงาน</span></div>
        <div><b>${nBrands}</b><span>แบรนด์</span></div>
        <div><b>${fmt(nVar)}</b><span>รุ่นย่อยพร้อมราคา</span></div>
        <div><b>${fmt(nImg)}</b><span>ภาพรถ</span></div>
      </div>
    </div>
  </section>
  <div class="marq" aria-label="แบรนด์ในงาน"><div>${marq}${marq}</div></div>
  <section class="band"><div class="wrap">
    <div class="sec-h rv"><h2>ครบทุกเรื่อง ก่อนเซ็นใบจอง</h2><span class="muted">2–13 ธ.ค. 2569 · IMPACT Challenger 1–3 · จ.–ศ. 12:00–22:00 · ส.–อา. 11:00–22:00</span></div>
    <div class="bento">
      <a class="bt a rv" href="#plan"><div class="tilt" id="heroMap" aria-hidden="true"></div><span class="go">↗</span><h3>แผนเดินงานตามงบ</h3><p>บอกงบหรือค่างวดที่ไหว รับลำดับบูธที่เดินสั้นที่สุด รถที่ควรดูในแต่ละบูธ และเวลาเดิน บนแผนที่ 2D และ 3D</p></a>
      <a class="bt b rv" href="#quiz"><span class="go">↗</span><span class="huge">5 ข้อ</span><h3>ช่วยเลือกรถที่ใช่</h3><p>ตอบจากการใช้ชีวิตจริง ได้รุ่นที่ควรไปดูพร้อมเหตุผล</p></a>
      <a class="bt c rv" href="#compare"><span class="go">↗</span><div class="bars" aria-hidden="true"><i style="width:92%"></i><i style="width:64%"></i><i style="width:78%"></i></div><h3>เทียบทุกมิติ</h3><p>ราคา โปร สเปค ประกัน การรับประกัน ค่าใช้จ่าย 5 ปี พร้อมกันสูงสุด 4 คัน</p></a>
      <a class="bt d rv" href="#deals"><span class="go">↗</span><span class="huge">−${top ? short(top.maxDisc) : '0'}</span><h3>ส่วนลดสูงสุดตอนนี้</h3><p>${top ? esc(fullName(top)) + ' · ' : ''}ดูโปรทุกรุ่นย่อยในงาน</p></a>
      <a class="bt e rv" href="#info"><span class="go">↗</span><span class="huge">${evTax} วัน</span><h3>ก่อนภาษี EV นำเข้าเปลี่ยน</h3><p>โครงสร้างใหม่เริ่ม 1 ม.ค. 2570 เหตุผลที่โปรช่วงนี้แรง</p></a>
      <a class="bt f rv" href="#map"><span class="go">↗</span><span class="huge">3D</span><h3>แผนที่บูธทั้งฮอลล์</h3><p>แตะบูธเพื่อดูรถทุกคันและโปรของค่ายนั้น</p></a>
    </div>
  </div></section>
  <section class="band nt"><div class="wrap">
    <div class="sec-h rv"><h2>เริ่มจากแบบรถที่ใช่</h2><a href="#cars">รถทั้งหมด</a></div>
    <div class="types">${TYPES.map(([k, n]) => { const l = priced.filter(m => m.bodyType === k); return l.length ? `<a class="ty" href="#cars" data-type="${k}"><img src="img/ui/type-${k}.webp" alt="" loading="lazy"><b>${n}</b><span>${l.length} รุ่น · เริ่ม ${short(Math.min(...l.map(m => m.netMin)))} บาท</span></a>` : ''; }).join('')}</div>
  </div></section>
  ${deals.length ? `<section class="band nt"><div class="wrap"><div class="sec-h rv"><h2>ส่วนลดเงินสดมากที่สุด</h2><a href="#deals">โปรทั้งหมด</a></div><div class="hscroll">${deals.map(card).join('')}</div></div></section>` : ''}
  <section class="band nt"><div class="wrap">
    <div class="sec-h rv"><h2>งบเท่านี้ ได้รถแบบไหน</h2><span class="muted small">ราคาเริ่มต้นในงานของทุกรุ่น แยกตามพลังงาน · แตะจุดเพื่อเปิดรุ่นนั้น</span></div>
    <div class="fig" id="dist" style="background:var(--soft);min-height:320px"></div>
  </div></section>
  ${fresh.length ? `<section class="band nt"><div class="wrap"><div class="sec-h rv"><h2>เปิดตัวใหม่ในงาน</h2><a href="#cars">รถทั้งหมด</a></div><div class="hscroll">${fresh.map(card).join('')}</div></div></section>` : ''}
  <section class="band nt"><div class="wrap"><div class="sec-h rv"><h2>${brandsAZ.length} แบรนด์ในงาน</h2><a href="#brands">ดูโปรแต่ละค่าย</a></div>
    <div class="bwall">${brandsAZ.map(b => `<a class="bw" href="#brand-${esc(b.id)}"><b>${esc(b.name)}</b><span>บูธ ${esc(b.booth)} · ฮอลล์ ${b.hall}${b.models ? ' · ' + b.models + ' รุ่น' : ''}</span></a>`).join('')}</div>
  </div></section>`;
  // budget box
  const r = $('#bqr'), o = $('#bqo'), n = $('#bqn');
  const upd = () => { const b = budgetFromSlider(+r.value); o.textContent = baht(b); const c = S.models.filter(m => m.netMin && m.netMin <= b && m.netMin >= b * 0.55).length; n.textContent = `${c} รุ่นในช่วง ${short(b * 0.55)}–${short(b)} บาท`; };
  r.addEventListener('input', upd); upd();
  $('#bq').addEventListener('submit', e => { e.preventDefault(); store.set('budget', budgetFromSlider(+r.value)); S.planPreset = { budget: budgetFromSlider(+r.value) }; location.hash = 'plan'; });
  $$('.ty').forEach(a => a.addEventListener('click', () => store.set('f', { body: [a.dataset.type] })));
  // live tilted map with a sample route through the biggest-discount booths
  const ids = [...new Set(deals.map(m => S.boothOf[m.brandId]))].slice(0, 6);
  const t = ids.length > 1 ? planTour(ids, 'E2') : null;
  const stops = {}; t?.order.forEach((id, i) => stops[id] = i + 1);
  $('#heroMap').innerHTML = mapSVG({ booths: S.mapBooths, extras: S.extras, entrances: S.data.entrances, route: t, stops, tilt: true, startGate: 'E2' });
  // price distribution
  const fig = $('#dist');
  const rows = [['น้ำมัน', ['ICE', 'DIESEL']], ['ไฮบริด', ['HEV', 'MHEV']], ['ปลั๊กอิน', ['PHEV', 'EREV']], ['EV', ['BEV']]];
  const dots = priced.map(m => { const v = m.variants.reduce((a, x) => (vPrice(x) ?? 1e12) < (vPrice(a) ?? 1e12) ? x : a, m.variants[0]); return { m, p: vPrice(v), pt: v.powertrain }; }).filter(d => d.p);
  const draw = () => {
    const W = fig.clientWidth, H = fig.clientHeight, L = W < 520 ? 62 : 96, R = 20, T = 22, B = 38, lo = Math.log(250000), hi = Math.log(Math.max(15e6, ...dots.map(d => d.p)));
    const X = p => L + (Math.log(p) - lo) / (hi - lo) * (W - L - R), rh = (H - T - B) / rows.length;
    let s = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="กราฟราคาเริ่มต้นแยกตามพลังงาน" font-family="Archivo, Anuphan, sans-serif">`;
    const ticks = W < 520 ? [5e5, 1e6, 3e6, 1e7] : [3e5, 5e5, 1e6, 2e6, 3e6, 5e6, 1e7];
    for (const tk of ticks) s += `<line x1="${X(tk)}" x2="${X(tk)}" y1="${T}" y2="${H - B}" stroke="var(--line)"/><text x="${X(tk)}" y="${H - 14}" font-size="12" text-anchor="middle" fill="var(--mut)">${short(tk)}</text>`;
    rows.forEach(([name, pts], i) => {
      const y0 = T + i * rh + rh / 2;
      s += `<text x="12" y="${y0}" font-size="${W < 520 ? 12.5 : 15}" dominant-baseline="middle" fill="var(--ink)" font-weight="700">${name}</text>`;
      dots.filter(d => pts.includes(d.pt)).forEach((d, j) => {
        const jy = ((j * 37) % 11 - 5) / 5 * rh * 0.3;
        s += `<a href="#car-${esc(d.m.id)}"><circle cx="${X(d.p).toFixed(1)}" cy="${(y0 + jy).toFixed(1)}" r="${W < 520 ? 4.5 : 6.5}" fill="${PT_COLOR[d.pt]}" fill-opacity=".8" stroke="var(--soft)" stroke-width="1.5"><title>${esc(fullName(d.m))} · ${fmt(d.p)} บาท</title></circle></a>`;
      });
    });
    fig.innerHTML = s + '</svg>';
  };
  const ro = new ResizeObserver(draw); ro.observe(fig);
  return () => ro.disconnect();
}

// ---------- browse ----------
const F0 = { q: '', pts: [], body: [], brand: '', max: 100, min: 0, seats: 0, promo: false, show: false, sort: 'price' };
function cars() {
  const f = { ...F0, ...store.get('f', {}) };
  const brands = Object.values(S.brands).filter(b => b.models).sort((a, b) => a.name.localeCompare(b.name));
  const ptG = [['น้ำมัน', ['ICE', 'DIESEL']], ['ไฮบริด', ['HEV', 'MHEV']], ['ปลั๊กอิน', ['PHEV', 'EREV']], ['EV', ['BEV']]];
  const bodies = Object.entries(BODY).filter(([k]) => S.models.some(m => m.bodyType === k));
  view.innerHTML = `<section class="band"><div class="layout">
   <aside class="filters" id="flt" aria-label="ตัวกรอง">
     <div class="row" style="justify-content:space-between"><h2 style="margin:0">ตัวกรอง</h2><button class="btn ghost sm" id="freset">ล้าง</button></div>
     <div class="fgroup"><b>ค้นหา</b><input class="inp" id="fq" type="search" value="${esc(f.q)}" placeholder="รุ่น แบรนด์ หรือคำค้น"></div>
     <div class="fgroup"><b>ราคาในงาน: <span id="fbo"></span></b><input type="range" id="fmin" min="0" max="100" step="1" value="${f.min}" aria-label="ราคาต่ำสุด"><input type="range" id="fmax" min="0" max="100" step="1" value="${f.max}" aria-label="ราคาสูงสุด"></div>
     <div class="fgroup"><b>พลังงาน</b><div class="pills">${ptG.map(([n]) => `<button class="pill" data-fp="${n}" aria-pressed="${f.pts.includes(n)}">${n}</button>`).join('')}</div></div>
     <div class="fgroup"><b>ตัวถัง</b><div class="pills">${bodies.map(([k, n]) => `<button class="pill" data-fb="${k}" aria-pressed="${f.body.includes(k)}">${n}</button>`).join('')}</div></div>
     <div class="fgroup"><b>แบรนด์</b><select id="fbr"><option value="">ทุกแบรนด์</option>${brands.map(b => `<option value="${esc(b.id)}"${f.brand === b.id ? ' selected' : ''}>${esc(b.name)} (${b.models})</option>`).join('')}</select></div>
     <div class="fgroup"><b>ที่นั่งอย่างน้อย</b><div class="pills">${[0, 5, 7].map(n => `<button class="pill" data-fs="${n}" aria-pressed="${f.seats === n}">${n ? n + '+' : 'ไม่จำกัด'}</button>`).join('')}</div></div>
     <div class="fgroup"><div class="pills"><button class="pill" id="fpr" aria-pressed="${f.promo}">มีโปรในงาน</button><button class="pill" id="fsh" aria-pressed="${f.show}">ยืนยันว่าจัดแสดงในงาน</button></div></div>
     <button class="btn ftoggle" id="fdone">ดูผลลัพธ์</button>
   </aside>
   <div>
     <div class="resbar"><h1 style="margin:0;font-size:clamp(24px,3.4vw,34px)" id="rc"></h1>
       <div class="row"><button class="btn ghost sm ftoggle" id="fopen">ตัวกรอง</button>
       <select id="fsort" aria-label="เรียงตาม" style="width:auto"><option value="price">ราคาถูก → แพง</option><option value="priceD">ราคาแพง → ถูก</option><option value="disc">ส่วนลดมากสุด</option><option value="power">แรงสุด</option><option value="range">วิ่งไกลสุด (EV)</option><option value="name">ชื่อ A–Z</option></select></div></div>
     <div class="grid" id="res"></div><div id="more" class="row" style="justify-content:center;margin-top:16px"></div>
   </div></div></section>`;
  $('#fsort').value = f.sort;
  const g = { ...Object.fromEntries(ptG) };
  let limit = 48;
  const apply = () => {
    store.set('f', f);
    const lo = f.min ? budgetFromSlider(f.min) : 0, hi = f.max >= 100 ? Infinity : budgetFromSlider(f.max);
    $('#fbo').textContent = `${lo ? short(lo) : '0'} – ${hi === Infinity ? 'ไม่จำกัด' : short(hi)}`;
    const q = f.q.trim().toLowerCase(), pts = f.pts.flatMap(n => g[n]);
    let list = S.models.filter(m => {
      const b = brandOf(m);
      if (q && !(`${b.name} ${b.nameTh || ''} ${m.name} ${m.nameTh || ''} ${m.segment || ''} ${BODY[m.bodyType] || ''}`.toLowerCase().includes(q))) return false;
      if (f.brand && m.brandId !== f.brand) return false;
      if (f.body.length && !f.body.includes(m.bodyType)) return false;
      if (pts.length && !m.pts.some(p => pts.includes(p))) return false;
      if ((lo || hi < Infinity) && !(m.netMin && m.netMin >= lo && m.netMin <= hi)) return false;
      if (f.seats && !m.variants.some(v => (v.specs.seats || 0) >= f.seats)) return false;
      if (f.promo && !(m.maxDisc || m.freeIns || m.variants.some(v => v.promoText))) return false;
      if (f.show && m.atShow !== true) return false;
      return true;
    });
    const mx = (m, k) => Math.max(0, ...m.variants.map(v => v.specs[k] || 0));
    const S2 = { price: (a, b) => (a.netMin ?? 1e12) - (b.netMin ?? 1e12), priceD: (a, b) => (b.netMin ?? -1) - (a.netMin ?? -1), disc: (a, b) => b.maxDisc - a.maxDisc, power: (a, b) => mx(b, 'powerHp') - mx(a, 'powerHp'), range: (a, b) => mx(b, 'rangeKm') - mx(a, 'rangeKm'), name: (a, b) => (brandOf(a).name + a.name).localeCompare(brandOf(b).name + b.name) };
    list.sort(S2[f.sort] || S2.price);
    $('#rc').textContent = `${fmt(list.length)} รุ่น`;
    $('#res').innerHTML = list.length ? list.slice(0, limit).map(card).join('') : `<p class="empty">ไม่มีรุ่นที่ตรงกับตัวกรอง ลองขยายช่วงราคาหรือเอาตัวกรองบางอันออก</p>`;
    $('#more').innerHTML = list.length > limit ? `<button class="btn ghost" id="mbtn">แสดงเพิ่ม (${list.length - limit})</button>` : '';
    $('#mbtn')?.addEventListener('click', () => { limit += 48; apply(); });
  };
  const flt = $('#flt');
  flt.addEventListener('click', e => {
    const p = e.target.closest('[data-fp]'), b = e.target.closest('[data-fb]'), s = e.target.closest('[data-fs]');
    if (p) { const n = p.dataset.fp; f.pts = f.pts.includes(n) ? f.pts.filter(x => x !== n) : [...f.pts, n]; p.setAttribute('aria-pressed', f.pts.includes(n)); }
    if (b) { const n = b.dataset.fb; f.body = f.body.includes(n) ? f.body.filter(x => x !== n) : [...f.body, n]; b.setAttribute('aria-pressed', f.body.includes(n)); }
    if (s) { f.seats = +s.dataset.fs; $$('[data-fs]').forEach(x => x.setAttribute('aria-pressed', +x.dataset.fs === f.seats)); }
    if (e.target.id === 'fpr') { f.promo = !f.promo; e.target.setAttribute('aria-pressed', f.promo); }
    if (e.target.id === 'fsh') { f.show = !f.show; e.target.setAttribute('aria-pressed', f.show); }
    if (e.target.id === 'freset') { store.set('f', {}); cars(); return; }
    if (e.target.id === 'fdone') flt.classList.remove('open');
    if (p || b || s || e.target.id === 'fpr' || e.target.id === 'fsh') { limit = 48; apply(); }
  });
  let qt; $('#fq').addEventListener('input', e => { clearTimeout(qt); qt = setTimeout(() => { f.q = e.target.value; limit = 48; apply(); }, 180); });
  const fixRange = () => { f.min = +$('#fmin').value; f.max = +$('#fmax').value; if (f.min > f.max) { f.min = f.max; $('#fmin').value = f.min; } limit = 48; apply(); };
  $('#fmin').addEventListener('input', fixRange); $('#fmax').addEventListener('input', fixRange);
  $('#fbr').addEventListener('change', e => { f.brand = e.target.value; apply(); });
  $('#fsort').addEventListener('change', e => { f.sort = e.target.value; apply(); });
  $('#fopen').addEventListener('click', () => flt.classList.add('open'));
  apply();
}

// ---------- detail ----------


function detail(m) {
  const b = brandOf(m); let vi = defaultVariant(m);
  const sim = S.models.filter(x => x !== m && x.bodyType === m.bodyType && x.netMin && m.netMin && Math.abs(x.netMin - m.netMin) / m.netMin < 0.2).sort((a, c) => Math.abs(a.netMin - m.netMin) - Math.abs(c.netMin - m.netMin)).slice(0, 8);
  const status = { 'pre-sale': 'เปิดจอง', 'coming-soon': 'เร็ว ๆ นี้', concept: 'รถต้นแบบ' }[m.status];
  view.innerHTML = `<section class="band"><div class="wrap fade">
    <div class="dhead">${b.logo ? `<img src="${esc(b.logo)}" alt="" style="height:34px;width:auto">` : ''}<a href="#brand-${esc(b.id)}" class="muted">${esc(b.name)}</a>${boothChip(b)}${status ? `<span class="chip">${status}</span>` : ''}${m.atShow ? '<span class="chip">จัดแสดงในงาน</span>' : ''}${m.newAtShow ? '<span class="chip" style="background:var(--blue2);color:#fff">เปิดตัวในงาน</span>' : ''}${m.origin ? `<span class="chip">${esc(m.origin)}</span>` : ''}</div>
    <h1>${esc(m.name)}${m.nameTh ? ` <span class="muted" style="font-size:.5em;font-weight:500">${esc(m.nameTh)}</span>` : ''}</h1>
    <div class="row" style="margin-bottom:14px"><button class="btn ghost sm" data-fav="${esc(m.id)}" aria-pressed="${S.fav.has(m.id)}">บันทึกไว้ดูในงาน</button><button class="btn ghost sm" data-cmp="${esc(m.id)}" aria-pressed="${S.cmp.some(c => c.m === m.id)}">เพิ่มเข้าเทียบ</button><a class="btn sm" href="#map" data-booth="${esc(b.id)}">พาไปบูธ ${esc(b.booth)}</a></div>
    ${m.images.length ? `<div class="gal" id="gal">${m.images.map((im, i) => `<button data-i="${i}" aria-label="ดูภาพ ${i + 1}">${imgTag(m, i, true)}</button>`).join('')}</div>${m.images.length > 1 ? `<div class="galnav"><span class="small muted" style="margin-right:auto">${m.images.length} ภาพ · แตะเพื่อขยาย</span><button class="btn ghost sm" id="gp" aria-label="ภาพก่อนหน้า">‹</button><button class="btn ghost sm" id="gn" aria-label="ภาพถัดไป">›</button></div>` : ''}` : `<div class="panel" style="aspect-ratio:21/9;display:grid;place-items:center">${placeholder(m)}</div>`}
    <div class="two" style="margin-top:18px">
      <div>
        <div class="panel"><h3>รุ่นย่อยและราคา <span class="small muted">${m.variants.length} รุ่นย่อย</span></h3><div class="scroll"><table class="stack-t" id="vt"></table></div></div>
        ${m.highlights.length ? `<div class="panel"><h3>จุดเด่น</h3><ul>${m.highlights.map(h => `<li>${esc(h)}</li>`).join('')}</ul></div>` : ''}
        <div class="panel"><h3>สเปค <span class="small muted" id="specv"></span></h3><div class="scroll"><table id="spec"></table></div></div>
      </div>
      <div>
        <div class="panel" id="pricep"></div>
        <div class="panel calc" id="calc"></div>
        <div class="panel" id="costp"></div>
        <div class="panel"><h3>การรับประกัน</h3>${warrantyHTML(m.warranty)}</div>
        <div class="panel"><h3>ตำแหน่งบูธ</h3><div id="mini"></div></div>
      </div>
    </div>
    ${sim.length ? `<div class="sec-h" style="margin-top:10px"><h2>รถราคาใกล้กันในประเภทเดียวกัน</h2><a href="#compare">ไปหน้าเทียบ</a></div><div class="hscroll">${sim.map(card).join('')}</div>` : ''}
    <details class="panel" style="margin-top:16px"><summary>แหล่งที่มาข้อมูลและเครดิตภาพ</summary>
      <ul class="small">${[...new Set(m.variants.flatMap(v => [v.priceSource, v.promoSource]).filter(Boolean))].map(u => `<li><a href="${esc(safeUrl(u))}" target="_blank" rel="noopener">${esc(u)}</a></li>`).join('')}
      ${m.images.map((im, i) => `<li>ภาพ ${i + 1}: ${esc(im.cr || '')} ${im.src ? `<a href="${esc(safeUrl(im.src))}" target="_blank" rel="noopener">ที่มา</a>` : ''}</li>`).join('')}</ul>
      ${b.notes ? `<p class="small muted">หมายเหตุผู้รวบรวม: ${esc(b.notes)}</p>` : ''}</details>
  </div></section>`;
  // gallery
  const gal = $('#gal');
  if (gal) {
    gal.addEventListener('click', e => { const t = e.target.closest('[data-i]'); if (t) lightbox(m, +t.dataset.i); });
    const step = d => gal.scrollBy({ left: d * gal.clientWidth * 0.9, behavior: 'smooth' });
    $('#gp')?.addEventListener('click', () => step(-1)); $('#gn')?.addEventListener('click', () => step(1));
  }
  const o = S.opts;
  const renderV = () => {
    const v = m.variants[vi]; S.vsel[m.id] = vi;
    $('#vt').innerHTML = `<thead><tr><th>รุ่นย่อย</th><th>พลังงาน</th><th class="n">ราคาปกติ</th><th class="n">ราคาในงาน</th></tr></thead><tbody>${m.variants.map((x, i) => `<tr class="${i === vi ? 'sel' : ''}" data-v="${i}" style="cursor:pointer"><td data-l="รุ่นย่อย"><label style="display:flex;gap:8px;align-items:flex-start;cursor:pointer"><input type="radio" name="vsel" ${i === vi ? 'checked' : ''} aria-label="${esc(x.name)}">${esc(x.name)}</label></td><td data-l="พลังงาน">${ptChip(x.powertrain)}</td><td class="n" data-l="ราคาปกติ">${x.priceList ? fmt(x.priceList) : '–'}</td><td class="n" data-l="ราคาในงาน">${x.net && x.net !== x.priceList ? `<b style="color:var(--red-ink)">${fmt(x.net)}</b>` : x.priceList ? '<span class="muted">ราคาเดิม</span>' : '–'}</td></tr>`).join('')}</tbody>`;
    $('#specv').textContent = v.name;
    $('#spec').innerHTML = SPEC_ROWS.map(([g, rows]) => { const tr = rows.filter(r => specText(v, r, ADAS) !== '–'); return tr.length ? `<tr class="grp"><td colspan="2">${g}</td></tr>` + tr.map(r => `<tr><td>${r[1]}</td><td class="${r[3] === 'n' ? 'n' : ''}">${esc(specText(v, r, ADAS))}</td></tr>`).join('') : ''; }).join('') || '<tr><td class="muted">ยังไม่มีข้อมูลสเปคของรุ่นย่อยนี้</td></tr>';
    const price = vPrice(v);
    $('#pricep').innerHTML = `<h3>${esc(v.name)}</h3>${v.priceList ? `<div class="small muted">ราคาปกติ</div><div class="${v.net && v.net < v.priceList ? 'was price' : 'big'}">${fmt(v.priceList)} บาท</div>` : '<p class="muted">ยังไม่ประกาศราคา</p>'}
      ${v.net && v.net < v.priceList ? `<div class="small muted" style="margin-top:6px">ราคาในงานหลังหักส่วนลด</div><div class="big" style="color:var(--red-ink)">${fmt(v.net)} บาท</div><div class="small">ประหยัด <b>${fmt(v.priceList - v.net)}</b> บาท (${((v.priceList - v.net) / v.priceList * 100).toFixed(1)}%)</div>` : ''}
      ${v.promoText ? `<div class="promo" style="margin-top:10px">${esc(v.promoText)}</div>` : ''}
      <dl class="kv" style="margin-top:10px">${v.freeIns ? `<dt>ประกันชั้น 1 ฟรี</dt><dd>${v.freeIns} ปี</dd>` : ''}${v.financeText ? `<dt>ไฟแนนซ์</dt><dd>${esc(v.financeText)}</dd>` : ''}${v.gifts ? `<dt>ของแถม</dt><dd>${esc(v.gifts)}</dd>` : ''}</dl>
      <p class="small muted" style="margin:8px 0 0">${v.asOf ? 'ข้อมูลโปร ณ ' + esc(v.asOf) + ' · ' : ''}${v.promoSource ? `<a href="${esc(safeUrl(v.promoSource))}" target="_blank" rel="noopener">ที่มาโปร</a> · ` : ''}${v.priceSource ? `<a href="${esc(safeUrl(v.priceSource))}" target="_blank" rel="noopener">ที่มาราคา</a>` : ''}</p>`;
    // installment
    const calc = () => {
      if (!price) { $('#calc').innerHTML = '<h3>คำนวณค่างวด</h3><p class="muted">ยังไม่มีราคา</p>'; return; }
      const mo = installment(price, o.down, o.loanYears, o.rate);
      $('#calc').innerHTML = `<h3>ค่างวดโดยประมาณ</h3><div class="out num">${fmt(mo)} <span style="font-size:.5em">บาท/เดือน</span></div>
        <div class="small muted">เงินดาวน์ ${fmt(price * o.down / 100)} บาท · ยอดจัด ${fmt(price * (1 - o.down / 100))} บาท · ดอกเบี้ยคงที่</div>
        <label>เงินดาวน์ <b>${o.down}%</b></label><input type="range" min="0" max="60" step="5" value="${o.down}" data-k="down">
        <label>ระยะผ่อน <b>${o.loanYears} ปี (${o.loanYears * 12} งวด)</b></label><input type="range" min="1" max="7" step="1" value="${o.loanYears}" data-k="loanYears">
        <label>ดอกเบี้ยต่อปี (flat) <b>${o.rate}%</b></label><input type="range" min="0" max="7" step="0.01" value="${o.rate}" data-k="rate">
        <p class="small muted" style="margin:6px 0 0">${v.financeText ? 'โปรไฟแนนซ์ของรุ่นนี้: ' + esc(v.financeText) + ' · ' : ''}ตัวเลขจริงขึ้นกับไฟแนนซ์และเครดิตผู้กู้</p>`;
      $$('#calc input').forEach(i => i.addEventListener('input', () => { o[i.dataset.k] = +i.value; saveOpts(); calc(); costs(); }));
    };
    const costs = () => {
      const t = tco(v, m, o), ins = insuranceEstimate(v.priceList || price, v.powertrain, m.bodyType);
      if (!t) { $('#costp').innerHTML = '<h3>ประกันภัยและค่าใช้จ่าย</h3><p class="muted">ยังคำนวณไม่ได้เพราะยังไม่มีราคา</p>'; return; }
      $('#costp').innerHTML = `<h3>ประกันภัยและค่าใช้จ่าย 5 ปี</h3>
        <dl class="kv"><dt>ประกันชั้น 1 ปีแรก (ประมาณ)</dt><dd class="num">${ins ? fmt(ins[0]) + '–' + fmt(ins[1]) : '–'}${v.freeIns ? ` <b style="color:var(--good)">ฟรี ${v.freeIns} ปี</b>` : ''}</dd>
        <dt>พ.ร.บ. ต่อปี</dt><dd class="num">${fmt(compulsory(m.bodyType, v.specs.seats))}</dd>
        <dt>ภาษีรถต่อปี (ประมาณ)</dt><dd class="num">${fmt(roadTax(v, m.bodyType))}</dd>
        <dt>ค่าพลังงานต่อเดือน</dt><dd class="num">${fmt(t.parts.energy / o.years / 12)} <span class="muted small">(${esc(t.energyNote)})</span></dd></dl>
        <div class="small" style="margin-top:10px">รวม 5 ปี ประมาณ <b class="num">${fmt(t.total)}</b> บาท</div>
        <div class="stack">${Object.entries(t.parts).map(([k, x]) => `<i style="width:${x / t.total * 100}%;background:${TCO_LABEL[k][1]}" title="${TCO_LABEL[k][0]} ${fmt(x)}"></i>`).join('')}</div>
        <div class="legend">${Object.entries(t.parts).map(([k, x]) => `<span><i style="background:${TCO_LABEL[k][1]}"></i>${TCO_LABEL[k][0]} ${short(x)}</span>`).join('')}</div>
        <p class="small muted" style="margin:8px 0 0">สมมติวิ่ง ${fmt(o.kmYear)} กม./ปี น้ำมัน ${o.petrol} บ./ลิตร ไฟบ้าน ${o.elec} บ./หน่วย ไม่รวมค่าเสื่อมราคา เบี้ยประกันจริงขึ้นกับอายุผู้ขับ ประวัติ และทุนประกัน <a href="#info">วิธีคำนวณ</a></p>`;
    };
    calc(); costs();
  };
  $('#vt').addEventListener('click', e => { const r = e.target.closest('[data-v]'); if (r) { vi = +r.dataset.v; renderV(); } });
  renderV();
  const mini = mountMap($('#mini'), { highlight: new Set([S.boothOf[b.id]]), height: 240, onPick: id => S.brands[id] && (location.hash = 'brand-' + id) });
  return () => mini.destroy();
}

// ---------- search + lightbox + global ----------
function bindGlobal() {
  const onScroll = () => document.body.classList.toggle('scrolled', scrollY > 24);
  addEventListener('scroll', onScroll, { passive: true }); onScroll();
  const sh = $('#searchSheet'), q = $('#q'), res = $('#qres');
  const open = () => { sh.hidden = false; q.value = ''; render(''); setTimeout(() => q.focus(), 30); };
  const close = () => { sh.hidden = true; };
  const render = t => {
    t = t.trim().toLowerCase();
    const list = (t ? S.models.filter(m => `${brandOf(m).name} ${brandOf(m).nameTh || ''} ${m.name} ${m.nameTh || ''} ${BODY[m.bodyType] || ''} ${m.segment || ''}`.toLowerCase().includes(t)) : S.models.filter(m => m.newAtShow || m.maxDisc).slice(0, 8)).slice(0, 30);
    res.innerHTML = (t ? '' : '<p class="small muted">แนะนำ: เปิดตัวใหม่และมีส่วนลดในงาน</p>') + (list.map(m => `<a href="#car-${esc(m.id)}">${m.images[0] ? `<img src="${esc(m.images[0].t)}" alt="" loading="lazy">` : `<span style="width:72px;flex:none">${placeholder(m)}</span>`}<span><b>${esc(fullName(m))}</b><br><span class="small muted">${m.netMin ? 'เริ่ม ' + fmt(m.netMin) + ' บาท' : 'ยังไม่ประกาศราคา'} · บูธ ${esc(brandOf(m).booth)}</span></span></a>`).join('') || '<p class="empty">ไม่พบรุ่นที่ค้นหา</p>');
  };
  $('#openSearch').addEventListener('click', open);
  q.addEventListener('input', () => render(q.value));
  res.addEventListener('click', e => { if (e.target.closest('a')) close(); });
  document.addEventListener('click', e => { if (e.target.closest('[data-close]') || e.target.classList.contains('sheet')) { e.target.closest('.sheet').hidden = true; } });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') $$('.sheet').forEach(s => s.hidden = true);
    if (e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) { e.preventDefault(); open(); }
    if (!$('#lightbox').hidden && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) $(e.key === 'ArrowLeft' ? '#lbPrev' : '#lbNext').click();
  });
}
let lb = { m: null, i: 0 };
function lightbox(m, i) {
  lb = { m, i }; const box = $('#lightbox'); box.hidden = false; showLb();
  $('#lbPrev').onclick = () => { lb.i = (lb.i - 1 + m.images.length) % m.images.length; showLb(); };
  $('#lbNext').onclick = () => { lb.i = (lb.i + 1) % m.images.length; showLb(); };
}
function showLb() { const im = lb.m.images[lb.i]; $('#lbImg').src = im.f; $('#lbImg').alt = lb.m.name; $('#lbCap').textContent = `${lb.i + 1}/${lb.m.images.length} · ภาพ: ${im.cr || ''}`; }
