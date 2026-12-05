// Compare, route planner, map, deals, brands, quiz, info.
import { $, $$, esc, fmt, baht, short, clamp, store, toast, safeUrl, PT, PT_GROUP, PT_COLOR, BODY, ADAS, ptChip, boothChip, insuranceEstimate, compulsory, roadTax, energyYear, installment, tco, DEFAULTS } from './util.js';
import { shortName, track, count, dayKey, PICK, F0, BANDS, fullName, S, brandOf, vPrice, defaultVariant, hasPrice, card, imgTag, placeholder, mountMap, SPEC_ROWS, specVal, specText, saveCmp, saveOpts, budgetFromSlider, sliderFromBudget, warrantyHTML } from './core.js';
import { planTour, PX_PER_M } from './route.js';
const view = () => $('#view');
const PTG = [['น้ำมัน', ['ICE', 'DIESEL']], ['ไฮบริด', ['HEV', 'MHEV']], ['ปลั๊กอินไฮบริด', ['PHEV', 'EREV']], ['ไฟฟ้า', ['BEV']]];
const PTMAP = Object.fromEntries(PTG);
const COLORS = ['#2f7bff', '#ff3d1f', '#12a394', '#ffb020'];

// ================= COMPARE =================
export function compare() {
  const v = view();
  const items = () => S.cmp.map(c => ({ m: S.byId[c.m], vi: c.v, v: S.byId[c.m].variants[c.v] }));
  const render = () => {
    const it = items();
    v.innerHTML = `<section class="band"><div class="wrap">
      <div class="sec-h"><h1 style="margin:0">เทียบรถ</h1><span class="muted">${it.length}/4 คัน · ตัวเลขสีเขียวคือดีที่สุดในแถว</span></div>
      <div class="row" style="margin-bottom:14px;position:relative"><input class="inp" id="cadd" type="search" placeholder="${it.length >= 4 ? 'เทียบครบ 4 คันแล้ว เอาคันอื่นออกก่อน' : 'พิมพ์ชื่อรุ่นเพื่อเพิ่มรถเข้าเทียบ'}" style="max-width:420px"${it.length >= 4 ? ' disabled' : ''}><div id="caddr" class="qres panel" style="position:absolute;top:50px;left:0;z-index:5;width:min(420px,100%);padding:4px;display:none"></div>
      ${S.fav.size ? `<button class="btn ghost sm" id="cfav">เพิ่มจากรายการที่บันทึก (${S.fav.size})</button>` : ''}${it.length ? '<button class="btn ghost sm" id="cclr">ล้างทั้งหมด</button>' : ''}</div>
      ${!it.length ? `<p class="empty">ยังไม่มีรถในการเทียบ กด <b>เทียบ</b> บนการ์ดรถ หรือพิมพ์ชื่อรุ่นด้านบน</p>` : summary(it) + `<div class="scroll"><table class="cmp">${head(it)}${body(it)}</table></div>`}
    </div></section>`;
    const inp = $('#cadd'), box = $('#caddr');
    inp?.addEventListener('input', () => {
      const t = inp.value.trim().toLowerCase(); if (!t) { box.style.display = 'none'; return; }
      const list = S.models.filter(m => m.variants.length && `${brandOf(m).name} ${m.name} ${m.nameTh || ''}`.toLowerCase().includes(t)).slice(0, 10);
      box.style.display = 'block';
      box.innerHTML = list.map(m => `<a href="#compare" data-add="${esc(m.id)}">${m.images[0] ? `<img src="${esc(m.images[0].t)}" alt="">` : ''}<span>${esc(fullName(m))}<br><span class="small muted">${m.netMin ? fmt(m.netMin) + ' บาท' : ''}</span></span></a>`).join('') || '<p class="muted small" style="padding:8px">ไม่พบ</p>';
    });
    box?.addEventListener('click', e => { const a = e.target.closest('[data-add]'); if (!a) return; e.preventDefault(); add(a.dataset.add); });
    $('#cfav')?.addEventListener('click', () => { for (const id of S.fav) if (S.cmp.length < 4 && S.byId[id]?.variants.length && !S.cmp.some(c => c.m === id)) S.cmp.push({ m: id, v: defaultVariant(S.byId[id]) }); saveCmp(); render(); });
    $('#cclr')?.addEventListener('click', () => { S.cmp = []; saveCmp(); render(); });
    v.querySelectorAll('[data-vsel]').forEach(s => s.addEventListener('change', () => { S.cmp[+s.dataset.vsel].v = +s.value; saveCmp(); render(); }));
    v.querySelectorAll('[data-rm]').forEach(b => b.addEventListener('click', () => { S.cmp.splice(+b.dataset.rm, 1); saveCmp(); render(); }));
  };
  const add = id => { if (S.cmp.length >= 4 || S.cmp.some(c => c.m === id) || !S.byId[id].variants.length) return; S.cmp.push({ m: id, v: defaultVariant(S.byId[id]) }); saveCmp(); render(); };
  render();
}
function head(it) {
  return `<thead><tr><th></th>${it.map(({ m, vi }, i) => `<th style="min-width:180px;border-top:4px solid ${COLORS[i]}">${imgTag(m)}<a href="#car-${esc(m.id)}"><span class="small muted">${esc(brandOf(m).name)}</span><br>${esc(m.name)}</a>
    <select data-vsel="${i}" aria-label="รุ่นย่อย" style="margin-top:6px;font-size:14px;min-height:40px">${m.variants.map((x, j) => `<option value="${j}"${j === vi ? ' selected' : ''}>${esc(x.name)}</option>`).join('')}</select>
    <button class="btn ghost sm" data-rm="${i}" style="margin-top:6px">เอาออก</button></th>`).join('')}</tr></thead>`;
}
function metrics({ m, v }) {
  const o = S.opts, p = vPrice(v), t = tco(v, m, o), ins = insuranceEstimate(v.priceList || p, v.powertrain, m.bodyType), w = m.warranty || {};
  return {
    priceList: v.priceList, net: p, disc: v.discount, freeIns: v.freeIns, month: p ? installment(p, o.down, o.loanYears, o.rate) : null,
    ins: ins ? (ins[0] + ins[1]) / 2 : null, insTxt: ins ? `${fmt(ins[0])}–${fmt(ins[1])}` : null,
    energyM: t ? t.parts.energy / o.years / 12 : null, tax: roadTax(v, m.bodyType), tco: t?.total ?? null,
    wv: w.vehicleYears ?? null, wb: w.batteryLifetime ? 99 : (w.batteryYears ?? null), wbTxt: w.batteryLifetime ? 'ตลอดอายุ' : w.battery || null,
    safety: (v.specs.airbags || 0) + 2 * (v.specs.adas?.length || 0)
  };
}
function summary(it) {
  if (it.length < 2) return '';
  const ms = it.map(metrics), nm = i => esc(fullName(it[i].m));
  const pick = (label, vals, dir, show) => {
    const ok = vals.map((x, i) => [x, i]).filter(([x]) => typeof x === 'number' && x > 0); if (ok.length < 2) return '';
    const [bv, bi] = ok.reduce((a, c) => (dir === 'max' ? c[0] > a[0] : c[0] < a[0]) ? c : a);
    if (ok.every(([x]) => x === bv)) return '';
    return `<div class="win"><span>${label}</span><b style="--c:${COLORS[bi]}">${nm(bi)}</b><span class="num">${show(bv)}</span></div>`;
  };
  const rows = [
    pick('ราคาในงานถูกที่สุด', ms.map(x => x.net), 'min', x => fmt(x) + ' บาท'),
    pick('ส่วนลดมากที่สุด', ms.map(x => x.disc), 'max', x => fmt(x) + ' บาท'),
    pick('ค่าพลังงานถูกที่สุด', ms.map(x => x.energyM), 'min', x => fmt(x) + ' บาท/เดือน'),
    pick('แรงที่สุด', it.map(x => x.v.specs.powerHp), 'max', x => fmt(x) + ' แรงม้า'),
    pick('ห้องโดยสารยาวที่สุด (ฐานล้อ)', it.map(x => x.v.specs.wheelbaseMm), 'max', x => fmt(x) + ' มม.'),
    pick('รับประกันตัวรถนานที่สุด', ms.map(x => x.wv), 'max', x => x + ' ปี'),
    pick('ค่าใช้จ่ายรวม 5 ปีต่ำที่สุด', ms.map(x => x.tco), 'min', x => fmt(x) + ' บาท')
  ].join('');
  return rows ? `<div class="panel"><h3>สรุป: คันไหนเด่นเรื่องอะไร</h3><div class="wins">${rows}</div></div>` : '';
}
function body(it) {
  const ms = it.map(metrics), n = it.length;
  const best = (vals, dir) => { const ok = vals.filter(x => typeof x === 'number' && x > 0); if (ok.length < 2 || !dir) return null; return dir === 'max' || dir === 'maxlen' ? Math.max(...ok) : Math.min(...ok); };
  const row = (label, vals, dir, show = x => x == null ? '–' : fmt(x)) => {
    const b = best(vals, dir);
    return `<tr><td>${label}</td>${vals.map(x => `<td class="${typeof x === 'number' ? 'n' : ''}${b != null && x === b ? ' best' : ''}">${show(x)}</td>`).join('')}</tr>`;
  };
  const grp = t => `<tr class="grp"><td colspan="${n + 1}">${t}</td></tr>`;
  let s = '<tbody>' + grp('ราคาและโปรโมชันในงาน');
  s += row('ราคาปกติ', ms.map(x => x.priceList), 'min');
  s += row('ราคาในงาน', ms.map(x => x.net), 'min');
  s += row('ส่วนลดเงินสด', ms.map(x => x.disc || null), 'max');
  s += row('ประกันชั้น 1 ฟรี (ปี)', ms.map(x => x.freeIns || null), 'max');
  s += `<tr><td>โปรในงาน</td>${it.map(x => `<td class="small">${esc(x.v.promoText || '–')}</td>`).join('')}</tr>`;
  s += row(`ผ่อน/เดือน (ดาวน์ ${S.opts.down}% ${S.opts.loanYears} ปี)`, ms.map(x => x.month), 'min');
  s += grp('ประกันภัยและค่าใช้จ่าย (ประมาณการ)');
  s += row('ประกันชั้น 1 ปีแรก', ms.map(x => x.ins), 'min', x => x == null ? '–' : '~' + fmt(x));
  s += row('ค่าพลังงาน/เดือน', ms.map(x => x.energyM), 'min');
  s += row('ภาษีรถ/ปี', ms.map(x => x.tax), 'min');
  s += row('รวม 5 ปี', ms.map(x => x.tco), 'min');
  s += grp('การรับประกัน');
  s += row('ตัวรถ (ปี)', ms.map(x => x.wv), 'max');
  s += row('แบตเตอรี่', ms.map(x => x.wb), 'max', x => x == null ? '–' : x === 99 ? 'ตลอดอายุ' : x + ' ปี');
  s += `<tr><td>บริการฟรี</td>${it.map(x => `<td class="small">${esc(x.m.warranty?.freeService || '–')}</td>`).join('')}</tr>`;
  for (const [g, rows] of SPEC_ROWS) {
    const rs = rows.filter(r => it.some(x => specVal(x.v, r[0]) != null)); if (!rs.length) continue;
    s += grp(g);
    for (const r of rs) {
      const raw = it.map(x => { const y = specVal(x.v, r[0]); return r[2] === 'maxlen' ? (y ? y.length : null) : typeof y === 'number' ? y : null; });
      const b = best(raw, r[2]);
      s += `<tr><td>${r[1]}</td>${it.map((x, i) => `<td class="${r[3] === 'n' ? 'n' : 'small'}${b != null && raw[i] === b ? ' best' : ''}">${esc(specText(x.v, r, ADAS))}</td>`).join('')}</tr>`;
    }
  }
  s += grp('อื่น ๆ');
  s += `<tr><td>พลังงาน</td>${it.map(x => `<td>${ptChip(x.v.powertrain)}</td>`).join('')}</tr>`;
  s += `<tr><td>บูธ</td>${it.map(x => `<td>${boothChip(brandOf(x.m))}</td>`).join('')}</tr>`;
  s += `<tr><td>ที่มา</td>${it.map(x => `<td class="small">${esc(x.m.origin || '–')}</td>`).join('')}</tr>`;
  return s + '</tbody>';
}

