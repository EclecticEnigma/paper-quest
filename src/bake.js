// Paper Quest: the Chromebook draw-call budget. Every printed card has its own texture, so a village of ~250 cards
// costs ~500 draws. Once a card has risen and settled it never moves again, so the baker copies the settled cards'
// prints into one atlas and merges them into ONE mesh (one draw, plus one in the shadow pass). Cards still lying flat,
// the hero, the characters (they sway) and lit windows (they glow at dusk) stay separate. Baked cards stop swaying in
// the wind: a small loss for a large saving.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { paperMaterial } from './lib/paperkit-3d.js';

export function createBaker(H, { exclude = new Set() } = {}) {
  const entries = [];
  const images = new Map();
  for (const h of H.hinges) {
    if (exclude.has(h)) continue;
    const meshes = [];
    h.group.traverse((o) => {
      if (!o.isMesh || o.isInstancedMesh) return;
      const m = Array.isArray(o.material) ? o.material[0] : o.material;
      if (!m || !m.map || !m.map.image || m.emissiveMap) return;
      meshes.push(o); images.set(m.map.image, null);
    });
    if (meshes.length) entries.push({ h, meshes, baked: false });
  }

  // shelf-pack every print into one atlas (scaled down if they do not fit)
  const AW = 4096, AH = 4096, PAD = 3;
  const list = [...images.keys()].sort((a, b) => b.height - a.height);
  let area = 0; for (const im of list) area += (im.width + PAD * 2) * (im.height + PAD * 2);
  let sc = Math.min(1, Math.sqrt((AW * AH * 0.82) / area));
  for (;;) {
    let x = 0, y = 0, row = 0, ok = true;
    for (const im of list) {
      const w = Math.max(1, Math.round(im.width * sc)), hh = Math.max(1, Math.round(im.height * sc));
      if (x + w + PAD * 2 > AW) { x = 0; y += row; row = 0; }
      if (y + hh + PAD * 2 > AH) { ok = false; break; }
      images.set(im, { x: x + PAD, y: y + PAD, w, h: hh });
      x += w + PAD * 2; row = Math.max(row, hh + PAD * 2);
    }
    if (ok) break;
    sc *= 0.92;
  }
  const canvas = document.createElement('canvas'); canvas.width = AW; canvas.height = AH;
  const g = canvas.getContext('2d');
  for (const [im, r] of images) {
    // the print plus a few pixels of its own edge colour around it, so mipmaps never bleed a neighbour in
    g.drawImage(im, r.x - PAD, r.y - PAD, r.w + PAD * 2, r.h + PAD * 2);
    g.drawImage(im, r.x, r.y, r.w, r.h);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const material = paperMaterial({ map: tex, vertexColors: true, normalMap: H.paper.normalMap, normalScale: 0.3 });
  let merged = null, due = -1, time = 0;

  const geomOf = (o) => {
    const m = Array.isArray(o.material) ? o.material[0] : o.material, r = images.get(m.map.image), t = m.map;
    t.updateMatrix();
    o.updateWorldMatrix(true, false);
    const src = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', src.getAttribute('position').clone());
    geo.setAttribute('normal', src.getAttribute('normal').clone());
    const uv = src.getAttribute('uv').clone(), v = new THREE.Vector2();
    for (let i = 0; i < uv.count; i++) {
      v.set(uv.getX(i), uv.getY(i)).applyMatrix3(t.matrix);
      const u = Math.min(1, Math.max(0, v.x)), w = Math.min(1, Math.max(0, v.y));
      uv.setXY(i, (r.x + u * r.w) / AW, 1 - (r.y + (1 - w) * r.h) / AH);
    }
    geo.setAttribute('uv', uv);
    const n = geo.getAttribute('position').count, col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { col[i * 3] = m.color.r; col[i * 3 + 1] = m.color.g; col[i * 3 + 2] = m.color.b; }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    geo.applyMatrix4(o.matrixWorld);
    return geo;
  };

  function bake() {
    let changed = false;
    for (const e of entries) if (!e.baked && e.h.p >= 0.999 && e.h.spring.atRest && !e.h.pending) { e.baked = true; changed = true; }
    if (!changed) return;
    const geos = [];
    for (const e of entries) if (e.baked) for (const o of e.meshes) { if (!o.userData.geo) o.userData.geo = geomOf(o); geos.push(o.userData.geo); o.visible = false; }
    const geo = mergeGeometries(geos, false);
    if (merged) { H.scene.remove(merged); merged.geometry.dispose(); }
    merged = new THREE.Mesh(geo, material);
    merged.castShadow = merged.receiveShadow = true; merged.frustumCulled = false; merged.name = 'baked cards';
    H.scene.add(merged);
  }
  H.onStep((t, dt) => { time += dt; if (due >= 0 && time >= due) { due = -1; bake(); } });
  return {
    soon(sec = 2.5) { due = time + sec; },
    now: bake,
    get count() { return entries.filter((e) => e.baked).length; },
  };
}
