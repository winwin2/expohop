// State, data loading and shared renderers.
import { $, esc, fmt, short, clamp, safeUrl, store, toast, PT, BODY, ptChip, boothChip, DEFAULTS, installment } from './util.js';
import { buildGraph } from './route.js';
import { mapSVG, panZoom, VB } from './map2d.js';

export const S = {
  data: null, brands: {}, models: [], byId: {}, mapBooths: [], extras: [], boothOf: {},
  fav: new Set(store.get('fav', [])), cmp: store.get('cmp', []), opts: { ...DEFAULTS, ...store.get('opts', {}) },
  vsel: {}, focusBrand: null, planPreset: null
};
export const BANDS = [['b1', 'ไม่เกิน 5 แสน', 0, 500000], ['b2', '5–8 แสน', 500000, 800000], ['b3', '8 แสน–1.2 ล้าน', 800000, 1200000], ['b4', '1.2–2 ล้าน', 1200000, 2000000], ['b5', '2–4 ล้าน', 2000000, 4000000], ['b6', '4 ล้านขึ้นไป', 4000000, Infinity]];
export const F0 = { q: '', band: '', body: [], pts: [], brand: '', seats: 0, promo: false, sort: 'price', ids: null };
S.f = { ...F0 }; S.fLimit = 48;
export const PICK = [
  { k: 'pt', q: 'สนใจรถพลังงานแบบไหน', o: [['ice', 'น้ำมัน', 'เบนซิน / ดีเซล'], ['hy', 'ไฮบริด', 'รวมปลั๊กอินไฮบริด'], ['ev', 'ไฟฟ้า 100%', 'ชาร์จไฟ ไม่ใช้น้ำมัน'], ['any', 'ยังไม่แน่ใจ', 'ดูทุกแบบ']] },
  { k: 'band', q: 'งบประมาณเท่าไร (ราคาในงาน)', o: [...BANDS.map(b => [b[0], b[1], '']), ['any', 'ยังไม่แน่ใจ', '']] },
  { k: 'use', q: 'ใช้งานแบบไหนเป็นหลัก', o: [['city', 'ขับในเมือง', 'รถเล็ก คล่องตัว'], ['fam5', 'ครอบครัว 4–5 คน', 'ซีดาน / SUV'], ['fam7', 'ครอบครัวใหญ่', '7 ที่นั่ง'], ['work', 'บรรทุก ลุยงาน', 'กระบะ / รถตู้'], ['fun', 'ขับสนุก', 'สปอร์ต'], ['any', 'ยังไม่แน่ใจ', 'ดูทุกแบบ']] }
];
export const saveFav = () => store.set('fav', [...S.fav]);
export const saveCmp = () => { store.set('cmp', S.cmp); const c = $('#cmpCount'); if (c) c.textContent = S.cmp.length || ''; };
export const saveOpts = () => store.set('opts', S.opts);

export async function loadData(onProgress) {
  const res = await fetch('data/cars.json');
  if (!res.ok) throw new Error('โหลดข้อมูลไม่สำเร็จ (' + res.status + ')');
  let text;
  if (res.body && res.body.getReader) {
    const rd = res.body.getReader(), parts = []; let got = 0;
    for (; ;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); got += value.length; onProgress?.(got); }
    text = new TextDecoder().decode(await new Blob(parts).arrayBuffer());
  } else text = await res.text();
  const d = JSON.parse(text);
  S.data = d;
  d.brands.forEach(b => S.brands[b.id] = b);
  S.models = d.models.filter(m => S.brands[m.brandId]);
  S.models.forEach(m => S.byId[m.id] = m);
  // one map block per physical booth (some brands share one)
  const byRect = new Map();
  for (const b of d.brands) {
    const k = b.rect.join(',');
    if (!byRect.has(k)) byRect.set(k, { id: b.id, label: b.name, short: b.short, booth: b.booth, hall: b.hall, rect: b.rect, kind: 'car', brands: [] });
    const g = byRect.get(k); g.brands.push(b.id); if (g.brands.length > 1) { g.label = g.brands.map(x => S.brands[x].name).join(' · '); g.short = g.brands.map(x => S.brands[x].short).join('·'); }
    S.boothOf[b.id] = g.id;
  }
  S.mapBooths = [...byRect.values()];
  S.extras = d.extras || [];
  buildGraph([...S.mapBooths, ...S.extras], d.entrances);
  S.cmp = S.cmp.filter(c => S.byId[c.m] && S.byId[c.m].variants[c.v]); saveCmp();
  return d;
}