// ================= ROUTE PLANNER =================
const P0 = { mode: 'price', budget: 1000000, month: 15000, pts: [], body: [], seats: 0, span: 'near', time: 2, gate: 'E2', fav: true, svc: false, models: null };
const TIME = { 1: ['1 ชั่วโมง', 4], 2: ['2 ชั่วโมง', 7], 3: ['3 ชั่วโมง', 10], 5: ['ทั้งวัน', 16] };
export function plan() {
  const P = { ...P0, ...store.get('plan2', {}) };
  if (S.planPreset) { if (S.planPreset.budget) { P.budget = S.planPreset.budget; P.mode = 'price'; } P.models = S.planPreset.models || null; S.planPreset = null; }
  const v = view(); let map = null;
  const maxPrice = () => P.mode === 'price' ? P.budget : Math.round(P.month * S.opts.loanYears * 12 / ((1 - S.opts.down / 100) * (1 + S.opts.rate / 100 * S.opts.loanYears)));
  v.innerHTML = `<section class="band"><div class="wrap">
   <h1>วางแผนเดินงาน</h1><p class="muted">1. ใส่งบและแบบรถที่สนใจ &nbsp; 2. ดูลำดับบูธบนแผนที่ &nbsp; 3. เดินตามหมายเลข</p>
   <div class="two wide2">
    <div class="panel" id="pform">
      <div class="pills" role="tablist"><button class="pill" data-mode="price" aria-pressed="${P.mode === 'price'}">งบราคารถ</button><button class="pill" data-mode="month" aria-pressed="${P.mode === 'month'}">งบค่างวด/เดือน</button></div>
      <div id="pbud" style="margin:10px 0"></div>
      <div class="fgroup"><b>ช่วงราคา</b><div class="pills"><button class="pill" data-span="near" aria-pressed="${P.span === 'near'}">ราคาใกล้งบ</button><button class="pill" data-span="all" aria-pressed="${P.span === 'all'}">ทุกคันที่ไม่เกินงบ</button></div></div>
      <div class="fgroup" style="margin-top:10px"><b>พลังงาน</b><div class="pills">${PTG.map(([n]) => `<button class="pill" data-pt="${n}" aria-pressed="${P.pts.includes(n)}">${n}</button>`).join('')}</div></div>
      <div class="fgroup" style="margin-top:10px"><b>ตัวถัง</b><div class="pills">${['sedan', 'hatchback', 'suv', 'mpv', 'pickup', 'ppv', 'van', 'coupe'].map(k => `<button class="pill" data-body="${k}" aria-pressed="${P.body.includes(k)}">${BODY[k]}</button>`).join('')}</div></div>
      <div class="fgroup" style="margin-top:10px"><b>ที่นั่งอย่างน้อย</b><div class="pills">${[0, 5, 7].map(n => `<button class="pill" data-seats="${n}" aria-pressed="${P.seats === n}">${n ? n + '+' : 'ไม่จำกัด'}</button>`).join('')}</div></div>
      <div class="fgroup" style="margin-top:10px"><b>เวลาที่มี</b><div class="pills">${Object.entries(TIME).map(([k, [n, c]]) => `<button class="pill" data-time="${k}" aria-pressed="${P.time === +k}">${n} · ${c} บูธ</button>`).join('')}</div></div>
      <div class="fgroup" style="margin-top:10px"><b>เข้างานทาง</b><select id="pgate">${S.data.entrances.map(e => `<option value="${e.id}"${e.id === P.gate ? ' selected' : ''}>${esc(e.label)}</option>`).join('')}</select></div>
      <div class="pills" style="margin-top:10px"><button class="pill" id="pfav" aria-pressed="${P.fav}">รวมรถที่บันทึกไว้ (${S.fav.size})</button><button class="pill" id="psvc" aria-pressed="${P.svc}">แวะบูธไฟแนนซ์/ประกัน</button>${P.models ? `<button class="pill" id="pclr" aria-pressed="true">ใช้รายการจากแบบทดสอบ (${P.models.length}) ×</button>` : ''}</div>
    </div>
    <div><div class="kpis" id="pk" style="margin-top:0"></div><div id="pmap" style="margin-bottom:18px"></div><div class="row" style="justify-content:space-between;margin:0 0 10px"><h2 style="margin:0">ลำดับการเดิน</h2><button class="btn ghost sm" id="pcopy">คัดลอกแผนไปส่งใน LINE</button></div>
   <div class="stops" id="pstops"></div></div>
   </div>
  </div></section>`;
  const budUI = () => {
    const note = () => `ดาวน์ ${S.opts.down}% · ผ่อน ${S.opts.loanYears} ปี · ดอกเบี้ย ${S.opts.rate}% ซื้อรถได้ราคาประมาณ <b>${baht(maxPrice())}</b>`;
    $('#pbud').innerHTML = P.mode === 'price'
      ? `<label for="pb"><b>งบสูงสุด (ราคาในงาน)</b></label><span class="budget-out" id="pbo">${baht(P.budget)}</span><input type="range" id="pb" min="0" max="100" step="0.5" value="${sliderFromBudget(P.budget)}">`
      : `<label for="pm"><b>ผ่อนได้ไม่เกินเดือนละ</b></label><span class="budget-out" id="pmo">${fmt(P.month)} บาท</span><input type="range" id="pm" min="3000" max="120000" step="500" value="${P.month}"><p class="small muted" id="pmn" style="margin:4px 0 0">${note()}</p>`;
    $('#pb')?.addEventListener('input', e => { P.budget = budgetFromSlider(+e.target.value); $('#pbo').textContent = baht(P.budget); run(); });
    $('#pm')?.addEventListener('input', e => { P.month = +e.target.value; $('#pmo').textContent = fmt(P.month) + ' บาท'; $('#pmn').innerHTML = note(); run(); });
  };
  const run = () => {
    store.set('plan2', { ...P, models: null }); store.set('budget', P.budget);
    const hi = maxPrice(), lo = P.span === 'near' ? hi * 0.55 : 0, pts = P.pts.flatMap(n => PTMAP[n] || []);
    const fit = m => {
      const vs = m.variants.filter(x => { const p = vPrice(x); return p && p <= hi && p >= lo && (!pts.length || pts.includes(x.powertrain)) && (!P.seats || (x.specs.seats || 0) >= P.seats); });
      if (!vs.length) return null;
      return vs.reduce((a, x) => vPrice(x) > vPrice(a) ? x : a, vs[0]);   // best variant within budget
    };
    let cands = (P.models ? P.models.map(id => S.byId[id]).filter(Boolean) : S.models).filter(m => (!P.body.length || P.body.includes(m.bodyType)));
    let picks = cands.map(m => ({ m, v: fit(m) })).filter(x => x.v);
    if (P.models) picks = P.models.map(id => S.byId[id]).filter(Boolean).map(m => ({ m, v: fit(m) || m.variants[defaultVariant(m)] })).filter(x => x.v);
    const forced = P.fav ? [...S.fav].map(id => S.byId[id]).filter(Boolean) : [];
    for (const m of forced) if (m.variants.length && !picks.some(x => x.m === m)) picks.push({ m, v: m.variants[defaultVariant(m)], fav: true });
    picks.forEach(x => {
      const p = vPrice(x.v) || hi;
      x.score = 1 + (x.v.discount ? 1 + Math.min(1, x.v.discount / 100000) : 0) + (x.v.freeIns ? .4 : 0) + (x.m.atShow ? .5 : 0) + (x.m.newAtShow ? .5 : 0) + (1 - Math.min(1, Math.abs(hi - p) / hi)) + (x.fav || S.fav.has(x.m.id) ? 5 : 0);
    });
    const byBooth = new Map();
    for (const x of picks) { const g = S.boothOf[x.m.brandId]; if (!byBooth.has(g)) byBooth.set(g, []); byBooth.get(g).push(x); }
    const groups = [...byBooth.entries()].map(([g, xs]) => { xs.sort((a, b) => b.score - a.score); return { g, xs, score: xs.slice(0, 4).reduce((s, x) => s + x.score, 0) }; }).sort((a, b) => b.score - a.score);
    const nB = TIME[P.time][1];
    let chosen = groups.slice(0, nB);
    const ids = chosen.map(c => c.g);
    if (P.svc) S.extras.filter(e => e.kind === 'service').forEach(e => ids.push(e.id));
    const tour = ids.length ? planTour(ids, P.gate) : null;
    const stops = {}; tour?.order.forEach((id, i) => stops[id] = i + 1);
    const nCars = chosen.reduce((s, c) => s + Math.min(4, c.xs.length), 0);
    const mins = tour ? Math.round(tour.meters / 55 + tour.order.length * 8) : 0;
    $('#pk').innerHTML = `<div class="kpi"><b>${tour?.order.length || 0}</b><span>บูธ</span></div><div class="kpi"><b>${nCars}</b><span>รุ่นที่ควรดู (จาก ${picks.length} ที่เข้างบ)</span></div><div class="kpi"><b>${tour ? fmt(tour.meters) : 0} ม.</b><span>ระยะเดิน</span></div><div class="kpi"><b>~${mins >= 60 ? Math.floor(mins / 60) + ' ชม. ' + (mins % 60) + ' น.' : mins + ' นาที'}</b><span>รวมแวะดูบูธละ 8 นาที</span></div>`;
    const onPick = id => { const el = document.getElementById('stop-' + id); el?.scrollIntoView({ behavior: 'smooth', block: 'center' }); };
    if (!map) map = mountMap($('#pmap'), { route: tour, stops, startGate: P.gate, onPick, height: Math.round(Math.min(460, Math.max(300, $('#pmap').clientWidth / 2.9))) }); else map.update({ route: tour, stops, startGate: P.gate });
    const byId = Object.fromEntries(chosen.map(c => [c.g, c]));
    $('#pstops').innerHTML = !tour ? `<p class="empty">ไม่มีรุ่นที่เข้าเงื่อนไข ลองเพิ่มงบ หรือเลือก "ทุกคันที่ไม่เกินงบ"</p>` : tour.order.map((id, i) => {
      const c = byId[id], ex = S.extras.find(e => e.id === id);
      const name = c ? S.mapBooths.find(b => b.id === id)?.label : ex?.label;
      const booth = c ? S.brands[c.xs[0].m.brandId].booth : ex?.booth;
      return `<div class="stop fade" id="stop-${esc(id)}"><span class="n">${i + 1}</span><div><div class="row" style="justify-content:space-between"><b style="font:600 19px var(--fh)">${esc(name)}</b><span class="small muted">บูธ ${esc(booth)} · เดิน ${fmt(tour.legs[i])} ม.</span></div>
       ${c ? c.xs.slice(0, 4).map(x => `<a class="mini" href="#car-${esc(x.m.id)}">${x.m.images[0] ? `<img src="${esc(x.m.images[0].t)}" alt="" loading="lazy">` : `<span style="width:84px;flex:none">${placeholder(x.m)}</span>`}<span><b>${esc(x.m.name)}</b>${S.fav.has(x.m.id) ? ' <span class="chip" style="padding:0 7px">บันทึกไว้</span>' : ''}<br><span class="small">${esc(x.v.name)} · ${vPrice(x.v) ? (x.v.net && x.v.net < x.v.priceList ? `<b style="color:var(--red-ink)">${fmt(x.v.net)}</b> <s class="muted">${fmt(x.v.priceList)}</s>` : fmt(vPrice(x.v))) + ' บาท' : 'ยังไม่ประกาศราคา'}</span>${x.v.promoText ? `<br><span class="small muted">${esc(x.v.promoText.slice(0, 90))}${x.v.promoText.length > 90 ? '…' : ''}</span>` : ''}</span></a>`).join('') + (c.xs.length > 4 ? `<p class="small muted" style="margin:6px 0 0">และอีก ${c.xs.length - 4} รุ่นในบูธนี้ที่เข้างบ</p>` : '') : `<p class="small muted">${ex?.type === 'insurance' ? 'ถามเบี้ยประกันชั้น 1 เทียบกับประกันฟรีของค่ายรถ' : 'ถามดอกเบี้ยพิเศษในงาน เทียบกับไฟแนนซ์ของค่ายรถ'}</p>`}</div></div>`;
    }).join('');
    $('#pcopy').onclick = async () => {
      const txt = `แผนเดิน Motor Expo 2026 (งบ ${fmt(hi)} บาท)\n` + (tour?.order || []).map((id, i) => { const c = byId[id]; const ex = S.extras.find(e => e.id === id); return `${i + 1}. ${c ? S.mapBooths.find(b => b.id === id)?.label + ' (บูธ ' + S.brands[c.xs[0].m.brandId].booth + ')' : ex?.label}${c ? '\n   ' + c.xs.slice(0, 4).map(x => x.m.name + ' ' + fmt(vPrice(x.v)) + ' บ.').join(', ') : ''}`; }).join('\n') + `\nเดินรวม ~${fmt(tour?.meters || 0)} ม. · วางแผนด้วย ExpoHop`;
      try { await navigator.clipboard.writeText(txt); toast('คัดลอกแผนแล้ว วางใน LINE ได้เลย'); } catch { toast('คัดลอกไม่ได้บนอุปกรณ์นี้'); }
    };
  };
  const form = $('#pform');
  form.addEventListener('click', e => {
    const t = e.target.closest('button'); if (!t) return;
    const d = t.dataset;
    if (d.mode) { P.mode = d.mode; $$('[data-mode]').forEach(x => x.setAttribute('aria-pressed', x.dataset.mode === P.mode)); budUI(); }
    if (d.span) { P.span = d.span; $$('[data-span]').forEach(x => x.setAttribute('aria-pressed', x.dataset.span === P.span)); }
    if (d.pt) { P.pts = P.pts.includes(d.pt) ? P.pts.filter(x => x !== d.pt) : [...P.pts, d.pt]; t.setAttribute('aria-pressed', P.pts.includes(d.pt)); }
    if (d.body) { P.body = P.body.includes(d.body) ? P.body.filter(x => x !== d.body) : [...P.body, d.body]; t.setAttribute('aria-pressed', P.body.includes(d.body)); }
    if (d.seats) { P.seats = +d.seats; $$('[data-seats]').forEach(x => x.setAttribute('aria-pressed', +x.dataset.seats === P.seats)); }
    if (d.time) { P.time = +d.time; $$('[data-time]').forEach(x => x.setAttribute('aria-pressed', +x.dataset.time === P.time)); }
    if (t.id === 'pfav') { P.fav = !P.fav; t.setAttribute('aria-pressed', P.fav); }
    if (t.id === 'psvc') { P.svc = !P.svc; t.setAttribute('aria-pressed', P.svc); }
    if (t.id === 'pclr') { P.models = null; t.remove(); }
    run();
  });
  $('#pgate').addEventListener('change', e => { P.gate = e.target.value; run(); });
  budUI(); run();
  return () => map?.destroy();
}

