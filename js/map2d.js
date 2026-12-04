// SVG floor map (flat or tilted). Coordinates follow the official floor plan (2576×1409).
import { esc } from './util.js';
const HALLS = [[62, 880, 'Challenger 1', '#7fc49a'], [880, 1660, 'Challenger 2', '#a9a3e0'], [1660, 2535, 'Challenger 3', '#f0a0a0']];
export const VB = [40, 236, 2520, 772];

function label(b, size) {
  const [x, y, w, h] = b.rect, t = b.short || b.label;
  const vertical = w < 70 && h > 150;
  const fs = Math.max(13, Math.min(size || 30, (vertical ? h : w) / Math.max(4, t.length * 0.62)));
  const cx = x + w / 2, cy = y + h / 2;
  return `<text x="${cx}" y="${cy}" font-size="${fs.toFixed(0)}" text-anchor="middle" dominant-baseline="central"${vertical ? ` transform="rotate(-90 ${cx} ${cy})"` : ''} class="bl">${esc(t)}</text>`;
}
const pathD = pts => pts.map((p, i) => (i ? 'L' : 'M') + p[0] + ' ' + p[1]).join(' ');
const plen = pts => pts.reduce((s, p, i) => i ? s + Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) : 0, 0);

/** Returns SVG markup. o: {booths, extras, entrances, route:{points,order,start}, stops:{id:n}, highlight:Set, tilt, startGate} */
export function mapSVG(o) {
  const tilt = !!o.tilt, hi = o.highlight || new Set(), stops = o.stops || {};
  const anim = !matchMedia('(prefers-reduced-motion: reduce)').matches;
  let s = `<svg viewBox="${VB.join(' ')}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="แผนผังงาน Motor Expo 2026" font-family="Chakra Petch, sans-serif">`;
  s += `<style>.bl{fill:#0b0b0c;font-weight:600;pointer-events:none}.sel .bl{fill:#e02a0e}.br{cursor:pointer}.br:hover rect.bx{fill:#ffe9e4}</style>`;
  // hall bands and floor
  for (const [x0, x1, name, c] of HALLS) {
    s += `<rect x="${x0}" y="246" width="${x1 - x0}" height="24" fill="${c}" opacity=".9"/><text x="${x0 + 14}" y="262" font-size="17" fill="#0b0b0c" font-weight="700">${name}</text>`;
  }
  s += `<rect x="62" y="275" width="2473" height="700" rx="8" fill="#e4e4df"/>`;
  s += `<rect x="62" y="975" width="2473" height="30" fill="#d3d3cd"/><text x="80" y="996" font-size="16" fill="#55555b">ล็อบบี้ / ทางเดินหน้าฮอลล์</text>`;
  const all = [...(o.extras || []), ...o.booths];
  for (const b of all) {
    const [x, y, w, h] = b.rect, sel = hi.has(b.id) || stops[b.id];
    const top = b.kind === 'car' ? '#ffffff' : b.kind === 'service' ? '#ffe08a' : b.kind === 'used' ? '#cfcfd6' : '#dcdce0';
    s += `<g class="br${sel ? ' sel' : ''}" data-id="${esc(b.id)}" tabindex="0" role="button" aria-label="${esc(b.label)} บูธ ${esc(b.booth)}">`;
    if (tilt) s += `<rect x="${x + 6}" y="${y + 12}" width="${w}" height="${h}" rx="3" fill="#000000" opacity=".55"/><rect x="${x}" y="${y + h - 3}" width="${w}" height="12" fill="${sel ? '#b3200a' : '#9a9aa3'}"/>`;
    s += `<rect class="bx" x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="${top}"${sel ? ' stroke="#ff3d1f" stroke-width="7"' : ' stroke="#b9b9b3" stroke-width="1.5"'}/>`;
    if (b.kind !== 'service' && w > 30) s += label(b, b.kind === 'car' ? 30 : 18);
    s += `</g>`;
  }
  // entrances
  for (const e of o.entrances || []) {
    const on = e.id === o.startGate;
    s += `<g><path d="M${e.x} 1000 l-12 -18 h8 v-14 h8 v14 h8z" fill="${on ? '#ff3d1f' : '#5b6386'}"/>${on ? `<text x="${e.x}" y="1003" font-size="15" text-anchor="middle" fill="#ff3d1f" font-weight="700" dy="0">เริ่ม</text>` : ''}</g>`;
  }
  // route
  if (o.route && o.route.points.length > 1) {
    const d = pathD(o.route.points), L = Math.round(plen(o.route.points));
    s += `<path d="${d}" fill="none" stroke="#fff" stroke-width="14" stroke-linejoin="round" stroke-linecap="round" opacity=".85"/>`;
    s += `<path d="${d}" fill="none" stroke="#ff3d1f" stroke-width="8" stroke-linejoin="round" stroke-linecap="round"${anim ? ` stroke-dasharray="${L}" stroke-dashoffset="${L}" style="animation:dash ${Math.min(6, 1.5 + L / 2500)}s ease-out forwards"` : ''}/>`;
    if (anim) s += `<circle r="11" fill="#fff" stroke="#ff3d1f" stroke-width="5"><animateMotion dur="${Math.max(6, L / 260).toFixed(1)}s" repeatCount="indefinite" path="${d}"/></circle>`;
  }
  for (const [id, n] of Object.entries(stops)) {
    const b = o.booths.find(x => x.id === id); if (!b) continue;
    const [x, y, w] = b.rect;
    s += `<g pointer-events="none"><circle cx="${x + w - 4}" cy="${y + 4}" r="24" fill="#ff3d1f" stroke="#fff" stroke-width="4"/><text x="${x + w - 4}" y="${y + 5}" font-size="26" font-weight="700" fill="#fff" text-anchor="middle" dominant-baseline="central">${n}</text></g>`;
  }
  return s + '</svg>';
}