// ---------- helpers ----------
export const brandOf = m => S.brands[m.brandId];
export const vPrice = v => v.net ?? v.priceList;
export const fullName = m => { const b = brandOf(m).name; return m.name.toLowerCase().startsWith(b.toLowerCase()) ? m.name : b + ' ' + m.name; };
export function defaultVariant(m) {
  if (S.vsel[m.id] != null && m.variants[S.vsel[m.id]]) return S.vsel[m.id];
  let bi = 0, bp = Infinity; m.variants.forEach((v, i) => { const p = vPrice(v) ?? Infinity; if (p < bp) { bp = p; bi = i; } });
  return bi;
}
export const hasPrice = m => m.priceMin != null;
export function promoShort(m) {
  const v = m.variants.find(x => x.promoText) || null;
  const t = v?.promoText || m.promo?.text; if (!t) return '';
  return t.length > 110 ? t.slice(0, 108) + '…' : t;
}
const SIL = {
  pickup: 'M8 58h10l6-14h22l8-12h20l8 12h10v14h8v6h-8a9 9 0 0 1-18 0H46a9 9 0 0 1-18 0H8z',
  suv: 'M8 58v-12l10-14h44l14 14h8v12h-8a9 9 0 0 1-18 0H40a9 9 0 0 1-18 0z',
  sedan: 'M6 58v-8l14-4 12-12h28l14 12 14 3v9h-8a9 9 0 0 1-18 0H38a9 9 0 0 1-18 0z',
  van: 'M8 58V30l8-10h56l8 10v28h-8a9 9 0 0 1-18 0H40a9 9 0 0 1-18 0z'
};
export function placeholder(m) {
  const k = m.bodyType === 'pickup' || m.bodyType === 'truck' ? 'pickup' : ['suv', 'ppv'].includes(m.bodyType) ? 'suv' : ['van', 'mpv'].includes(m.bodyType) ? 'van' : 'sedan';
  return `<svg viewBox="0 0 92 70" style="width:100%;height:100%;padding:12%"><path d="${SIL[k]}" fill="var(--line)"/></svg>`;
}
export function imgTag(m, i = 0, big = false) {
  const im = m.images[i]; if (!im) return placeholder(m);
  return `<img src="${esc(big ? im.f : im.t)}" alt="${esc(m.name)}" loading="lazy" decoding="async">`;
}
const ICON = {
  heart: '<svg class="heart" viewBox="0 0 24 24"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg>',
  cmp: '<svg viewBox="0 0 24 24"><path d="M5 4h5v16H5zM14 9h5v11h-5z"/></svg>'
};
export function priceBlock(m) {
  if (!hasPrice(m)) return `<div class="pr"><span class="sub">${m.status === 'concept' ? 'รถต้นแบบ ไม่มีราคาขาย' : 'ยังไม่ประกาศราคา'}</span></div>`;
  if (m.maxDisc > 0 && m.netMin < m.priceMin) return `<div class="pr"><span class="now price">${fmt(m.netMin)}</span><span class="was price">${fmt(m.priceMin)}</span></div>`;
  return `<div class="pr"><span class="list price">${fmt(m.priceMin)}</span>${m.priceMax > m.priceMin ? `<span class="sub">ถึง ${short(m.priceMax)}</span>` : ''}</div>`;
}
export function card(m, range) {
  const b = brandOf(m);
  let vs = m.variants.filter(v => vPrice(v)), inRange = false;
  if (Array.isArray(range)) { const r = vs.filter(v => vPrice(v) > range[0] && vPrice(v) <= range[1]); if (r.length) { vs = r; inRange = true; } }
  const best = vs.length ? vs.reduce((a, v) => vPrice(v) < vPrice(a) ? v : a) : null;
  const seats = (best || m.variants[0])?.specs?.seats, p = best ? vPrice(best) : null;
  const off = best && best.net && best.priceList && best.net < best.priceList;
  const pre = inRange ? 'ในงบนี้เริ่ม' : vs.length > 1 ? 'เริ่ม' : '';
  const price = !best ? `<div class="pr"><span class="sub">${m.status === 'concept' ? 'รถต้นแบบ ไม่มีราคาขาย' : 'ยังไม่ประกาศราคา'}</span></div>`
    : `<div class="pr">${pre ? `<span class="sub">${pre}</span>` : ''}<span class="${off ? 'now' : 'list'} price">${fmt(p)}</span>${off ? `<span class="was price">${fmt(best.priceList)}</span>` : ''}<span class="sub">บาท</span></div>`;
  const sub = [best ? `ผ่อนประมาณ ${fmt(installment(p, S.opts.down, S.opts.loanYears, S.opts.rate))} บาท/เดือน` : '', m.freeIns ? `ประกันฟรี ${m.freeIns} ปี` : ''].filter(Boolean).join(' · ');
  return `<article class="card">
  <a class="ph" href="#car-${esc(m.id)}" tabindex="-1" aria-hidden="true">${imgTag(m)}</a>
  <div class="tags">${m.maxDisc > 0 ? `<span class="tag">ลด ${short(m.maxDisc)}</span>` : ''}${m.newAtShow ? '<span class="tag k">ใหม่ในงาน</span>' : ''}</div>
  <div class="bd">
    <div class="meta"><span class="bn">${esc(b.name)}</span>${boothChip(b)}</div>
    <a class="nm" href="#car-${esc(m.id)}">${esc(shortName(m))}</a>
    <div class="meta">${m.pts.map(ptChip).join('')}<span>${esc(BODY[m.bodyType] || m.bodyType)}${seats ? ' · ' + seats + ' ที่นั่ง' : ''}</span></div>
    ${price}
    ${sub ? `<div class="sub">${sub}</div>` : ''}
    <div class="cacts"><button type="button" data-cmp="${esc(m.id)}" aria-pressed="${S.cmp.some(c => c.m === m.id)}">+ เทียบ</button><button type="button" data-fav="${esc(m.id)}" aria-pressed="${S.fav.has(m.id)}">♡ บันทึก</button></div>
  </div></article>`;
}
export const ICONS = ICON;