// ================= MAP =================
export function map() {
  const v = view(); const focus = S.focusBrand ? S.boothOf[S.focusBrand] || S.focusBrand : null; S.focusBrand = null;
  const halls = [1, 2, 3].map(h => [h, Object.values(S.brands).filter(b => b.hall === h).sort((a, b) => a.booth.localeCompare(b.booth))]);
  v.innerHTML = `<section class="band"><div class="wrap"><div class="sec-h"><h1 style="margin:0">แผนที่บูธ Motor Expo 2026</h1><span class="muted small">ลาก/ซูมได้ · กด 3D เพื่อหมุนดูทั้งฮอลล์ · ผังอ้างอิงจากผังทางการของผู้จัดงาน</span></div>
    <div id="bigmap"></div><p class="maplegend"><span><i style="background:#fff"></i>บูธรถยนต์ (แตะเพื่อดูรถ)</span><span><i style="background:#dcdce0"></i>มอเตอร์ไซค์ / รถมือสอง</span><span><i style="background:#ffe08a"></i>ไฟแนนซ์ / ประกันภัย</span><span>ลากเพื่อเลื่อน ใช้สองนิ้วหรือล้อเมาส์เพื่อซูม</span></p><div id="bpanel" style="margin-top:14px"></div>
    <h2 style="margin-top:24px">แบรนด์ตามฮอลล์</h2>
    ${halls.map(([h, bs]) => `<h3>Challenger ${h}</h3><div class="pills" style="margin-bottom:12px">${bs.map(b => `<button class="pill" data-fb="${esc(b.id)}">${esc(b.name)} <span class="muted small">&nbsp;${esc(b.booth)}</span></button>`).join('')}</div>`).join('')}
    <p class="small muted">ที่มา: <a href="https://www.motorexpo.co.th/exhibitors/whos_exhibiting" target="_blank" rel="noopener">รายชื่อผู้ร่วมแสดงและผังงาน motorexpo.co.th</a> · ตำแหน่งในแผนที่นี้วาดตามผังทางการแบบย่อ</p>
  </div></section>`;
  const panel = id => {
    const g = S.mapBooths.find(b => b.id === id), ex = S.extras.find(e => e.id === id);
    if (!g && !ex) return;
    if (ex) { $('#bpanel').innerHTML = `<div class="panel fade"><h3>${esc(ex.label)} <span class="small muted">บูธ ${esc(ex.booth)}</span></h3><p class="muted small">${ex.kind === 'moto' ? 'บูธรถจักรยานยนต์' : ex.kind === 'used' ? 'บูธรถยนต์มือสองรับรองคุณภาพ' : ex.type === 'insurance' ? 'บูธประกันภัย' : 'บูธสินเชื่อ/ไฟแนนซ์'}</p></div>`; $('#bpanel').scrollIntoView({ behavior: 'smooth', block: 'nearest' }); return; }
    $('#bpanel').innerHTML = g.brands.map(bid => { const b = S.brands[bid], ms = S.models.filter(m => m.brandId === bid); return `<div class="panel fade"><h3><a href="#brand-${esc(b.id)}">${esc(b.name)}</a> ${boothChip(b)}</h3>${b.promoSummary ? `<div class="promo">${esc(b.promoSummary)}</div>` : ''}<div class="hscroll" style="margin-top:10px">${ms.map(card).join('') || '<p class="muted">ยังไม่มีข้อมูลรุ่น</p>'}</div></div>`; }).join('');
    $('#bpanel').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  };
  const mm = mountMap($('#bigmap'), { highlight: new Set(focus ? [focus] : []), height: Math.max(380, Math.min(620, innerHeight * 0.62)), onPick: id => { mm.update({ highlight: new Set([id]) }); panel(id); } });
  v.querySelectorAll('[data-fb]').forEach(b => b.addEventListener('click', () => { const id = S.boothOf[b.dataset.fb]; mm.update({ highlight: new Set([id]) }); panel(id); $('#bigmap').scrollIntoView({ behavior: 'smooth' }); }));
  if (focus) panel(focus);
  return () => mm.destroy();
}

