// Walking graph traced from the official Motor Expo 2026 floor plan (2576×1409 canvas, y down).
// Aisles are segments; booths get "doors" on the aisles they face; Dijkstra finds walking paths.
export const PX_PER_M = 5.4;   // A02 is 25 m wide = 135 px
const H = [ // horizontal aisles [y, x0, x1]
  [298, 70, 2525], [556, 165, 2405], [686, 165, 2405], [945, 70, 2350]
];
const gapsTop = [220, 332, 425, 670, 964, 1190, 1362, 1497, 1817, 1921, 2401];
const gapsMid = [172, 295, 440, 625, 817, 964, 1082, 1148, 1254, 1372, 1438, 1585, 1637, 1755, 1816, 1883, 1993, 2098, 2260, 2322, 2405];
const gapsBot = [260, 562, 845, 958, 1112, 1239, 1341, 1470, 1600, 1761, 1892, 2350];
const V = [ // vertical aisles [x, y0, y1]
  ...gapsTop.map(x => [x, 298, 556]), ...gapsMid.map(x => [x, 556, 686]), ...gapsBot.map(x => [x, 686, 945]), [2405, 556, 700]
];

let G = null;
function key(x, y) { return Math.round(x) + ',' + Math.round(y); }

export function buildGraph(booths, entrances) {
  const nodes = new Map(); // key → {x,y,adj:Map}
  const onH = H.map(() => new Set()), onV = V.map(() => new Set());
  const add = (x, y) => { const k = key(x, y); if (!nodes.has(k)) nodes.set(k, { x: Math.round(x), y: Math.round(y), adj: new Map() }); return k; };
  // intersections
  H.forEach(([y, x0, x1], i) => V.forEach(([x, y0, y1], j) => {
    if (x >= x0 - 1 && x <= x1 + 1 && y >= y0 - 1 && y <= y1 + 1) { const k = add(x, y); onH[i].add(k); onV[j].add(k); }
  }));
  H.forEach(([y, x0, x1], i) => { onH[i].add(add(x0, y)); onH[i].add(add(x1, y)); });
  V.forEach(([x, y0, y1], j) => { onV[j].add(add(x, y0)); onV[j].add(add(x, y1)); });
  // doors
  const doors = {};
  for (const b of booths) {
    const [rx, ry, rw, rh] = b.rect, cx = rx + rw / 2, cy = ry + rh / 2, list = [];
    H.forEach(([y, x0, x1], i) => {
      if ((Math.abs(y - (ry + rh)) <= 28 || Math.abs(y - ry) <= 28) && cx >= x0 && cx <= x1) { const k = add(cx, y); onH[i].add(k); list.push(k); }
    });
    V.forEach(([x, y0, y1], j) => {
      if ((Math.abs(x - rx) <= 28 || Math.abs(x - (rx + rw)) <= 28) && cy >= y0 && cy <= y1 && !list.length) { const k = add(x, cy); onV[j].add(k); list.push(k); }
    });
    doors[b.id] = list;
  }
  // entrances connect straight up to the front aisle
  const ent = {};
  for (const e of entrances) { const a = add(e.x, e.y), b = add(e.x, 945); onH[3].add(b); link(nodes, a, b); ent[e.id] = a; }
  // chain nodes along each segment
  onH.forEach(set => chain(nodes, [...set].sort((a, b) => nodes.get(a).x - nodes.get(b).x)));
  onV.forEach(set => chain(nodes, [...set].sort((a, b) => nodes.get(a).y - nodes.get(b).y)));
  G = { nodes, doors, ent };
  return G;
}
function link(nodes, a, b) {
  const A = nodes.get(a), B = nodes.get(b), d = Math.hypot(A.x - B.x, A.y - B.y);
  A.adj.set(b, d); B.adj.set(a, d);
}
function chain(nodes, arr) { for (let i = 1; i < arr.length; i++) link(nodes, arr[i - 1], arr[i]); }

function dijkstra(src) {
  const dist = new Map([[src, 0]]), prev = new Map(), done = new Set(), q = [[0, src]];
  while (q.length) {
    q.sort((a, b) => a[0] - b[0]);
    const [d, u] = q.shift(); if (done.has(u)) continue; done.add(u);
    for (const [v, w] of G.nodes.get(u).adj) {
      const nd = d + w; if (nd < (dist.get(v) ?? Infinity)) { dist.set(v, nd); prev.set(v, u); q.push([nd, v]); }
    }
  }
  return { dist, prev };
}
const cache = new Map();
function sp(src) { if (!cache.has(src)) cache.set(src, dijkstra(src)); return cache.get(src); }
function pathTo(src, dst) {
  const { prev } = sp(src), out = [dst]; let c = dst;
  while (c !== src && prev.has(c)) { c = prev.get(c); out.push(c); }
  return out.reverse().map(k => { const n = G.nodes.get(k); return [n.x, n.y]; });
}
// best door pair between a node and a booth
function bestDoor(src, boothId) {
  const { dist } = sp(src); let best = null, bd = Infinity;
  for (const d of G.doors[boothId] || []) { const v = dist.get(d) ?? Infinity; if (v < bd) { bd = v; best = d; } }
  return [best, bd];
}

/** Order booths into a short walking tour from an entrance. Returns {order, points, meters}. */
export function planTour(boothIds, entranceId) {
  const start = G.ent[entranceId] || Object.values(G.ent)[0];
  const ids = boothIds.filter(id => (G.doors[id] || []).length);
  // distance matrix using each booth's first door as its anchor (good enough for ordering)
  const anchor = id => G.doors[id][0];
  const D = (a, b) => sp(a).dist.get(b) ?? 1e9;
  let rest = [...ids], cur = start, order = [];
  while (rest.length) {
    let bi = 0, bd = Infinity;
    rest.forEach((id, i) => { const d = Math.min(...G.doors[id].map(k => D(cur, k))); if (d < bd) { bd = d; bi = i; } });
    const id = rest.splice(bi, 1)[0]; order.push(id); cur = bestDoor(cur, id)[0];
  }
  // 2-opt on anchors (open path from start)
  const len = o => { let s = 0, p = start; for (const id of o) { s += D(p, anchor(id)); p = anchor(id); } return s; };
  let improved = true, guard = 0;
  while (improved && guard++ < 60) {
    improved = false;
    for (let i = 0; i < order.length - 1; i++) for (let j = i + 1; j < order.length; j++) {
      const o2 = [...order.slice(0, i), ...order.slice(i, j + 1).reverse(), ...order.slice(j + 1)];
      if (len(o2) + 1 < len(order)) { order = o2; improved = true; }
    }
  }
  // build the walked polyline door to door
  let points = [], meters = 0, p = start; const legs = [];
  for (const id of order) {
    const [d, dist] = bestDoor(p, id);
    const seg = pathTo(p, d); points = points.concat(points.length ? seg.slice(1) : seg);
    meters += dist / PX_PER_M; legs.push(Math.round(dist / PX_PER_M)); p = d;
  }
  return { order, points: simplify(points), meters: Math.round(meters), legs, start: G.nodes.get(start) };
}
function simplify(pts) {
  return pts.filter((p, i) => {
    if (i === 0 || i === pts.length - 1) return true;
    const a = pts[i - 1], c = pts[i + 1];
    return !((a[0] === p[0] && p[0] === c[0]) || (a[1] === p[1] && p[1] === c[1]));
  });
}
export function doorPoint(boothId) { const k = (G?.doors[boothId] || [])[0]; return k ? [G.nodes.get(k).x, G.nodes.get(k).y] : null; }
