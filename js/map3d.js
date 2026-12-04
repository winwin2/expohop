// Interactive 3D hall map (Three.js, loaded on demand). Same coordinates as map2d.
const THREE_URL = 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';
let THREE = null;
const HALL_C = { 1: '#7fc49a', 2: '#a9a3e0', 3: '#f0a0a0' };
const W = (x, y) => [x - 1300, y - 625];

function hallOf(b) { return b.hall || (b.rect[0] < 880 ? 1 : b.rect[0] < 1660 ? 2 : 3); }
function labelTex(b, sel, n) {
  const [, , w, h] = b.rect, cw = 512, ch = Math.max(96, Math.min(1024, Math.round(512 * h / w)));
  const c = document.createElement('canvas'); c.width = cw; c.height = ch;
  const g = c.getContext('2d');
  g.fillStyle = b.kind === 'car' ? '#ffffff' : b.kind === 'service' ? '#ffe08a' : '#e9ecf7'; g.fillRect(0, 0, cw, ch);
  if (sel) { g.strokeStyle = '#e5202e'; g.lineWidth = 28; g.strokeRect(14, 14, cw - 28, ch - 28); }
  const t = b.short || b.label, vertical = w < 70 && h > 150;
  g.save(); g.translate(cw / 2, ch / 2); if (vertical) g.rotate(-Math.PI / 2);
  const room = vertical ? ch : cw;
  let fs = Math.min(150, room / Math.max(3.2, t.length * 0.6)); fs = Math.max(40, fs);
  g.font = `700 ${fs}px "Chakra Petch", sans-serif`; g.fillStyle = sel ? '#c8101e' : '#1d2b6b';
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, 0, n ? fs * 0.25 : 0, room * 0.9);
  g.restore();
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  return tex;
}
function pinSprite(n) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  g.fillStyle = '#e5202e'; g.beginPath(); g.arc(64, 64, 56, 0, 7); g.fill(); g.lineWidth = 10; g.strokeStyle = '#fff'; g.stroke();
  g.fillStyle = '#fff'; g.font = '700 64px "Chakra Petch", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(n, 64, 68);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false })); s.scale.set(70, 70, 1); s.renderOrder = 10;
  return s;
}