// ================= DEALS =================
export function deals() {
  const v = view(); const st = { k: 'pct', f: [], band: '' }; let limit = 80;
  const rows = S.models.flatMap(m => m.variants.filter(x => x.discount || x.freeIns || x.financeText || x.promoText).map(x => ({ m, v: x })));
  v.innerHTML = `<section class="band"><div class="wrap"><h1>โปรโมชันในงาน</h1><p class="muted"><span id="dcount">${fmt(rows.length)}</span> รุ่นย่อยที่มีโปร · ราคาในงาน = ราคาปกติ − ส่วนลดเงินสดที่แบรนด์ประกาศ ไม่รวมของแถม</p>
   <div class="pills" style="margin:12px 0 0;align-items:center"><b class="flabel">งบ</b>${BANDS.map(([k, n]) => `<button class="pill" data-db="${k}" aria-pressed="false">${n}</button>`).join('')}</div>
   <div class="row" style="margin:10px 0 14px"><div class="pills" style="align-items:center"><b class="flabel">ประเภทโปร</b>${[['cash', 'มีส่วนลดเงินสด'], ['ins', 'ประกันฟรี'], ['fin', 'ดอกเบี้ยพิเศษ'], ['ev', 'รถไฟฟ้าเท่านั้น']].map(([k, n]) => `<button class="pill" data-df="${k}" aria-pressed="false">${n}</button>`).join('')}</div>
   <select id="dsort" style="width:auto"><option value="disc">ส่วนลดมากสุด (บาท)</option><option value="pct">ส่วนลดมากสุด (%)</option><option value="price">ราคาในงานถูกสุด</option></select></div>
   <div class="scroll"><table class="stack-t" id="dt"></table></div><div class="row" style="justify-content:center;margin-top:12px" id="dmore"></div></div></section>`;
  const render = () => {
    const band = BANDS.find(b => b[0] === st.band); let list = rows.filter(({ m, v: x }) => (!band || (vPrice(x) > band[2] && vPrice(x) <= band[3])) && (!st.f.includes('cash') || x.discount) && (!st.f.includes('ins') || x.freeIns) && (!st.f.includes('fin') || x.financeText) && (!st.f.includes('ev') || x.powertrain === 'BEV'));
    const pct = x => x.discount && x.priceList ? x.discount / x.priceList : 0;
    list.sort(st.k === 'disc' ? (a, b) => (b.v.discount || 0) - (a.v.discount || 0) : st.k === 'pct' ? (a, b) => pct(b.v) - pct(a.v) : (a, b) => (vPrice(a.v) ?? 1e12) - (vPrice(b.v) ?? 1e12));
    $('#dcount').textContent = fmt(list.length);
    $('#dt').innerHTML = `<thead><tr><th>รุ่น</th><th>บูธ</th><th class="n">ราคาปกติ</th><th class="n">ราคาในงาน</th><th class="n">ส่วนลด</th><th>โปร</th></tr></thead><tbody>${list.slice(0, limit).map(({ m, v: x }) => `<tr><td data-l="รุ่น"><a href="#car-${esc(m.id)}"><b>${esc(fullName(m))}</b></a><br><span class="small muted">${esc(x.name)}</span> ${ptChip(x.powertrain)}</td><td data-l="บูธ">${boothChip(brandOf(m))}</td><td class="n" data-l="ราคาปกติ">${fmt(x.priceList)}</td><td class="n" data-l="ราคาในงาน"><b style="color:var(--red-ink)">${fmt(vPrice(x))}</b></td><td class="n" data-l="ส่วนลด">${x.discount ? fmt(x.discount) + `<br><span class="small muted">${(pct(x) * 100).toFixed(1)}%</span>` : '–'}</td><td class="small" data-l="โปร">${esc(x.promoText || '')}${x.freeIns ? ` <b>ประกันฟรี ${x.freeIns} ปี</b>` : ''}</td></tr>`).join('')}</tbody>`;
    $('#dmore').innerHTML = list.length > limit ? `<button class="btn ghost" id="dm">แสดงเพิ่ม (${list.length - limit})</button>` : '';
    $('#dm')?.addEventListener('click', () => { limit += 80; render(); });
  };
  v.querySelectorAll('[data-df]').forEach(b => b.addEventListener('click', () => { const k = b.dataset.df; st.f = st.f.includes(k) ? st.f.filter(x => x !== k) : [...st.f, k]; b.setAttribute('aria-pressed', st.f.includes(k)); render(); }));
  $('#dsort').addEventListener('change', e => { st.k = e.target.value; render(); });
  $('#dsort').value = st.k;
  v.querySelectorAll('[data-db]').forEach(b => b.addEventListener('click', () => { st.band = st.band === b.dataset.db ? '' : b.dataset.db; v.querySelectorAll('[data-db]').forEach(x => x.setAttribute('aria-pressed', x.dataset.db === st.band)); limit = 80; render(); }));
  render();
}

