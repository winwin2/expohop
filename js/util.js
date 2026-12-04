// Shared helpers, labels and cost estimates.
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const fmt = n => n == null || isNaN(n) ? '–' : Math.round(n).toLocaleString('en-US');
export const baht = n => n == null ? '–' : fmt(n) + ' ฿';
export const short = n => n == null ? '–' : n >= 1e6 ? (n / 1e6).toFixed(n >= 1e7 ? 1 : 2).replace(/\.?0+$/, '') + ' ล้าน' : Math.round(n / 1000) + 'K';
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const store = {
  get(k, d) { try { const v = localStorage.getItem('xh:' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem('xh:' + k, JSON.stringify(v)); } catch { } }
};
export function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('on');
  clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('on'), 2200);
}
export const safeUrl = u => /^https?:\/\//i.test(u || '') ? u : '#';

export const PT = {
  ICE: 'เบนซิน', DIESEL: 'ดีเซล', HEV: 'ไฮบริด', MHEV: 'ไมลด์ไฮบริด', PHEV: 'ปลั๊กอินไฮบริด', EREV: 'EV ขยายระยะ', BEV: 'ไฟฟ้า 100%'
};
export const PT_GROUP = { ICE: 'น้ำมัน', DIESEL: 'น้ำมัน', MHEV: 'ไฮบริด', HEV: 'ไฮบริด', PHEV: 'ปลั๊กอิน', EREV: 'ปลั๊กอิน', BEV: 'EV' };
export const PT_COLOR = { ICE: '#5c6378', DIESEL: '#7a5b2e', HEV: '#0f7d74', MHEV: '#0f7d74', PHEV: '#6a49b8', EREV: '#6a49b8', BEV: '#1563d8' };
export const BODY = {
  sedan: 'ซีดาน', hatchback: 'แฮทช์แบ็ก', suv: 'SUV', mpv: 'MPV/7 ที่นั่ง', pickup: 'กระบะ', ppv: 'PPV',
  coupe: 'คูเป้/สปอร์ต', convertible: 'เปิดประทุน', wagon: 'แวกอน', van: 'รถตู้/แวน', truck: 'รถบรรทุก'
};
export const ADAS = {
  AEB: 'เบรกฉุกเฉินอัตโนมัติ', ACC: 'ครูสคอนโทรลแปรผัน', LKA: 'ช่วยรักษาเลน', LCA: 'ช่วยเปลี่ยนเลน', BSM: 'เตือนจุดบอด',
  RCTA: 'เตือนรถตัดหลัง', '360CAM': 'กล้อง 360°', AUTOPARK: 'จอดอัตโนมัติ', HUD: 'Head-up display'
};
export const ptChip = p => `<span class="pt pt-${esc(p)}" title="${esc(PT[p] || p)}">${esc(PT_GROUP[p] === 'น้ำมัน' ? PT[p] : (p === 'BEV' ? 'EV' : p))}</span>`;
export const boothChip = b => b ? `<a class="booth h${esc(b.hall)}" href="#map" data-booth="${esc(b.brandId)}" title="Challenger ${esc(b.hall)}">บูธ ${esc(b.booth)} · ฮอลล์ ${esc(b.hall)}</a>` : '';

// ---------- costs (estimates, labelled as such in the UI) ----------
export const DEFAULTS = { kmYear: 20000, petrol: 35, diesel: 32, elec: 4.5, years: 5, down: 25, loanYears: 5, rate: 2.49 };