/** Toggle shortlist / compare from any card. Bound once on document. */
export function bindCardActions(rerender) {
  document.addEventListener('click', e => {
    const f = e.target.closest('[data-fav]'), c = e.target.closest('[data-cmp]'), bt = e.target.closest('[data-booth]');
    if (f) {
      e.preventDefault(); const id = f.dataset.fav;
      S.fav.has(id) ? S.fav.delete(id) : S.fav.add(id); saveFav();
      f.setAttribute('aria-pressed', S.fav.has(id)); toast(S.fav.has(id) ? 'บันทึกแล้ว ใช้ในแผนเดินงานได้' : 'เอาออกจากรายการที่บันทึก');
    }
    if (c) {
      e.preventDefault(); const id = c.dataset.cmp, m = S.byId[id];
      const i = S.cmp.findIndex(x => x.m === id);
      if (i >= 0) S.cmp.splice(i, 1);
      else { if (!m.variants.length) { toast('รุ่นนี้ยังไม่มีรุ่นย่อยให้เทียบ'); return; } if (S.cmp.length >= 4) { toast('เทียบได้สูงสุด 4 คัน เอาคันอื่นออกก่อน'); return; } S.cmp.push({ m: id, v: defaultVariant(m) }); }
      saveCmp(); c.setAttribute('aria-pressed', i < 0); toast(i < 0 ? `เพิ่ม ${m.name} เข้าเทียบแล้ว (${S.cmp.length}/4)` : 'เอาออกจากการเทียบ');
    }
    if (bt) { S.focusBrand = bt.dataset.booth; }
  });
}