// ================= BRANDS =================
export function brands() {
  const v = view(); const bs = Object.values(S.brands).sort((a, b) => a.hall - b.hall || a.booth.localeCompare(b.booth));
  v.innerHTML = `<section class="band"><div class="wrap"><h1>${bs.length} แบรนด์รถยนต์ในงาน</h1><p class="muted">เรียงตามฮอลล์และหมายเลขบูธ แตะเพื่อดูรถทุกรุ่น โปร และการรับประกันของแบรนด์</p>
   <div class="grid">${bs.map(b => { const ms = S.models.filter(m => m.brandId === b.id && m.priceMin); const lo = ms.length ? Math.min(...ms.map(m => m.netMin)) : null, hi = ms.length ? Math.max(...ms.map(m => m.priceMax)) : null; return `<a class="card fade" href="#brand-${esc(b.id)}" style="text-decoration:none"><div class="bd"><div class="row" style="justify-content:space-between">${b.logo ? `<img src="${esc(b.logo)}" alt="" style="height:30px;width:auto;max-width:120px;object-fit:contain">` : `<b style="font:700 20px var(--fh)">${esc(b.name)}</b>`}<span class="booth h${b.hall}">บูธ ${esc(b.booth)} · ฮอลล์ ${b.hall}</span></div>
     <b style="font:600 18px var(--fh)">${esc(b.name)}${b.country ? ` <span class="small muted">${esc(b.country)}</span>` : ''}</b><span class="small">${b.models} รุ่น${lo ? ` · ${short(lo)}–${short(hi)} บาท` : ''}</span>
     ${b.warranty?.vehicle ? `<span class="small muted">รับประกัน ${esc(b.warranty.vehicle)}${b.warranty.battery ? ' · แบต ' + esc(b.warranty.battery) : ''}</span>` : ''}
     ${b.promoSummary ? `<div class="promo">${esc(b.promoSummary.slice(0, 140))}${b.promoSummary.length > 140 ? '…' : ''}</div>` : ''}</div></a>`; }).join('')}</div></div></section>`;
}
export function brandPage(b) {
  const v = view(), ms = S.models.filter(m => m.brandId === b.id).sort((a, c) => (a.netMin ?? 1e12) - (c.netMin ?? 1e12));
  v.innerHTML = `<section class="band"><div class="wrap fade">
   <div class="dhead">${b.logo ? `<img src="${esc(b.logo)}" alt="" style="height:44px;width:auto">` : ''}${boothChip(b)}${b.country ? `<span class="chip">${esc(b.country)}</span>` : ''}${b.website ? `<a class="chip" href="${esc(safeUrl(b.website))}" target="_blank" rel="noopener">เว็บไซต์ทางการ</a>` : ''}</div>
   <h1>${esc(b.name)}${b.nameTh ? ` <span class="muted" style="font-size:.5em">${esc(b.nameTh)}</span>` : ''}</h1>
   <div class="two"><div>
     ${b.promoSummary ? `<div class="panel"><h3>โปรโมชันในงาน</h3><p>${esc(b.promoSummary)}</p>${b.promoSources.map(u => `<a class="small" href="${esc(safeUrl(u))}" target="_blank" rel="noopener">ที่มา</a> `).join('')}</div>` : ''}
     ${b.highlights.length ? `<div class="panel"><h3>ไฮไลต์ในบูธ</h3><ul>${b.highlights.map(h => `<li>${esc(h)}</li>`).join('')}</ul></div>` : ''}
   </div><div>
     <div class="panel"><h3>การรับประกันมาตรฐาน</h3>${warrantyHTML(b.warranty)}</div>
     <div class="panel"><h3>ตำแหน่งบูธ</h3><div id="bmini"></div></div>
   </div></div>
   ${b.boothPhotos.length ? `<h2>บรรยากาศบูธ</h2><div class="hscroll">${b.boothPhotos.map(p => `<figure style="margin:0"><img src="${esc(p.t)}" alt="บูธ ${esc(b.name)}" loading="lazy" style="border-radius:12px;aspect-ratio:16/10;object-fit:cover"><figcaption class="small muted">${esc(p.cr || '')}</figcaption></figure>`).join('')}</div>` : ''}
   <h2 style="margin-top:20px">${ms.length} รุ่นของ ${esc(b.name)}</h2>
   <div class="grid">${ms.map(card).join('') || '<p class="muted">กำลังรวบรวมข้อมูล</p>'}</div>
   ${b.notes ? `<p class="small muted" style="margin-top:16px">หมายเหตุผู้รวบรวม: ${esc(b.notes)}</p>` : ''}
  </div></section>`;
  const mm = mountMap($('#bmini'), { highlight: new Set([S.boothOf[b.id]]), height: 240, onPick: id => S.brands[id] && (location.hash = 'brand-' + id) });
  return () => mm.destroy();
}

// ================= QUIZ =================
const QS = [
  { k: 'budget', q: 'งบประมาณเท่าไร (ราคาหลังหักโปร)' },
  { k: 'use', q: 'ใช้รถทำอะไรเป็นหลัก', o: [['city', 'ขับในเมือง ไป-กลับที่ทำงาน'], ['trip', 'เดินทางไกล ต่างจังหวัดบ่อย'], ['family', 'รถครอบครัว รับส่งลูก'], ['cargo', 'บรรทุก ขนของ ลุยทางวิบาก'], ['fun', 'ขับสนุก ภาพลักษณ์']] },
  { k: 'seats', q: 'ปกตินั่งกี่คน', o: [[2, '1–2 คน'], [5, '3–5 คน'], [7, '6–7 คนขึ้นไป']] },
  { k: 'charge', q: 'ติดตั้งที่ชาร์จที่บ้านหรือที่ทำงานได้ไหม', o: [['yes', 'ได้'], ['no', 'ไม่ได้ (คอนโด/ไม่มีที่จอด)'], ['maybe', 'ไม่แน่ใจ']] },
  { k: 'prio', q: 'อะไรสำคัญที่สุด', o: [['save', 'ประหยัดค่าใช้จ่ายระยะยาว'], ['safe', 'ความปลอดภัย'], ['power', 'ความแรง'], ['space', 'พื้นที่ใช้สอย'], ['deal', 'ดีลในงานคุ้มที่สุด']] }
];
export function quiz() {
  const v = view(); const A = { budget: store.get('budget', 1000000) }; let step = 0;
  const show = () => {
    if (step >= QS.length) return results();
    const Q = QS[step];
    v.innerHTML = `<section class="band"><div class="quiz fade"><div class="steps">${QS.map((_, i) => `<i class="${i <= step ? 'on' : ''}"></i>`).join('')}</div>
      <p class="muted small">ข้อ ${step + 1} จาก ${QS.length}</p><h1>${Q.q}</h1>
      ${Q.k === 'budget' ? `<span class="budget-out" id="qbo">${baht(A.budget)}</span><input type="range" id="qb" min="0" max="100" step="0.5" value="${sliderFromBudget(A.budget)}"><div class="row" style="margin-top:14px"><button class="btn" id="qn">ถัดไป</button></div>`
        : `<div class="qopts">${Q.o.map(([k, n]) => `<button class="qopt" data-a="${k}" aria-pressed="${A[Q.k] == k}">${n}</button>`).join('')}</div>`}
      ${step ? '<button class="btn ghost sm" id="qbk">ย้อนกลับ</button>' : ''}</div></section>`;
    $('#qb')?.addEventListener('input', e => { A.budget = budgetFromSlider(+e.target.value); $('#qbo').textContent = baht(A.budget); });
    $('#qn')?.addEventListener('click', () => { step++; show(); });
    $('#qbk')?.addEventListener('click', () => { step--; show(); });
    v.querySelectorAll('[data-a]').forEach(b => b.addEventListener('click', () => { A[Q.k] = isNaN(+b.dataset.a) ? b.dataset.a : +b.dataset.a; step++; show(); }));
  };
  const results = () => {
    const o = S.opts, scored = [];
    for (const m of S.models) {
      if (m.status === 'concept') continue;
      const vs = m.variants.filter(x => vPrice(x) && vPrice(x) <= A.budget * 1.03 && (A.seats < 7 ? (x.specs.seats || 5) >= Math.min(A.seats, 5) : (x.specs.seats || 0) >= 7));
      if (!vs.length) continue;
      const x = vs.reduce((a, y) => vPrice(y) > vPrice(a) ? y : a, vs[0]), p = vPrice(x), s = x.specs, why = [];
      let sc = 1 - Math.abs(A.budget * 0.9 - p) / A.budget;
      const body = m.bodyType, pt = x.powertrain;
      const U = { city: { b: ['hatchback', 'sedan', 'suv'], pt: ['BEV', 'HEV'] }, trip: { b: ['sedan', 'suv', 'ppv', 'mpv'], pt: ['HEV', 'PHEV', 'DIESEL', 'ICE'] }, family: { b: ['suv', 'mpv', 'ppv', 'van'], pt: [] }, cargo: { b: ['pickup', 'ppv', 'van', 'truck'], pt: ['DIESEL'] }, fun: { b: ['coupe', 'convertible', 'sedan', 'suv'], pt: [] } }[A.use];
      if (U.b.includes(body)) { sc += 1.2; why.push(`${BODY[body]} เหมาะกับ${QS[1].o.find(q => q[0] === A.use)[1].split(' ')[0]}`); } else sc -= 0.8;
      if (U.pt.includes(pt)) sc += 0.4;
      if (A.use === 'trip' && pt === 'BEV') { if ((s.rangeKm || 0) >= 450) { sc += 0.3; why.push(`วิ่งได้ ${fmt(s.rangeKm)} กม./ชาร์จ`); } else sc -= 0.6; }
      if (A.use === 'fun' && s.powerHp) sc += Math.min(1, s.powerHp / 400);
      if (pt === 'BEV') sc += A.charge === 'yes' ? 0.6 : A.charge === 'no' ? -1.6 : -0.3;
      if (pt === 'PHEV' || pt === 'EREV') sc += A.charge === 'no' ? -0.5 : 0.2;
      const t = tco(x, m, o);
      if (A.prio === 'save' && t) { sc += 1.5 * (1 - Math.min(1, t.parts.energy / o.years / 12 / 6000)); why.push(`ค่าพลังงาน ~${fmt(t.parts.energy / o.years / 12)} บาท/เดือน`); }
      if (A.prio === 'safe') { const n = (s.airbags || 0) + 2 * (s.adas?.length || 0); sc += Math.min(1.5, n / 12); if (s.adas?.length) why.push(`ระบบช่วยขับ ${s.adas.length} อย่าง ถุงลม ${s.airbags || '–'} ใบ`); }
      if (A.prio === 'power' && s.powerHp) { sc += Math.min(1.5, s.powerHp / 300); why.push(`${fmt(s.powerHp)} แรงม้า`); }
      if (A.prio === 'space') { sc += Math.min(1.5, ((s.wheelbaseMm || 2600) - 2500) / 400 + ((s.seats || 5) - 5) * 0.2); if (s.wheelbaseMm) why.push(`ฐานล้อ ${fmt(s.wheelbaseMm)} มม.`); }
      if (A.prio === 'deal') { sc += (x.discount ? Math.min(1.5, x.discount / 80000) : 0) + (x.freeIns ? .4 : 0); }
      if (x.discount) why.push(`ลด ${fmt(x.discount)} บาทในงาน`);
      if (x.freeIns) why.push(`ประกันชั้น 1 ฟรี ${x.freeIns} ปี`);
      why.push(`อยู่ในงบ (${fmt(p)} บาท)`);
      scored.push({ m, x, sc, why });
    }
    scored.sort((a, b) => b.sc - a.sc);
    const seen = new Set(), top = scored.filter(r => !seen.has(r.m.id) && seen.add(r.m.id)).slice(0, 8);
    v.innerHTML = `<section class="band"><div class="wrap fade"><h1>${top.length ? top.length + ' รุ่นที่น่าไปดูที่สุดสำหรับคุณ' : 'ยังไม่พบรุ่นที่ตรงทุกข้อ'}</h1>
      <p class="muted">งบ ${baht(A.budget)} · เรียงตามความเข้ากันกับคำตอบ ไม่มีค่ายไหนจ่ายเงินให้จัดอันดับ</p>
      <div class="row" style="margin:12px 0 18px"><button class="btn" id="qplan">วางแผนเดินไปดูทั้งหมดนี้</button><button class="btn ghost" id="qcmp">เทียบ 4 อันดับแรก</button><button class="btn ghost" id="qre">ทำแบบทดสอบใหม่</button></div>
      <div class="grid">${top.map(r => `<div>${card(r.m)}<ul class="small" style="margin:8px 0 0;padding-left:18px">${r.why.slice(0, 4).map(w => `<li>${esc(w)}</li>`).join('')}</ul></div>`).join('') || '<p class="empty">ลองเพิ่มงบหรือเปลี่ยนคำตอบเรื่องจำนวนที่นั่ง</p>'}</div></div></section>`;
    $('#qplan').addEventListener('click', () => { S.planPreset = { budget: A.budget, models: top.map(r => r.m.id) }; location.hash = 'plan'; });
    $('#qcmp').addEventListener('click', () => { S.cmp = top.slice(0, 4).map(r => ({ m: r.m.id, v: r.m.variants.indexOf(r.x) })); saveCmp(); location.hash = 'compare'; });
    $('#qre').addEventListener('click', () => { step = 0; show(); });
  };
  show();
}