/** First-year class-1 premium estimate (THB) → [low, high]. */
export function insuranceEstimate(price, pt, body) {
  if (!price) return null;
  let r = 0.016 + 0.012 * clamp((3e6 - price) / 2.5e6, 0, 1);   // ~2.8% at 500k → 1.6% at 3M
  if (price > 5e6) r = 0.014;
  let mult = pt === 'BEV' ? 1.4 : (pt === 'PHEV' || pt === 'EREV') ? 1.2 : 1;
  if (body === 'pickup') mult *= 0.9;
  if (body === 'truck' || body === 'van') mult *= 0.9;
  const est = Math.max(12000, price * r * mult);
  const round = v => Math.round(v / 500) * 500;
  return [round(est * 0.85), round(est * 1.15)];
}
/** Compulsory insurance (พ.ร.บ.) per year incl. tax & stamp. */
export function compulsory(body, seats) {
  if (body === 'pickup') return 967.28;
  if (body === 'truck') return 1310.75;
  if (body === 'van' && (seats || 0) > 7) return 1182.35;
  return 645.21;
}
const EV_TAX = [[500, 150], [750, 300], [1000, 450], [1250, 800], [1500, 1000], [1750, 1300], [2000, 1600], [2500, 1900], [3000, 2200], [3500, 2400], [4000, 2600], [4500, 2800], [5000, 3000], [6000, 3200], [7000, 3400], [1e9, 3600]];
const TRUCK_TAX = [[500, 150], [750, 300], [1000, 450], [1250, 600], [1500, 750], [1750, 900], [2000, 1050], [2500, 1350], [3000, 1650], [1e9, 1950]];
/** Annual road tax estimate. */
export function roadTax(v, body) {
  const s = v.specs || {};
  if (body === 'pickup' || body === 'truck') {
    const w = s.curbWeightKg || 1900; return TRUCK_TAX.find(([k]) => w <= k)[1];
  }
  if (v.powertrain === 'BEV') {
    const w = s.curbWeightKg || 1800; return EV_TAX.find(([k]) => w <= k)[1];
  }
  const cc = s.displacementCc || (v.powertrain === 'DIESEL' ? 2400 : 1500);
  return Math.min(cc, 600) * 0.5 + clamp(cc - 600, 0, 1200) * 1.5 + Math.max(cc - 1800, 0) * 4;
}
/** Energy cost per year (THB) and a human note. */
export function energyYear(v, m, o = DEFAULTS) {
  const s = v.specs || {}, km = o.kmYear;
  const evKwh = s.evKwh100km || (s.batteryKwh && s.rangeKm ? (s.batteryKwh / s.rangeKm) * 100 * 1.15 : 17);
  const defKmL = { sedan: 17, hatchback: 18, suv: 13, mpv: 13, pickup: 12, ppv: 11, van: 10, truck: 5, coupe: 11, convertible: 11, wagon: 14 }[m.bodyType] || 13;
  if (v.powertrain === 'BEV') return { cost: km / 100 * evKwh * o.elec, note: `${evKwh.toFixed(1)} kWh/100 กม.` };
  if (v.powertrain === 'PHEV' || v.powertrain === 'EREV') {
    const kmL = 17; const half = km / 2;
    return { cost: half / 100 * 18 * o.elec + half / kmL * o.petrol, note: 'สมมติวิ่งไฟฟ้าครึ่งหนึ่ง' };
  }
  let kmL = s.fuelKmL || (v.powertrain === 'HEV' ? defKmL * 1.35 : defKmL);
  kmL = Math.min(kmL * 0.85, 30);                                   // real-world factor
  const fuel = v.powertrain === 'DIESEL' ? o.diesel : o.petrol;
  return { cost: km / kmL * fuel, note: `~${kmL.toFixed(1)} กม./ลิตร (ใช้จริง)` };
}
export function maintenanceYear(v, price) {
  const base = { ICE: 7000, DIESEL: 8000, HEV: 6500, MHEV: 7000, PHEV: 6500, EREV: 6000, BEV: 3500 }[v.powertrain] || 7000;
  return price > 3e6 ? base * 2 : price > 1.8e6 ? base * 1.4 : base;
}
/** Thai flat-rate hire purchase: monthly installment. */
export function installment(price, downPct, years, ratePct) {
  const p = price * (1 - downPct / 100);
  return p * (1 + ratePct / 100 * years) / (years * 12);
}
/** n-year cost of ownership broken down. */
export function tco(v, m, o = DEFAULTS) {
  const price = v.net ?? v.priceList;
  if (!price) return null;
  const ins = insuranceEstimate(v.priceList || price, v.powertrain, m.bodyType);
  const insMid = ins ? (ins[0] + ins[1]) / 2 : 0;
  const free = v.freeIns || 0;
  let insT = 0; for (let y = 1; y <= o.years; y++) insT += y <= free ? 0 : insMid * Math.pow(0.9, y - 1);
  const e = energyYear(v, m, o), mt = maintenanceYear(v, price);
  const parts = {
    price, insurance: insT, compulsory: compulsory(m.bodyType, v.specs?.seats) * o.years,
    tax: roadTax(v, m.bodyType) * o.years, energy: e.cost * o.years, service: mt * o.years
  };
  return { parts, total: Object.values(parts).reduce((a, b) => a + b, 0), energyNote: e.note };
}
export const TCO_LABEL = { price: ['ราคารถ', '#1d2b6b'], insurance: ['ประกันชั้น 1', '#e5202e'], compulsory: ['พ.ร.บ.', '#f08a24'], tax: ['ภาษีรถ', '#a9a3e0'], energy: ['ค่าพลังงาน', '#0f7d74'], service: ['ค่าบำรุงรักษา', '#7a5b2e'] };