/** Pan / pinch / wheel zoom on an <svg> by editing its viewBox. */
export function panZoom(svg) {
  let vb = [...VB]; const set = () => svg.setAttribute('viewBox', vb.map(v => v.toFixed(1)).join(' '));
  const pts = new Map(); let last = null;
  const toSvg = (cx, cy) => { const r = svg.getBoundingClientRect(); const k = Math.max(vb[2] / r.width, vb[3] / r.height); return [k, cx - r.left, cy - r.top]; };
  const zoom = (f, cx, cy) => {
    const r = svg.getBoundingClientRect(), nx = vb[0] + (cx - r.left) / r.width * vb[2], ny = vb[1] + (cy - r.top) / r.height * vb[3];
    const w = Math.min(VB[2] * 1.2, Math.max(400, vb[2] * f)), h = w * VB[3] / VB[2];
    vb = [nx - (nx - vb[0]) * w / vb[2], ny - (ny - vb[1]) * h / vb[3], w, h]; set();
  };
  svg.addEventListener('wheel', e => { e.preventDefault(); zoom(e.deltaY > 0 ? 1.15 : 0.87, e.clientX, e.clientY); }, { passive: false });
  svg.addEventListener('pointerdown', e => { pts.set(e.pointerId, [e.clientX, e.clientY]); last = null; });
  svg.addEventListener('pointermove', e => {
    if (!pts.has(e.pointerId)) return;
    const prev = pts.get(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]);
    if (pts.size === 1) {
      const [k] = toSvg(0, 0), dx = (e.clientX - prev[0]) * k, dy = (e.clientY - prev[1]) * k;
      if (Math.abs(dx) + Math.abs(dy) > 0.5) { vb[0] -= dx; vb[1] -= dy; set(); svg.dataset.dragged = '1'; }
    } else if (pts.size === 2) {
      const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (last) zoom(last / d, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); last = d; svg.dataset.dragged = '1';
    }
  });
  const up = e => { pts.delete(e.pointerId); last = null; setTimeout(() => delete svg.dataset.dragged, 30); };
  svg.addEventListener('pointerup', up); svg.addEventListener('pointercancel', up);
  let home = [...VB];
  return { reset() { vb = [...home]; set(); }, zoom, pan(f) { vb[0] = Math.max(VB[0] - 60, Math.min(VB[0] + VB[2] - vb[2] + 60, vb[0] + vb[2] * f)); set(); }, view(x, y, w, h) { home = [x, y, w, h]; vb = [...home]; set(); } };
}