// ================= INFO =================
export function info() {
  const v = view(), o = S.opts;
  v.innerHTML = `<section class="band"><div class="wrap fade" style="max-width:860px">
   <h1>ข้อมูลงานและวิธีใช้เว็บนี้</h1>
   <div class="panel"><h3>Motor Expo 2026</h3><dl class="kv"><dt>วันจัดงาน</dt><dd>2–13 ธันวาคม 2569 (บุคคลทั่วไปตั้งแต่ 3 ธ.ค.)</dd><dt>เวลา</dt><dd>จ.–ศ. 12:00–22:00 · ส.–อา. และวันหยุด 11:00–22:00</dd><dt>สถานที่</dt><dd>IMPACT Challenger 1–3 เมืองทองธานี</dd></dl>
   <p class="small" style="margin-top:10px"><a href="https://www.motorexpo.co.th/ticket/" target="_blank" rel="noopener">บัตรเข้างาน</a> · <a href="https://www.motorexpo.co.th/how_to_get_there/" target="_blank" rel="noopener">การเดินทาง</a> · <a href="https://www.motorexpo.co.th/shuttlebus/" target="_blank" rel="noopener">รถรับส่งฟรี</a> · <a href="https://www.motorexpo.co.th/parking/" target="_blank" rel="noopener">ที่จอดรถ</a> (เว็บไซต์ผู้จัดงาน)</p></div>
   <div class="panel"><h3>ถามพนักงานขาย 8 ข้อก่อนวางเงินจอง</h3><ol>
     <li>ราคานี้เป็นราคาสุทธิหรือยัง รวมค่าจดทะเบียน พ.ร.บ. และค่าส่งรถไหม</li><li>ส่วนลดกับของแถม เลือกแลกเป็นเงินสดได้ไหม</li>
     <li>โปรนี้ต้องจองในงาน หรือต้องรับรถภายในวันไหน</li><li>ดอกเบี้ยพิเศษต้องดาวน์ขั้นต่ำเท่าไร ผ่อนได้กี่งวด</li>
     <li>ประกันชั้น 1 ที่แถม ซ่อมห้างหรือซ่อมอู่ ทุนประกันเท่าไร</li><li>รับประกันแบตเตอรี่ต้องเข้าศูนย์ตามระยะไหม มีเงื่อนไขเจ้าของคนแรกหรือเปล่า</li>
     <li>วันส่งมอบรถประมาณเมื่อไร สีที่ต้องการมีของไหม</li><li>ถ้ายกเลิกการจอง ได้เงินจองคืนไหม ขอเงื่อนไขเป็นลายลักษณ์อักษร</li></ol></div>
   <div class="panel"><h3>ทำไมโปร EV ช่วงนี้แรง</h3><p>ตามข่าวที่ผู้จัดงานและสื่อรายงาน โครงสร้างภาษีสรรพสามิตของรถยนต์ไฟฟ้านำเข้าจะเปลี่ยนตั้งแต่ 1 มกราคม 2570 ค่ายรถจึงเร่งระบายรถในงานนี้ ถ้าสนใจรถนำเข้า ถามพนักงานขายให้ชัดว่ารุ่นที่จองได้รับผลหรือไม่ และต้องจดทะเบียนหรือรับรถก่อนวันไหนจึงจะได้ราคานี้ ช่อง "ที่มา" ในหน้ารถแต่ละรุ่นบอกว่าผลิตในไทยหรือนำเข้า</p><a class="small" href="https://www.naewna.com/n/?p=215476" target="_blank" rel="noopener">ข่าวเปิดงาน Motor Expo 2026 (แนวหน้า)</a></div>
   <div class="panel" id="assume"><h3>สมมติฐานที่ใช้คำนวณ (ปรับได้)</h3>
     <label class="small">ระยะทางต่อปี <b>${fmt(o.kmYear)} กม.</b></label><input type="range" min="5000" max="50000" step="1000" value="${o.kmYear}" data-k="kmYear">
     <label class="small">น้ำมันเบนซิน <b>${o.petrol} บ./ลิตร</b></label><input type="range" min="25" max="50" step="0.5" value="${o.petrol}" data-k="petrol">
     <label class="small">ดีเซล <b>${o.diesel} บ./ลิตร</b></label><input type="range" min="25" max="45" step="0.5" value="${o.diesel}" data-k="diesel">
     <label class="small">ค่าไฟชาร์จ <b>${o.elec} บ./หน่วย</b> (บ้าน ~4.5 · ตู้ชาร์จเร็ว ~7–8)</label><input type="range" min="3" max="9" step="0.1" value="${o.elec}" data-k="elec">
     <ul class="small muted" style="margin-top:10px"><li>ประกันชั้น 1 ปีแรก: ประมาณ 1.6–2.8% ของราคารถ (รถแพงสัดส่วนต่ำลง) รถ EV ×1.4 ปลั๊กอิน ×1.2 กระบะ ×0.9 แสดงเป็นช่วง ±15% ปีต่อไปลดลงปีละ ~10%</li><li>พ.ร.บ.: รถเก๋ง/SUV ไม่เกิน 7 ที่นั่ง 645.21 บาท กระบะ 967.28 บาท รถตู้ 1,182.35 บาท</li><li>ภาษีรถยนต์: รถน้ำมัน/ไฮบริดคิดตามซีซี รถ EV และกระบะคิดตามน้ำหนัก (ตารางกรมการขนส่งทางบก โดยประมาณ)</li><li>อัตราสิ้นเปลืองใช้ตัวเลขทางการ × 0.85 ใกล้การใช้งานจริง ปลั๊กอินไฮบริดสมมติวิ่งไฟฟ้าครึ่งหนึ่ง</li><li>ค่างวดคิดแบบดอกเบี้ยคงที่ (flat rate) ตามที่ไฟแนนซ์รถในไทยใช้</li></ul></div>
   <div class="panel"><h3>ข้อมูลมาจากไหน</h3><p>ทีมรวบรวมราคา โปรโมชัน สเปค และการรับประกันจากเว็บไซต์ทางการของแต่ละแบรนด์ ข่าวและผังงานของผู้จัด (motorexpo.co.th) และสื่อยานยนต์ไทย ทุกราคาและโปรมีลิงก์ที่มากำกับในหน้ารถ โปรในงานเปลี่ยนได้ทุกวัน ใช้เว็บนี้เป็นจุดเริ่มต้น แล้วยืนยันกับพนักงานขายที่บูธ</p>
   <p class="small muted">อัปเดตล่าสุด ${esc(new Date(S.data.generatedAt).toLocaleString('th-TH'))} · ${S.models.length} รุ่น ${S.models.reduce((s, m) => s + m.variants.length, 0)} รุ่นย่อย ${S.models.reduce((s, m) => s + m.images.length, 0)} ภาพ</p></div>
  </div></section>`;
  v.querySelectorAll('#assume input').forEach(i => i.addEventListener('change', () => { o[i.dataset.k] = +i.value; saveOpts(); info(); toast('บันทึกสมมติฐานแล้ว'); }));
}