/** Map widget with 2D/3D toggle. Returns {update(o)}. */
export function mountMap(host, o) {
  host.innerHTML = `<div class="fig" style="min-height:${o.height || 380}px"><div class="maptools"><button data-m="l" aria-label="เลื่อนแผนที่ไปทางซ้าย">‹</button><button data-m="r" aria-label="เลื่อนแผนที่ไปทางขวา">›</button><button data-m="2d" aria-pressed="true">2D</button><button data-m="3d" aria-pressed="false">3D</button><button data-m="reset" aria-label="รีเซ็ตมุมมอง">⟲</button></div><div class="mapbox" style="position:absolute;inset:0"></div></div><p class="small muted maphint">ลากแผนที่ หรือกดลูกศร ‹ › เพื่อดูบูธด้านข้าง</p>`;
  const box = host.querySelector('.mapbox'); let mode = '2d', cur = o, pz = null, m3 = null;
  const pick = id => { if (!host.querySelector('svg')?.dataset.dragged) o.onPick?.(id); };
  const draw2d = () => {
    box.innerHTML = mapSVG({ booths: S.mapBooths, extras: S.extras, entrances: S.data.entrances, ...cur });
    const svg = box.querySelector('svg'); svg.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;touch-action:none';
    pz = panZoom(svg);
    // narrow screens: fill the height and start at the entrance / highlighted booth; pan sideways for the rest
    const bb = box.getBoundingClientRect(), fillW = VB[3] * bb.width / Math.max(1, bb.height);
    if (fillW < VB[2] * 0.8) {
      const hb = cur.highlight && S.mapBooths.concat(S.extras).find(x => cur.highlight.has(x.id));
      const fx = cur.route?.start?.x ?? (hb ? hb.rect[0] + hb.rect[2] / 2 : VB[0] + VB[2] / 2);
      pz.view(Math.max(VB[0], Math.min(VB[0] + VB[2] - fillW, fx - fillW / 2)), VB[1], fillW, VB[3]);
    }
    svg.addEventListener('click', e => { const g = e.target.closest('[data-id]'); if (g) pick(g.dataset.id); });
    svg.addEventListener('keydown', e => { const g = e.target.closest('[data-id]'); if (g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); o.onPick?.(g.dataset.id); } });
  };
  const go = async m => {
    mode = m; host.querySelectorAll('[data-m="2d"],[data-m="3d"]').forEach(b => b.setAttribute('aria-pressed', b.dataset.m === m));
    m3?.destroy(); m3 = null; box.innerHTML = '';
    if (m === '2d') return draw2d();
    box.innerHTML = '<p class="empty" style="color:#fff">กำลังโหลดแผนที่ 3 มิติ…</p>';
    try {
      const { mount3D } = await import('./map3d.js'); box.innerHTML = '';
      m3 = await mount3D(box, { booths: S.mapBooths, extras: S.extras, ...cur, onPick: id => o.onPick?.(id), autoSpin: o.autoSpin });
    } catch (err) { console.warn(err); toast('เปิด 3D ไม่ได้บนอุปกรณ์นี้ ใช้แผนที่ 2D แทน'); go('2d'); }
  };
  host.querySelector('.maptools').addEventListener('click', e => {
    const b = e.target.closest('[data-m]'); if (!b) return;
    if (b.dataset.m === 'reset') { mode === '2d' ? pz?.reset() : m3?.reset(); return; }
    if (b.dataset.m === 'l' || b.dataset.m === 'r') { if (mode === '2d') pz?.pan(b.dataset.m === 'l' ? -0.6 : 0.6); return; }
    go(b.dataset.m);
  });
  go(o.mode || '2d');
  return { update(n) { cur = { ...cur, ...n }; mode === '2d' ? draw2d() : m3?.update({ booths: S.mapBooths, extras: S.extras, ...cur }); }, destroy() { m3?.destroy(); } };
}