export async function mount3D(el, opts) {
  THREE = THREE || await import(THREE_URL);
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  el.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(38, 1, 10, 12000);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x334477, 1.6));
  const sun = new THREE.DirectionalLight(0xffffff, 1.6); sun.position.set(-800, 1600, 1200); scene.add(sun);
  // floor + lobby
  const floor = new THREE.Mesh(new THREE.BoxGeometry(2473, 6, 700), new THREE.MeshLambertMaterial({ color: 0x1d2b6b }));
  floor.position.set(...(() => { const [x, z] = W(62 + 2473 / 2, 275 + 350); return [x, -3, z]; })()); scene.add(floor);
  const lobby = new THREE.Mesh(new THREE.BoxGeometry(2473, 4, 60), new THREE.MeshLambertMaterial({ color: 0xc9cfe6 }));
  lobby.position.set(W(1298, 0)[0], -2, W(0, 1005)[1]); scene.add(lobby);
  for (const [x0, x1, h] of [[62, 880, 1], [880, 1660, 2], [1660, 2535, 3]]) {
    const band = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, 30, 14), new THREE.MeshLambertMaterial({ color: HALL_C[h] }));
    band.position.set(W((x0 + x1) / 2, 0)[0], 15, W(0, 268)[1]); scene.add(band);
  }
  let group = new THREE.Group(); scene.add(group);
  const pickables = [];
  let curve = null, marker = null, autoSpin = opts.autoSpin ?? false;

  function build(o) {
    scene.remove(group); group.traverse(m => { m.geometry?.dispose(); [].concat(m.material || []).forEach(x => { x.map?.dispose(); x.dispose(); }); });
    group = new THREE.Group(); scene.add(group); pickables.length = 0; curve = null; marker = null;
    const stops = o.stops || {}, hi = o.highlight || new Set();
    const seen = new Set();
    for (const b of [...(o.extras || []), ...o.booths]) {
      const k = b.rect.join(','); if (seen.has(k)) continue; seen.add(k);   // shared booths drawn once
      const sel = hi.has(b.id) || !!stops[b.id];
      const [x, y, w, h] = b.rect, H = b.kind === 'car' ? (sel ? 60 : 38) : b.kind === 'service' ? 8 : 20;
      const side = new THREE.MeshLambertMaterial({ color: sel ? 0xe5202e : new THREE.Color(HALL_C[hallOf(b)]) });
      const top = new THREE.MeshLambertMaterial({ map: labelTex(b, sel) });
      const m = new THREE.Mesh(new THREE.BoxGeometry(w - 4, H, h - 4), [side, side, top, side, side, side]);
      const [cx, cz] = W(x + w / 2, y + h / 2); m.position.set(cx, H / 2, cz); m.userData.id = b.id;
      group.add(m); pickables.push(m);
      if (stops[b.id]) { const p = pinSprite(stops[b.id]); p.position.set(cx, H + 60, cz); group.add(p); }
    }
    if (o.route && o.route.points.length > 1) {
      const path = new THREE.CurvePath();
      const P = o.route.points.map(([x, y]) => { const [a, b] = W(x, y); return new THREE.Vector3(a, 6, b); });
      for (let i = 1; i < P.length; i++) path.add(new THREE.LineCurve3(P[i - 1], P[i]));
      const tube = new THREE.Mesh(new THREE.TubeGeometry(path, Math.max(64, P.length * 12), 6, 8, false), new THREE.MeshBasicMaterial({ color: 0xe5202e }));
      group.add(tube); curve = path;
      marker = new THREE.Mesh(new THREE.SphereGeometry(14, 20, 14), new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x330000 }));
      group.add(marker);
    }
  }
  build(opts);

  // orbit camera
  const st = { az: -0.18, pol: 0.95, r: 2500, tx: 0, tz: 40 };
  const place = () => {
    cam.position.set(st.tx + st.r * Math.sin(st.pol) * Math.sin(st.az), st.r * Math.cos(st.pol), st.tz + st.r * Math.sin(st.pol) * Math.cos(st.az));
    cam.lookAt(st.tx, 0, st.tz);
  };
  const ptr = new Map(); let pinch = null, moved = 0;
  const cv = renderer.domElement; cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none';
  cv.addEventListener('pointerdown', e => { ptr.set(e.pointerId, [e.clientX, e.clientY, e.button]); moved = 0; autoSpin = false; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', e => {
    const p = ptr.get(e.pointerId); if (!p) return;
    const dx = e.clientX - p[0], dy = e.clientY - p[1]; ptr.set(e.pointerId, [e.clientX, e.clientY, p[2]]); moved += Math.abs(dx) + Math.abs(dy);
    if (ptr.size === 1) {
      if (p[2] === 2 || e.shiftKey) { const k = st.r / 900; st.tx -= (dx * Math.cos(st.az) + dy * Math.sin(st.az)) * k; st.tz -= (-dx * Math.sin(st.az) + dy * Math.cos(st.az)) * k; }
      else { st.az -= dx * 0.006; st.pol = Math.min(1.35, Math.max(0.2, st.pol - dy * 0.005)); }
    } else if (ptr.size === 2) {
      const [a, b] = [...ptr.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (pinch) st.r = Math.min(5200, Math.max(500, st.r * pinch / d)); pinch = d;
    }
    place();
  });
  const up = e => {
    const was = ptr.get(e.pointerId); ptr.delete(e.pointerId); pinch = null;
    if (was && moved < 6 && opts.onPick) {
      const r = cv.getBoundingClientRect(), v = new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      const ray = new THREE.Raycaster(); ray.setFromCamera(v, cam);
      const hit = ray.intersectObjects(pickables)[0]; if (hit) opts.onPick(hit.object.userData.id);
    }
  };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  cv.addEventListener('contextmenu', e => e.preventDefault());
  cv.addEventListener('wheel', e => { e.preventDefault(); st.r = Math.min(5200, Math.max(500, st.r * (e.deltaY > 0 ? 1.1 : 0.9))); autoSpin = false; place(); }, { passive: false });

  const fit = () => { const asp = cam.aspect, ht = Math.tan(cam.fov * Math.PI / 360); return Math.min(5200, Math.max(900, Math.max(1300 / (ht * asp), 520 / ht) * 1.02)); };
  let fitted = false;
  const resize = () => { const w = el.clientWidth || 600, h = el.clientHeight || 360; renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); if (!fitted) { st.r = fit(); fitted = true; } place(); };
  const ro = new ResizeObserver(resize); ro.observe(el); resize(); place();
  let visible = true; const io = new IntersectionObserver(([en]) => visible = en.isIntersecting); io.observe(el);
  const t0 = performance.now(), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  renderer.setAnimationLoop(now => {
    if (!visible) return;
    if (autoSpin && !still) { st.az = -0.18 + Math.sin((now - t0) / 6000) * 0.35; place(); }
    if (curve && marker) { const t = still ? 1 : ((now - t0) / 1000 / Math.max(6, curve.getLength() / 260)) % 1; marker.position.copy(curve.getPointAt(t)).setY(16); }
    renderer.render(scene, cam);
  });
  return {
    update(o) { build(o); },
    reset() { Object.assign(st, { az: -0.18, pol: 0.95, r: fit(), tx: 0, tz: 40 }); place(); },
    destroy() { renderer.setAnimationLoop(null); ro.disconnect(); io.disconnect(); renderer.dispose(); cv.remove(); }
  };
}