// ================= PERSONAL PAGE ("โบรชัวร์ของคุณ") =================
const PRIO = [['deal', 'ดีลคุ้มสุด'], ['save', 'ประหยัดค่าใช้จ่าย'], ['safe', 'ปลอดภัย'], ['power', 'แรง'], ['space', 'กว้าง'], ['range', 'วิ่งไกล']];
export function mine(h) {
  const v = view(), [, pt = 'any', band = 'any', use = 'any', prio = 'deal'] = h.split('-');
  const PTS = { ice: ['ICE', 'DIESEL'], hy: ['HEV', 'MHEV', 'PHEV', 'EREV'], ev: ['BEV'] }[pt];
  const B = BANDS.find(b => b[0] === band);
  const U = { city: { b: ['hatchback', 'sedan', 'suv'] }, fam5: { b: ['suv', 'sedan', 'wagon', 'hatchback'], seats: 5 }, fam7: { b: ['mpv', 'ppv', 'suv', 'van'], seats: 7 }, work: { b: ['pickup', 'ppv', 'van', 'truck'] }, fun: { b: ['coupe', 'convertible', 'sedan', 'hatchback'] } }[use];
  const label = k => { for (const s of PICK) { const o = s.o.find(x => x[0] === k); if (o) return o[1]; } return null; };
  const tags = [pt !== 'any' && label(pt), band !== 'any' && B?.[1], use !== 'any' && label(use)].filter(Boolean);
  const o = S.opts, all = [], cl = (x, a, b) => Math.max(a, Math.min(b, x));
  for (const m of S.models) {
    if (m.status === 'concept' || !m.variants.length) continue;
    if (U && !U.b.includes(m.bodyType)) continue;
    const vs = m.variants.filter(x => { const p = vPrice(x); return p && (!PTS || PTS.includes(x.powertrain)) && (!B || (p > B[2] && p <= B[3])) && (!U?.seats || (x.specs.seats || 5) >= U.seats); });
    if (!vs.length) continue;
    const x = vs.reduce((a, y) => (y.discount || 0) > (a.discount || 0) || ((y.discount || 0) === (a.discount || 0) && vPrice(y) < vPrice(a)) ? y : a), p = vPrice(x), s = x.specs, w = m.warranty || {};
    const t = tco(x, m, o), energyM = t ? t.parts.energy / o.years / 12 : null;
    const base = (x.discount && x.priceList ? Math.min(3, x.discount / x.priceList * 12) : 0) + (x.freeIns ? .6 : 0) + (m.atShow ? .5 : 0) + (m.images.length ? .8 : 0) + Math.min(1, (w.vehicleYears || 0) / 8) + (s.powerHp ? .2 : 0)
      + (use === 'city' && s.lengthMm ? (s.lengthMm < 4300 ? .8 : s.lengthMm < 4600 ? .3 : -.5) : 0) + (use === 'fun' && s.powerHp ? Math.min(1.5, s.powerHp / 300) : 0) + (use === 'fam7' && (s.seats || 0) >= 7 ? .6 : 0);
    const safeN = (s.airbags || 0) + 2 * (s.adas?.length || 0), reach = x.powertrain === 'BEV' ? (s.rangeKm || 0) : (s.fuelKmL && s.fuelTankL ? s.fuelKmL * s.fuelTankL : 0);
    const ps = { deal: 0, save: energyM == null ? 0 : cl(1.6 - energyM / 2500, 0, 1.6), safe: cl(safeN / 12, 0, 1.6), power: cl((s.powerHp || 0) / 220, 0, 1.6), space: cl(((s.wheelbaseMm || 2600) - 2500) / 350 + ((s.seats || 5) - 5) * .25, 0, 1.6), range: cl(reach / 450, 0, 1.6) }[prio] ?? 0;
    const why = [];
    if (prio === 'save' && energyM != null) why.push(`ค่าพลังงานประมาณ ${fmt(energyM)} บาท/เดือน`);
    if (prio === 'safe' && safeN) why.push(`ถุงลม ${s.airbags || '–'} ใบ ระบบช่วยขับ ${s.adas?.length || 0} อย่าง`);
    if (prio === 'power' && s.powerHp) why.push(`กำลัง ${fmt(s.powerHp)} แรงม้า`);
    if (prio === 'space' && s.wheelbaseMm) why.push(`ฐานล้อ ${fmt(s.wheelbaseMm)} มม.`);
    if (x.discount) why.push(`ลดเงินสด ${fmt(x.discount)} บาทในงาน`);
    if (x.freeIns) why.push(`แถมประกันชั้น 1 ฟรี ${x.freeIns} ปี`);
    if (x.powertrain === 'BEV' && s.rangeKm) why.push(`วิ่งได้ ${fmt(s.rangeKm)} กม. ต่อชาร์จ`);
    if (s.fuelKmL) why.push(`ประหยัดน้ำมัน ${s.fuelKmL} กม./ลิตร`);
    if (w.batteryLifetime) why.push('รับประกันแบตเตอรี่ตลอดอายุการใช้งาน'); else if (w.vehicleYears) why.push(`รับประกันตัวรถ ${w.vehicleYears} ปี`);
    if ((s.seats || 0) >= 7) why.push(`${s.seats} ที่นั่ง`);
    if (m.newAtShow) why.push('เปิดตัวใหม่ในงานนี้');
    all.push({ m, x, p, sc: base * (prio === 'deal' ? 1 : .5) + ps * 2.2, why, energyM });
  }
  all.sort((a, b) => b.sc - a.sc);
  const per = {}, top = all.filter(r => (per[r.m.brandId] = (per[r.m.brandId] || 0) + 1) <= 2).slice(0, 6);
  const href = k => `#mine-${pt}-${band}-${use}-${k}`;
  const head = `<a class="back" href="#home">‹ ตอบคำถามใหม่</a>
    <p class="bro-k">โบรชัวร์ของคุณ · คัดโดย AI ของ ExpoHop</p>
    <h1>${top.length ? `${top.length} คันที่เหมาะกับคุณที่สุด` : 'ยังไม่มีรุ่นที่ตรงทุกข้อ'}</h1>
    <div class="row" style="margin-bottom:14px">${tags.map(t => `<span class="chip on">${esc(t)}</span>`).join('') || '<span class="chip on">ทุกแบบ ทุกงบ</span>'}<span class="muted small">คัดจาก ${fmt(S.models.length)} รุ่นในงาน เข้าเงื่อนไข ${fmt(all.length)} รุ่น</span></div>`;
  if (!top.length) {
    v.innerHTML = `<section class="band"><div class="wrap">${head}<p class="muted">ลองขยายงบ หรือเลือก "ยังไม่แน่ใจ" ในบางข้อ</p><div class="row"><a class="btn" href="#home">ตอบใหม่</a><a class="btn ghost" href="#cars">ดูรถทั้งหมด</a></div></div></section>`;
    return;
  }
  // plain-language findings from the matched cars
  const best = (f, dir = 1) => all.reduce((a, r) => (f(r) ?? -Infinity) * dir > (f(a) ?? -Infinity) * dir ? r : a, all[0]);
  const ins = [], prices = all.map(r => r.p);
  ins.push(`มี <b>${fmt(all.length)} รุ่น</b>ที่ตรงกับคำตอบของคุณ ราคาในงานตั้งแต่ ${fmt(Math.min(...prices))} ถึง ${fmt(Math.max(...prices))} บาท`);
  const bd = best(r => r.x.discount || 0); if (bd.x.discount) ins.push(`ลดเงินสดมากที่สุดคือ <b>${esc(fullName(bd.m))}</b> ลด ${fmt(bd.x.discount)} บาท`);
  const evs = all.filter(r => r.x.powertrain === 'BEV' && r.x.specs.rangeKm);
  if (evs.length) { const r = evs.reduce((a, c) => c.x.specs.rangeKm > a.x.specs.rangeKm ? c : a); ins.push(`วิ่งไกลที่สุดต่อชาร์จคือ <b>${esc(fullName(r.m))}</b> ${fmt(r.x.specs.rangeKm)} กม.`); }
  else { const fs = all.filter(r => r.x.specs.fuelKmL); if (fs.length) { const r = fs.reduce((a, c) => c.x.specs.fuelKmL > a.x.specs.fuelKmL ? c : a); ins.push(`ประหยัดน้ำมันที่สุดคือ <b>${esc(fullName(r.m))}</b> ${r.x.specs.fuelKmL} กม./ลิตร`); } }
  const bw = best(r => r.m.warranty?.vehicleYears || 0); if (bw.m.warranty?.vehicleYears) ins.push(`รับประกันตัวรถนานที่สุดคือ <b>${esc(fullName(bw.m))}</b> ${bw.m.warranty.vehicleYears} ปี`);
  const en = top.map(r => r.energyM).filter(x => x != null); if (en.length) ins.push(`ค่าพลังงานของ ${top.length} คันที่แนะนำ เฉลี่ยประมาณ <b>${fmt(en.reduce((a, b) => a + b, 0) / en.length)} บาท/เดือน</b> (วิ่ง ${fmt(o.kmYear)} กม./ปี)`);
  const imp = top.filter(r => r.x.powertrain === 'BEV' && /นำเข้า/.test(r.m.origin || '')).length; if (imp) ins.push(`ใน 6 คันนี้มี ${imp} คันเป็นรถไฟฟ้านำเข้า ซึ่งโครงสร้างภาษีจะเปลี่ยน 1 ม.ค. 2570 ควรถามเซลส์เรื่องกำหนดรับรถ`);
  const t3 = top.slice(0, 3);
  const cmpRow = (lab, f) => `<tr><td>${lab}</td>${t3.map(r => `<td class="n">${f(r)}</td>`).join('')}</tr>`;
  const ids = [...new Set(top.map(r => S.boothOf[r.m.brandId]))], tour = ids.length ? planTour(ids, 'E2') : null;
  const stops = {}; tour?.order.forEach((id, i) => stops[id] = i + 1);
  const mins = tour ? Math.round(tour.meters / 55 + tour.order.length * 8) : 0;
  v.innerHTML = `<section class="band"><div class="wrap bro">${head}
    <div class="prio noprint"><b>อยากให้เน้นเรื่องไหน</b><div class="pills">${PRIO.map(([k, t]) => `<a class="pill" href="${href(k)}" aria-pressed="${k === prio}">${t}</a>`).join('')}</div></div>
    <div class="panel aibox"><h3>AI สรุปให้คุณ</h3><ul>${ins.map(x => `<li>${x}</li>`).join('')}</ul></div>
    <div class="bro-list">${top.map((r, i) => { const off = r.x.net && r.x.priceList && r.x.net < r.x.priceList, b = brandOf(r.m); return `<article class="bro-car">
      <a class="ph" href="#car-${esc(r.m.id)}" aria-label="${esc(fullName(r.m))}">${imgTag(r.m)}<span class="rank">${i + 1}</span></a>
      <div><div class="meta"><span class="bn">${esc(b.name)}</span>${boothChip(b)}${ptChip(r.x.powertrain)}</div>
        <a class="nm" href="#car-${esc(r.m.id)}">${esc(shortName(r.m))}</a><div class="small muted">รุ่นย่อย ${esc(r.x.name)}</div>
        <div class="pr"><span class="${off ? 'now' : 'list'} price">${fmt(r.p)}</span>${off ? `<span class="was price">${fmt(r.x.priceList)}</span>` : ''}<span class="sub">บาท</span></div>
        <div class="sub">ผ่อนประมาณ ${fmt(installment(r.p, o.down, o.loanYears, o.rate))} บาท/เดือน</div>
        <ul class="why">${r.why.slice(0, 4).map(w => `<li>${esc(w)}</li>`).join('')}</ul>
        <div class="row"><a class="btn sm" href="#car-${esc(r.m.id)}">ดูรายละเอียด</a><button class="btn ghost sm" type="button" data-fav="${esc(r.m.id)}" aria-pressed="${S.fav.has(r.m.id)}">♡ บันทึก</button></div></div></article>`; }).join('')}</div>
    ${t3.length > 1 ? `<h2 style="margin-top:28px">เทียบ ${t3.length} อันดับแรก</h2><div class="panel"><div class="scroll"><table class="minicmp"><thead><tr><th></th>${t3.map(r => `<th class="n">${esc(r.m.name)}</th>`).join('')}</tr></thead><tbody>
      ${cmpRow('ราคาในงาน', r => fmt(r.p))}${cmpRow('ผ่อนต่อเดือน (ประมาณ)', r => fmt(installment(r.p, o.down, o.loanYears, o.rate)))}
      ${cmpRow('ค่าพลังงานต่อเดือน', r => r.energyM != null ? fmt(r.energyM) : '–')}
      ${cmpRow('รับประกันตัวรถ', r => r.m.warranty?.vehicleYears ? r.m.warranty.vehicleYears + ' ปี' : '–')}${cmpRow('ประกันชั้น 1 ฟรี', r => r.x.freeIns ? r.x.freeIns + ' ปี' : '–')}${cmpRow('บูธ', r => esc(brandOf(r.m).booth))}
      </tbody></table></div><p class="small muted scrollhint noprint">เลื่อนตารางไปทางขวาเพื่อดูคันถัดไป</p><button class="btn ghost sm noprint" type="button" id="bcmp" style="margin-top:12px">เทียบแบบละเอียดทุกสเปค</button></div>` : ''}
    <h2 style="margin-top:28px">เส้นทางเดินไปดูรถเหล่านี้</h2>
    <p class="muted">${tour ? `${tour.order.length} บูธ เดินประมาณ ${fmt(tour.meters)} เมตร ใช้เวลาราว ${mins >= 60 ? Math.floor(mins / 60) + ' ชม. ' + (mins % 60) + ' นาที' : mins + ' นาที'} เริ่มจากทางเข้า Challenger 1` : ''}</p>
    <div id="bmap"></div>
    <ol class="bro-stops">${(tour?.order || []).map(id => { const g = S.mapBooths.find(b => b.id === id); return `<li><b>${esc(g?.label || '')}</b> <span class="muted">บูธ ${esc(g?.booth || '')}</span> — ${top.filter(r => S.boothOf[r.m.brandId] === id).map(r => esc(r.m.name)).join(', ')}</li>`; }).join('')}</ol>
    <div class="row noprint" style="margin-top:22px"><button class="btn" type="button" id="bcopy">คัดลอกไปส่งใน LINE</button><button class="btn ghost" type="button" id="bprint">พิมพ์ / บันทึกเป็น PDF</button><button class="btn ghost" type="button" id="ball">ดูทั้งหมด ${fmt(all.length)} รุ่นที่เข้าเงื่อนไข</button></div>
    <p class="small muted" style="margin-top:14px">ผู้ช่วย AI ของ ExpoHop จัดอันดับอัตโนมัติด้วยสูตรให้คะแนน: ใช้ข้อมูลรถทุกรุ่นในงานที่ AI รวบรวมและตรวจทานจากเว็บทางการ แล้วให้คะแนนตามคำตอบของคุณ ส่วนลด ของแถม และการรับประกัน ไม่มีค่ายใดจ่ายเงินเพื่อให้ติดอันดับ โปรเปลี่ยนได้ทุกวัน ยืนยันกับเซลส์ที่บูธอีกครั้ง</p>
  </div></section>`;
  const map = mountMap($('#bmap'), { route: tour, stops, startGate: 'E2', height: Math.round(Math.min(440, Math.max(300, $('#bmap').clientWidth / 2.9))), onPick: id => S.brands[id] && (location.hash = 'brand-' + id) });
  $('#bcmp')?.addEventListener('click', () => { S.cmp = t3.map(r => ({ m: r.m.id, v: r.m.variants.indexOf(r.x) })); saveCmp(); location.hash = 'compare'; });
  $('#bprint').addEventListener('click', () => window.print());
  $('#ball').addEventListener('click', () => { S.f = { ...F0, ids: all.map(r => r.m.id) }; S.fLimit = 48; location.hash = 'cars'; });
  $('#bcopy').addEventListener('click', async () => {
    const txt = `รถที่เหมาะกับฉันที่ Motor Expo 2026${tags.length ? ' (' + tags.join(' · ') + ')' : ''}\n` + top.map((r, i) => `${i + 1}. ${fullName(r.m)} ${fmt(r.p)} บาท · บูธ ${brandOf(r.m).booth}`).join('\n') + `\nดูรายละเอียด: ${location.href}`;
    try { await navigator.clipboard.writeText(txt); toast('คัดลอกแล้ว วางใน LINE ได้เลย'); } catch { toast('คัดลอกไม่ได้บนอุปกรณ์นี้'); }
  });
  track('bro');
  return () => map.destroy();
}