export const SPEC_ROWS = [
  ['เครื่องยนต์ / มอเตอร์', [
    ['engine', 'เครื่องยนต์/มอเตอร์'], ['displacementCc', 'ความจุ (ซีซี)', null, 'n'], ['powerHp', 'กำลังรวม (แรงม้า)', 'max', 'n'],
    ['torqueNm', 'แรงบิด (นิวตันเมตร)', 'max', 'n'], ['transmission', 'เกียร์'], ['drive', 'ระบบขับเคลื่อน']]],
  ['แบตเตอรี่ & ชาร์จ', [
    ['batteryKwh', 'แบตเตอรี่ (kWh)', 'max', 'n'], ['rangeKm', 'ระยะทาง/ชาร์จ (กม.)', 'max', 'n', v => v.specs.rangeStd ? ' ' + v.specs.rangeStd : ''],
    ['acChargeKw', 'ชาร์จ AC (kW)', 'max', 'n'], ['dcChargeKw', 'ชาร์จเร็ว DC (kW)', 'max', 'n'], ['dcChargeNote', 'เวลาชาร์จเร็ว'], ['v2l', 'จ่ายไฟออก V2L']]],
  ['ความประหยัด & สมรรถนะ', [
    ['fuelKmL', 'อัตราสิ้นเปลือง (กม./ลิตร)', 'max', 'n'], ['evKwh100km', 'ใช้ไฟ (kWh/100 กม.)', 'min', 'n'],
    ['accel0100', '0–100 กม./ชม. (วินาที)', 'min', 'n'], ['topSpeedKmh', 'ความเร็วสูงสุด (กม./ชม.)', 'max', 'n']]],
  ['ขนาด & พื้นที่', [
    ['lengthMm', 'ยาว (มม.)', null, 'n'], ['widthMm', 'กว้าง (มม.)', null, 'n'], ['heightMm', 'สูง (มม.)', null, 'n'],
    ['wheelbaseMm', 'ฐานล้อ (มม.)', 'max', 'n'], ['groundClearanceMm', 'ใต้ท้องสูง (มม.)', 'max', 'n'], ['curbWeightKg', 'น้ำหนักรถ (กก.)', null, 'n'],
    ['seats', 'ที่นั่ง', 'max', 'n'], ['trunkL', 'ที่เก็บของท้าย (ลิตร)', 'max', 'n'], ['fuelTankL', 'ถังน้ำมัน (ลิตร)', null, 'n'], ['wheelsIn', 'ล้อ (นิ้ว)', null, 'n']]],
  ['ความปลอดภัย & เทคโนโลยี', [
    ['airbags', 'ถุงลมนิรภัย (ใบ)', 'max', 'n'], ['adas', 'ระบบช่วยขับ', 'maxlen'], ['ncap', 'ผลทดสอบการชน'],
    ['screenInch', 'จอกลาง (นิ้ว)', 'max', 'n'], ['sunroof', 'ซันรูฟ/หลังคากระจก']]]
];
export function specVal(v, key) {
  const x = v.specs?.[key];
  if (x == null || x === '') return null;
  if (key === 'adas') return Array.isArray(x) && x.length ? x : null;
  return x;
}
export function specText(v, row, ADAS) {
  const [key, , , , suffix] = row, x = specVal(v, key);
  if (x == null) return '–';
  if (key === 'adas') return x.map(a => ADAS[a] || a).join(', ');
  if (typeof x === 'boolean') return x ? 'มี' : 'ไม่มี';
  if (typeof x === 'number') return (Number.isInteger(x) ? fmt(x) : x.toLocaleString('en-US', { maximumFractionDigits: 1 })) + (suffix ? suffix(v) : '');
  return String(x);
}
export { PT };

export const budgetFromSlider = v => Math.round(300000 * Math.pow(40, v / 100) / 10000) * 10000;
export const sliderFromBudget = b => clamp(Math.log(b / 300000) / Math.log(40) * 100, 0, 100);

export function warrantyHTML(w) {
  if (!w) return '<p class="muted">ยังไม่มีข้อมูลการรับประกัน</p>';
  const bar = (y, life, label) => y || life ? `<div class="small">${label}: <b>${life ? 'ตลอดอายุการใช้งาน' : y + ' ปี'}</b></div><div class="wbar"><i style="width:${life ? 100 : Math.min(100, y / 10 * 100)}%"></i></div>` : '';
  return `${bar(w.vehicleYears, false, 'ตัวรถ')}${bar(w.batteryYears, w.batteryLifetime, 'แบตเตอรี่')}
  <dl class="kv">${[['ตัวรถ', w.vehicle], ['แบตเตอรี่', w.battery], ['แบตไฮบริด', w.hybridBattery], ['บริการฟรี', w.freeService], ['ช่วยเหลือฉุกเฉิน', w.roadside]].filter(x => x[1]).map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join('')}</dl>
  ${w.notes ? `<p class="small muted" style="margin-top:8px">${esc(w.notes)}</p>` : ''}${w.source ? `<a class="small" href="${esc(safeUrl(w.source))}" target="_blank" rel="noopener">ที่มา</a>` : ''}`;
}