// ================= VISIT STATS (anonymous counters) =================
export async function stats() {
  const v = view(), days = [...Array(14)].map((_, i) => { const d = new Date(); d.setDate(d.getDate() - (13 - i)); return d; });
  v.innerHTML = `<section class="band"><div class="wrap" style="max-width:860px"><h1>สถิติผู้เข้าชม</h1><p class="muted">นับแบบไม่ระบุตัวตน ไม่ใช้คุกกี้ ตัวเลขเป็นค่าประมาณ (รวมบอตบางส่วน และไม่นับคนที่บล็อกสคริปต์)</p><div class="kpis" id="sk"><div class="kpi"><b>…</b><span>กำลังโหลด</span></div></div><h2 style="margin-top:22px">14 วันล่าสุด</h2><div class="panel" id="sd"></div></div></section>`;
  const [visits, uniq, bro, ...per] = await Promise.all([count('visits'), count('uniq'), count('bro'), ...days.map(d => count(dayKey(d)))]);
  if (!document.getElementById('sk')) return;
  $('#sk').innerHTML = `<div class="kpi"><b>${fmt(visits)}</b><span>ครั้งที่เข้าชมทั้งหมด</span></div><div class="kpi"><b>${fmt(uniq)}</b><span>เครื่องที่เข้าครั้งแรก</span></div><div class="kpi"><b>${fmt(per[13])}</b><span>เข้าชมวันนี้</span></div><div class="kpi"><b>${fmt(bro)}</b><span>โบรชัวร์ที่ถูกสร้าง</span></div>`;
  const mx = Math.max(1, ...per);
  $('#sd').innerHTML = days.map((d, i) => `<div class="srow"><span>${d.toLocaleDateString('th-TH', { day: 'numeric', month: 'short' })}</span><div class="scorebar"><i style="width:${per[i] / mx * 100}%;background:var(--acc)"></i></div><b class="num">${fmt(per[i])}</b></div>`).join('');
}