// ---------- anonymous visit counters (no cookies, no personal data; production hosts only) ----------
const CNT = 'https://abacus.jasoncameron.dev', NS = 'expohop';
const LIVE = /(^|.)github.io$|(^|.)expohop.com$|(^|.)vercel.app$/.test(location.hostname);
export const dayKey = (d = new Date()) => 'd' + d.getFullYear() + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0');
export function track(key) { if (LIVE) fetch(CNT + '/hit/' + NS + '/' + key).catch(() => { }); }
export async function count(key) { try { const j = await (await fetch(CNT + '/get/' + NS + '/' + key)).json(); return j.value || 0; } catch { return 0; } }
export function trackVisit() {
  try {
    if (sessionStorage.getItem('xh:s')) return; sessionStorage.setItem('xh:s', '1');
    track('visits'); track(dayKey());
    if (!localStorage.getItem('xh:u')) { localStorage.setItem('xh:u', '1'); track('uniq'); }
  } catch { }
}

// ---------- shared helpers added after the UX audit ----------
export const shortName = m => { const b = brandOf(m).name; const n = m.name.toLowerCase().startsWith(b.toLowerCase() + ' ') ? m.name.slice(b.length + 1) : m.name; return n || m.name; };
const SYN = { BEV: 'รถไฟฟ้า ไฟฟ้า อีวี ev bev', HEV: 'ไฮบริด hybrid hev', MHEV: 'ไมลด์ไฮบริด ไฮบริด hybrid', PHEV: 'ปลั๊กอินไฮบริด ปลั๊กอิน ไฮบริด plug-in phev', EREV: 'ปลั๊กอิน ไฟฟ้า erev reev', DIESEL: 'ดีเซล diesel น้ำมัน', ICE: 'เบนซิน น้ำมัน' };
const BSYN = { pickup: 'กระบะ ปิกอัพ pickup', suv: 'suv เอสยูวี อเนกประสงค์', sedan: 'ซีดาน เก๋ง sedan', hatchback: 'แฮทช์แบ็ก hatchback 5 ประตู', mpv: 'mpv 7 ที่นั่ง ครอบครัว', ppv: 'ppv 7 ที่นั่ง', van: 'รถตู้ van', coupe: 'สปอร์ต คูเป้ coupe', convertible: 'เปิดประทุน', wagon: 'แวกอน', truck: 'รถบรรทุก' };
const stext = new Map();
export function matchQ(m, q) {
  let t = stext.get(m.id);
  if (!t) { const b = S.brands[m.brandId]; t = [b.name, b.nameTh, m.name, m.nameTh, m.segment, BODY[m.bodyType], BSYN[m.bodyType], ...m.pts.map(p => SYN[p])].filter(Boolean).join(' ').toLowerCase(); stext.set(m.id, t); }
  return q.toLowerCase().split(/\s+/).filter(Boolean).every(w => t.includes(w));
}
export const PICK_USE = { city: { b: ['hatchback', 'sedan', 'suv'] }, fam5: { b: ['suv', 'sedan', 'wagon', 'hatchback'], seats: 5 }, fam7: { b: ['mpv', 'ppv', 'suv', 'van'], seats: 7 }, work: { b: ['pickup', 'ppv', 'van', 'truck'] }, fun: { b: ['coupe', 'convertible', 'sedan', 'hatchback'] } };
export function pickCount(a) {
  const PTS = { ice: ['ICE', 'DIESEL'], hy: ['HEV', 'MHEV', 'PHEV', 'EREV'], ev: ['BEV'] }[a.pt], B = BANDS.find(b => b[0] === a.band), U = PICK_USE[a.use];
  let n = 0;
  for (const m of S.models) {
    if (m.status === 'concept' || !m.variants.length || (U && !U.b.includes(m.bodyType))) continue;
    if (m.variants.some(x => { const p = x.net ?? x.priceList; return p && (!PTS || PTS.includes(x.powertrain)) && (!B || (p > B[2] && p <= B[3])) && (!U?.seats || (x.specs.seats || 5) >= U.seats); })) n++;
  }
  return n;
}
