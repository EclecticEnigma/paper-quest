// Paper Quest: the village of Quillby, built as a pop-up book world on the papercraft kit (src/lib, src/harness.js).
//
// PAPER SPEC
// BRIEF    a village printed on the page of a giant pop-up book; 6th grade ELA quest; calm afternoon, evening at the end.
//          The words fell out, so the four places lie flat (their pieces printed on the page) until the player helps.
// SUBJECT  a book page come to life: the ground is a printed page with faint lines of text, torn-paper lanes lead from
//          the square (with the giant book on its stand) to four plots marked with dashed fold lines.
// STOCK    cream cardstock, quiet fibre; the ground a pale parchment page.
// PALETTE  ground #d9cfb4 / wash #c9c49e, lanes #f1e5c8, lead family teal-blue roofs #2f6c74 and plum #7a4f7a, brick
//          #b65a3a, cream walls #efdcb6, muted greens #6f8f58 #55764f, mustard accent #dca53a, berry #b8433a, ink #3a2a1e,
//          shadow tint (leak) #8a4f2c.
// LIGHT    warm key from the left, ~50 deg up; frontal fill ~1/4; the finale blends to the dusk mood with lamps.
// LENS     fov 26, pitch 47, follow camera; medium quality: fewer blur taps, no SSAO; ?quality=high for the full lens.
// LAYOUT   square at the centre, garden west, workshop east, clock tower and library at the far side (north, -z), so the
//          tall pieces stand behind, never in front of the hero. Trees and bush groups ring the village.
// MOTION   hinge folds from the kit (overshoot + settle); one stage of a place rises per right answer.
// LIFE     butterflies at the garden flowers, a few birds, cloud shadows.
// TYPES    cards (critters, bushes, props), crosses (trees), box folds (workshop, tower, library), layered cards.
// SOUND    the kit's soft paper flaps and footsteps; mute button.
import * as P2 from './lib/paperkit-2d.js';
import { makeCard, layeredCard, boxFold, clusterLayout } from './lib/paperkit-3d.js';
import { createLife } from './lib/paper-life.js';
import { createHarness, MOODS } from './harness.js';
import { createBaker } from './bake.js';

export const C = {
  ground: '#d9cfb4', wash: '#c9c49e', washWarm: '#ddd0ae', path: '#f1e5c8', plot: '#e9dec2', ink: '#3a2a1e',
  leaf: '#6f8f58', leafB: '#55764f', leafC: '#93a45f', trunk: '#7a4e30', wall: '#efdcb6', wallB: '#e3cb9e',
  roofA: '#2f6c74', roofB: '#b65a3a', roofC: '#7a4f7a', mustard: '#dca53a', berry: '#b8433a', stone: '#b9a888',
  wood: '#a5703f', window: '#ffc45a', cream: '#f4ead2', leak: '#8a4f2c',
};

export const SQUARE = [0, -6];
export const HERO_AT = [2, 5];
export const PLACE_AT = { garden: [-25, -7], workshop: [25, -5], tower: [15, -31], library: [-15, -32] };
const NPC_OFF = { garden: [5.5, 5], workshop: [-5.5, 5.5], tower: [-5.5, 5.5], library: [5.5, 5.5] };

const Q = new URLSearchParams(location.search);
const HIGH = Q.get('quality') === 'high';

export function buildWorld() {
  const H = createHarness({
    ground: C.ground, bounds: { x0: -62, x1: 62, z0: -62, z1: 30 }, play: true, autoOpen: false,
    view: { pitch: 47, dist: 62, target: [HERO_AT[0] - 8, 1.5, HERO_AT[1] - 9] },
    walkArea: { x0: -40, x1: 40, z0: -42, z1: 14 }, subject: HERO_AT,
    light: { mapSize: HIGH ? 4096 : 2048, leak: C.leak },
    lens: HIGH ? {} : { taps: 14, ao: 0, maxBlur: 12, grain: 0, sharpen: 0 },
    moods: MOODS,
  });
  const { walk } = H;
  const D = P2.draw2;
  let rnd = P2.rng(11);
  const between = (a, b) => a + rnd() * (b - a);

  // ---- lanes, plots and keep-out --------------------------------------------------------------------------------
  const lanes = {
    garden: P2.pathLine([SQUARE, [-8, -3], [-15, -6.5], [-20, -5], PLACE_AT.garden]),
    workshop: P2.pathLine([SQUARE, [8, -4], [15, -2], [20, -4.5], PLACE_AT.workshop]),
    tower: P2.pathLine([SQUARE, [5, -13], [10, -20], [13, -25], PLACE_AT.tower]),
    library: P2.pathLine([SQUARE, [-5, -14], [-9, -21], [-13, -26], PLACE_AT.library]),
    start: P2.pathLine([HERO_AT, [1, 1], [-0.5, -2], SQUARE]),
  };
  const laneDist = (x, z) => Math.min(...Object.values(lanes).map((l) => l.dist(x, z)));
  const keepOut = [];
  const mark = (x, z, r) => keepOut.push([x, z, r]);
  const free = (x, z, m = 0) => laneDist(x, z) > 2.2 + m && keepOut.every(([kx, kz, r]) => Math.hypot(x - kx, z - kz) > r + m);
  for (const [x, z] of Object.values(PLACE_AT)) { mark(x, z, 9); mark(x, z + 9, 7); }   // the plot and a clear view of it from the front
  mark(SQUARE[0], SQUARE[1], 7.5); mark(HERO_AT[0], HERO_AT[1], 3);

  // ---- the printed page -------------------------------------------------------------------------------------------
  H.printGround(({ g, ppu, X, Z, rnd: r, washes, torn, bandOf, line, drifts }) => {
    washes([C.wash, C.wash, C.washWarm]);
    // faint lines of printed text: the page the village sits on (its words are what fell out)
    for (let z = H.bounds.z0 + 1; z < H.bounds.z1; z += 1.6) {
      let x = H.bounds.x0 + r() * 3;
      while (x < H.bounds.x1) {
        const w = 0.6 + r() * 2.2;
        if (r() < 0.82) { g.fillStyle = P2.rgba('#6a5a44', 0.08 + r() * 0.05); g.fillRect(X(x), Z(z), w * ppu, 0.28 * ppu); }
        x += w + 0.35 + r() * 0.3;
      }
    }
    // the plots: torn pale patches with a dashed fold line, where each place will rise
    for (const [x, z] of Object.values(PLACE_AT)) {
      const pts = Array.from({ length: 28 }, (_, i) => { const a = i / 28 * Math.PI * 2, k = 1 + 0.06 * Math.sin(a * 3 + x) + 0.04 * Math.sin(a * 7); return [x + Math.cos(a) * 8.6 * k, z + Math.sin(a) * 6.6 * k]; });
      torn(pts, C.plot);
      g.save(); g.setLineDash([0.6 * ppu, 0.45 * ppu]); g.strokeStyle = P2.rgba(C.ink, 0.35); g.lineWidth = 0.12 * ppu;
      g.strokeRect(X(x - 5.5), Z(z - 3.8), 11 * ppu, 7.6 * ppu); g.restore();
    }
    // the square: a round torn patch, a ring of stones printed on it
    const sq = Array.from({ length: 36 }, (_, i) => { const a = i / 36 * Math.PI * 2; return [SQUARE[0] + Math.cos(a) * 7, SQUARE[1] + Math.sin(a) * 5.6]; });
    torn(sq, C.path);
    for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI * 2; g.fillStyle = P2.rgba(P2.shade(C.stone, -0.1), 0.5); g.beginPath(); g.ellipse(X(SQUARE[0] + Math.cos(a) * 6.2), Z(SQUARE[1] + Math.sin(a) * 4.9), 0.35 * ppu, 0.22 * ppu, a, 0, 7); g.fill(); }
    // the lanes: torn strips of pale paper with a worn centre and grit
    for (const l of Object.values(lanes)) {
      torn(bandOf(l.pts, 1.45), C.path);
      line(l.pts, 0.8, P2.rgba('#fbf3dc', 0.5));
      for (let i = 0; i < l.pts.length * 3; i++) {
        const [x, z] = l.pts[Math.floor(r() * l.pts.length)];
        g.fillStyle = r() < 0.6 ? P2.rgba(P2.shade(C.path, -0.3), 0.5) : P2.rgba('#fff6e2', 0.7);
        g.beginPath(); g.ellipse(X(x + (r() - 0.5) * 2.2), Z(z + (r() - 0.5) * 2.2), 0.08 * ppu, 0.06 * ppu, r() * 3, 0, 7); g.fill();
      }
    }
    drifts((x, y) => {
      if (r() < 0.8) { g.strokeStyle = P2.rgba(r() < 0.5 ? '#6c7c4a' : '#8d9a58', 0.7); g.lineWidth = 1.4; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 3, y - 4 - r() * 5); g.stroke(); }
      else { g.fillStyle = r() < 0.5 ? '#f3e6c8' : C.berry; for (let q = 0; q < 5; q++) { const t = q / 5 * 6.283; g.beginPath(); g.arc(x + Math.cos(t) * 2, y + Math.sin(t) * 2, 1.5, 0, 7); g.fill(); } }
    });
  }, { ppu: 16 });

  // ---- prints ----------------------------------------------------------------------------------------------------
  const plain = (c, k = 1) => (P) => { P.gradient(P2.shade(c, 0.1), P2.shade(c, -0.12), 0.5); P.felt(0.6 * k); P.innerShade(P2.shade(c, -0.6), { alpha: 0.3, blurPx: 8 }); };
  const leafy = (c, { flowers = null, trunk = false } = {}) => (P) => {
    const { box } = P;
    P.gradient(P2.shade(c, 0.12), P2.shade(c, -0.16), 0.6);
    P.layer((gg) => { gg.beginPath(); gg.ellipse(box.x0 + box.w * 0.5, box.y0 + box.h * (trunk ? 0.38 : 0.12), box.w * 0.55, box.h * 0.3, 0, 0, 7); gg.fill(); }, P2.shade(c, -0.18), { lip: 0.6 });
    P.marks('leaf', { color: P2.shade(c, 0.28), alpha: 0.85, size: 0.12 });
    P.marks('leaf', { color: P2.shade(c, -0.3), alpha: 0.55, size: 0.09, density: 0.6 });
    if (flowers) P.draw((gg) => { for (let i = 0; i < 9; i++) P2.motif.flower(gg, box.x0 + box.w * (0.12 + 0.76 * rnd()), box.y0 + box.h * (0.3 + 0.5 * rnd()), box.w * 0.07, flowers, C.mustard); });
    if (trunk) P.layer((gg) => { gg.fillRect(box.x0 + box.w * 0.44, box.y0 - 0.1, box.w * 0.12, box.h * 0.3); }, C.trunk, { lip: 0.5 });
    P.innerShade(P2.shade(c, -0.6), { alpha: 0.35, blurPx: 8 });
  };
  const planks = (c, n = 4, vertical = false) => (P) => {
    const { box } = P; plain(c)(P);
    P.layer((gg) => { for (let i = 0; i < n; i++) { gg.fillStyle = i % 2 ? P2.shade(c, -0.08) : P2.shade(c, 0.06); const f0 = i / n, f1 = (i + 1) / n;
      if (vertical) gg.fillRect(box.x0 + box.w * f0 + box.w * 0.01, box.y0 - 1, box.w * (f1 - f0) - box.w * 0.02, box.h + 2);
      else gg.fillRect(box.x0 - 1, box.y0 + box.h * f0 + box.h * 0.01, box.w + 2, box.h * (f1 - f0) - box.h * 0.02); } }, c, { lip: 0.7, depth: 0.75 });
  };
  const stoneP = (c = C.stone) => (P) => { plain(c)(P); P.marks('brick', { color: P2.shade(c, -0.4), alpha: 0.5, size: 0.08 }); };

  // shapes
  const mound = (w, h, lobes = 7, depth = 0.18) => simplify(P2.roughen(P2.shape.mound(rnd, { w, h, lobes, depth }), rnd), 0.04);
  const tree = (h) => P2.roughen(P2.shape.radial(rnd, { cx: 0, cy: h * 0.62, rx: h * 0.4, ry: h * 0.38, lobes: 7 + Math.floor(rnd() * 3), depth: 0.12, stalk: { w: h * 0.12, base: 0 } }), rnd);
  const rect = (w, h) => P2.shape.rect(w, h);

  // ---- pieces ----------------------------------------------------------------------------------------------------
  // outlines thinned to ~0.04 units (invisible at this lens): fewer triangles for Chromebook GPUs
  let FWD = null;   // set while building the places' stages and the finale: they lie face-down (blank) until they rise
  const popup = (pts, paint, o = {}) => H.popup(pts && simplify(pts, 0.04), paint, { flat: FWD, ...o });
  const kinds = {
    tree: (x, z, s = 1, cross = true) => popup(tree(between(6.5, 8.5) * s), leafy([C.leaf, C.leafB, C.leafC][Math.floor(rnd() * 3)], { trunk: true }), { x, z, cross, sway: 0.7, res: 0.6 }),   // trees print coarser: the lens blurs most of them
    bush: (x, z, s = 1) => { const w = between(3.2, 4.4) * s, col = rnd() < 0.5 ? C.leafB : C.leafC;
      const node = layeredCard([{ pts: mound(w, w * 0.5, 6, 0.2), paint: leafy(P2.shade(col, -0.08)) }, { pts: mound(w * 0.72, w * 0.34, 5, 0.14), paint: leafy(P2.shade(col, 0.12), { flowers: rnd() < 0.4 ? '#f3e6c8' : null }), z: 0.35 }], H.cardOpts(x, z, 1, null, 0.7));
      return popup(null, null, { node, height: w * 0.5, x, z, sway: 0.5 }); },
    flowers: (x, z, s = 1, col = C.berry) => popup(mound(3.2 * s, 1.3 * s, 11, 0.25), leafy('#6f8f5a', { flowers: col }), { x, z, sway: 0.6 }),
    rock: (x, z, s = 1) => { const w = between(2.2, 3.2) * s; return popup(mound(w, w * 0.55, 4, 0.1), stoneP(), { x, z, yaw: (rnd() - 0.5) * 0.6 }); },
    fence: (x, z, yaw = 0, w = 4.4) => popup(P2.fromDrawing((gg) => { D.rect(gg, -w / 2, 0.55, w, 0.22); D.rect(gg, -w / 2, 1.1, w, 0.22); for (let i = 0; i <= 5; i++) D.rect(gg, -w / 2 + i * (w - 0.3) / 5, 0, 0.3, 1.6, 0.06); }, { w: w + 0.2, h: 1.7, name: 'fence' }), planks('#c08a52', 1), { x, z, yaw }),
    crate: (x, z, s = 1, yaw = 0) => popup(rect(1.6 * s, 1.5 * s), (P) => { planks(C.wood, 3)(P); P.layer((gg) => { const { box } = P; gg.lineWidth = box.w * 0.1; gg.beginPath(); gg.moveTo(box.x0, box.y0); gg.lineTo(box.x1, box.y1); gg.stroke(); }, P2.shade(C.wood, -0.2), { lip: 0.6 }); }, { x, z, yaw }),
    barrel: (x, z, s = 1) => popup(P2.fromDrawing((gg) => { D.rect(gg, -0.65, 0, 1.3, 1.9, 0.35); }, { w: 1.4, h: 2, name: 'barrel' }).map(([a, b]) => [a * s, b * s]), (P) => { planks('#96562f', 4, true)(P); P.marks('stripe', { color: '#4a3424', alpha: 0.6, size: 0.06 }); }, { x, z }),
    lamp: (x, z, s = 1) => popup(P2.fromDrawing((gg) => { D.rect(gg, -0.16, 0, 0.32, 2.5); D.rect(gg, -0.5, 2.4, 1.0, 0.95, 0.12); D.poly(gg, [[-0.62, 3.25], [0, 3.75], [0.62, 3.25]]); D.rect(gg, -0.42, 0, 0.84, 0.3, 0.06); }, { w: 1.4, h: 3.9, name: 'lamp' }).map(([a, b]) => [a * s, b * s]),
      (P) => { const { box, g } = P; P.fill('#3f3a46'); P.layer((gg) => gg.fillRect(box.x0 - 1, box.y0 + box.h * 0.6, box.w + 2, box.h * 0.04), C.mustard, { lip: 0.6 }); P.draw(() => { g.fillStyle = C.window; g.fillRect(-0.36, 2.52, 0.72, 0.7); }); P.glow((gg) => gg.fillRect(-0.36, 2.52, 0.72, 0.7)); P.innerShade('#141018', { alpha: 0.4, blurPx: 4 }); }, { x, z }),
    sign: (x, z, text, yaw = 0, s = 1) => popup(P2.fromDrawing((gg) => { D.rect(gg, -0.12, 0, 0.24, 1.6); D.rect(gg, -1.6, 1.4, 3.2, 1.1, 0.12); }, { w: 3.4, h: 2.6, name: 'sign' }).map(([a, b]) => [a * s, b * s]),
      (P) => { planks('#c69456', 2)(P); P.text(text, 0, 1.8 * s, { size: 0.42 * s, color: C.ink }); }, { x, z, yaw }),
  };

  // a box-fold building with this world's prints: cream walls, warm windows (they glow in the evening), a door, tiles
  function building(x, z, { w = 6, d = 4.5, wallH = 4, roofH = 2.6, roof = C.roofA, wall = C.wall, windows = 2, door = '#5b3a5e', seed = 1, yaw = 0, label = null } = {}) {
    const front = (P) => {
      const { box, g } = P; plain(wall)(P);
      P.marks('panel', { color: P2.shade(wall, -0.25), alpha: 0.25, size: 0.2 });
      P.layer((gg) => gg.fillRect(box.x0 - 1, box.y0 - 0.1, box.w + 2, box.h * 0.12), P2.shade(C.stone, -0.05), { lip: 0.7 });
      const dw = Math.min(1.4, box.w * 0.22), dh = Math.min(2.3, box.h * 0.6);
      P.layer((gg) => { gg.beginPath(); gg.roundRect(-dw / 2, box.y0, dw, dh, [dw / 2, dw / 2, 0, 0]); gg.fill(); }, door, { lip: 0.8 });
      const win = [];
      for (let i = 0; i < windows; i++) { const cx = box.x0 + box.w * ((i < windows / 2 ? 0.2 : 0.8) + (windows > 2 ? (i % 2 ? 0.08 : -0.08) : 0)); win.push([cx - 0.5, box.y0 + box.h * 0.42, 1.0, 1.1]); }
      P.layer((gg) => { for (const [wx, wy, ww, wh] of win) gg.fillRect(wx - 0.12, wy - 0.12, ww + 0.24, wh + 0.24); }, P2.shade(roof, -0.1), { lip: 0.7 });
      P.draw(() => { g.fillStyle = C.window; for (const [wx, wy, ww, wh] of win) g.fillRect(wx, wy, ww, wh); g.fillStyle = P2.shade(roof, -0.2); for (const [wx, wy, ww, wh] of win) { g.fillRect(wx + ww / 2 - 0.05, wy, 0.1, wh); g.fillRect(wx, wy + wh / 2 - 0.05, ww, 0.1); } });
      P.glow((gg) => { for (const [wx, wy, ww, wh] of win) gg.fillRect(wx, wy, ww, wh); });
      if (label) { P.layer((gg) => gg.fillRect(-box.w * 0.32, box.y1 - box.h * 0.24, box.w * 0.64, box.h * 0.17), C.cream, { lip: 0.8 }); P.text(label, 0, box.y1 - box.h * 0.155, { size: box.h * 0.11, color: C.ink }); }
    };
    const gable = (P) => { plain(P2.shade(wall, -0.06))(P); P.marks('panel', { color: P2.shade(wall, -0.3), alpha: 0.25, size: 0.2 }); };
    const roofP = (P) => { plain(roof)(P); P2.scallopTiles(P, P.box, { color: roof, rows: 6 }); };
    const node = boxFold({ w, d, wallH, roofH, paper: H.paper, seed, paints: { front, gable, roof: roofP }, print: H.cardOpts(x, z) });
    const h = popup(null, null, { node, height: wallH + roofH, x, z, yaw });
    H.glowing(h.group);
    return h;
  }

  // the place characters: paper critters standing on the page, each with a costume detail
  const critter = (draw, w = 2.2, h = 2.9) => P2.drawnPiece(draw, { w, h });
  const eyes = (gg, ink, y, dx = 0.22, r = 0.07) => { gg.fillStyle = ink('#22160e', 'print'); D.ell(gg, -dx, y, r, r * 1.2); D.ell(gg, dx, y, r, r * 1.2); gg.fillStyle = ink('#fff8e8', 'print'); D.ell(gg, -dx + 0.025, y + 0.03, r * 0.35, r * 0.35); D.ell(gg, dx + 0.025, y + 0.03, r * 0.35, r * 0.35); };
  const NPC = {
    garden: critter((gg, ink) => {                          // Hazel the hedgehog: spines, a green apron, a straw hat
      gg.fillStyle = ink('#7a5233'); const sp = []; for (let i = 0; i <= 14; i++) { const a = Math.PI * (i / 14), r = i % 2 ? 1.0 : 1.22; sp.push([Math.cos(a) * r, 1.15 + Math.sin(a) * r * 1.05]); } D.poly(gg, [[1, 0.25], ...sp, [-1, 0.25]]);
      gg.fillStyle = ink('#efd9b4'); D.ell(gg, 0, 1.05, 0.72, 0.8);
      gg.fillStyle = ink('#5f7f4f'); D.rect(gg, -0.6, 0.12, 1.2, 1.0, 0.2);
      gg.fillStyle = ink('#4a2c1a'); D.ell(gg, -0.4, 0.15, 0.28, 0.13); D.ell(gg, 0.4, 0.15, 0.28, 0.13);
      gg.fillStyle = ink(C.mustard); D.ell(gg, 0, 2.35, 1.05, 0.2); D.ell(gg, 0, 2.5, 0.55, 0.3);
      gg.fillStyle = ink(C.berry, 'print'); D.rect(gg, -0.55, 2.38, 1.1, 0.1);
      eyes(gg, ink, 1.6); gg.fillStyle = ink('#2a1a10', 'print'); D.ell(gg, 0, 1.38, 0.1, 0.08);
      gg.fillStyle = ink('#f3e6c8', 'print'); D.rect(gg, -0.25, 0.55, 0.5, 0.06);
    }, 3.0, 3.2),
    workshop: critter((gg, ink) => {                        // Otto the badger: striped face, a leather apron, a pencil
      gg.fillStyle = ink('#6e6a66'); D.ell(gg, 0, 1.0, 0.85, 1.0); D.ell(gg, -0.48, 2.35, 0.2, 0.2); D.ell(gg, 0.48, 2.35, 0.2, 0.2);
      gg.fillStyle = ink('#f1e8d8'); D.ell(gg, 0, 1.85, 0.62, 0.55);
      gg.fillStyle = ink('#2c2622', 'print'); D.rect(gg, -0.32, 1.45, 0.14, 0.9, 0.07); D.rect(gg, 0.18, 1.45, 0.14, 0.9, 0.07);
      gg.fillStyle = ink('#8a5a34'); D.rect(gg, -0.6, 0.05, 1.2, 1.15, 0.15);
      gg.fillStyle = ink('#6a4024', 'print'); D.rect(gg, -0.35, 0.45, 0.7, 0.32, 0.05);
      gg.fillStyle = ink(C.mustard); D.rect(gg, 0.52, 0.9, 0.12, 0.9, 0.03);
      eyes(gg, ink, 1.95, 0.2, 0.06); gg.fillStyle = ink('#22160e', 'print'); D.ell(gg, 0, 1.6, 0.11, 0.08);
    }, 2.4, 3.0),
    tower: critter((gg, ink) => {                           // Tock the owl: big eyes, wings, spectacles
      gg.fillStyle = ink('#8a6040'); D.ell(gg, 0, 1.15, 0.9, 1.15); D.poly(gg, [[-0.75, 2.0], [-0.55, 2.55], [-0.3, 2.1]]); D.poly(gg, [[0.75, 2.0], [0.55, 2.55], [0.3, 2.1]]);
      gg.fillStyle = ink('#e9cf9c'); D.ell(gg, 0, 0.95, 0.55, 0.72);
      gg.fillStyle = ink('#6a4428'); D.ell(gg, -0.8, 1.05, 0.25, 0.65, 0.2); D.ell(gg, 0.8, 1.05, 0.25, 0.65, -0.2);
      gg.fillStyle = ink('#f4ead2'); D.ell(gg, -0.3, 1.75, 0.3, 0.3); D.ell(gg, 0.3, 1.75, 0.3, 0.3);
      gg.fillStyle = ink(C.mustard, 'print'); D.ell(gg, -0.3, 1.75, 0.16, 0.16); D.ell(gg, 0.3, 1.75, 0.16, 0.16);
      gg.fillStyle = ink('#22160e', 'print'); D.ell(gg, -0.3, 1.75, 0.08, 0.08); D.ell(gg, 0.3, 1.75, 0.08, 0.08); D.poly(gg, [[-0.08, 1.5], [0.08, 1.5], [0, 1.32]]);
      gg.fillStyle = ink('#c9a87a', 'print'); for (let i = 0; i < 6; i++) D.ell(gg, -0.25 + (i % 3) * 0.25, 0.7 + Math.floor(i / 3) * 0.3, 0.07, 0.05);
      gg.fillStyle = ink('#c56a2a'); D.ell(gg, -0.25, 0.09, 0.2, 0.08); D.ell(gg, 0.25, 0.09, 0.2, 0.08);
    }, 2.6, 3.0),
    library: critter((gg, ink) => {                         // Ms. Wren the mouse: round ears, a plum cardigan, a book
      gg.fillStyle = ink('#9a9088'); D.ell(gg, -0.55, 2.3, 0.4, 0.4); D.ell(gg, 0.55, 2.3, 0.4, 0.4); D.ell(gg, 0, 1.7, 0.55, 0.5); D.ell(gg, 0, 0.85, 0.65, 0.85);
      gg.fillStyle = ink('#e8b4a8', 'print'); D.ell(gg, -0.55, 2.3, 0.22, 0.22); D.ell(gg, 0.55, 2.3, 0.22, 0.22);
      gg.fillStyle = ink(C.roofC); D.rect(gg, -0.6, 0.1, 1.2, 1.25, 0.25);
      gg.fillStyle = ink(C.roofA); D.rect(gg, -0.5, 0.5, 1.0, 0.6, 0.05);
      gg.fillStyle = ink(C.cream, 'print'); D.rect(gg, -0.42, 0.56, 0.84, 0.48); gg.fillStyle = ink(C.roofA, 'print'); D.rect(gg, -0.03, 0.5, 0.06, 0.6);
      eyes(gg, ink, 1.75, 0.18, 0.055); gg.fillStyle = ink('#d98080', 'print'); D.ell(gg, 0, 1.52, 0.08, 0.06);
      gg.fillStyle = ink('#3a2a1e', 'print'); D.rect(gg, -0.33, 1.73, 0.66, 0.025);
    }, 2.2, 3.1),
  };

  // ---- the square: the giant book on its stand, benches, flowers ------------------------------------------------
  const bookPts = P2.fromDrawing((gg) => {
    D.rect(gg, -0.3, 0, 0.6, 2.2); D.rect(gg, -1.2, 0, 2.4, 0.35, 0.1);
    gg.beginPath(); gg.moveTo(0, 2.0); gg.quadraticCurveTo(-1.6, 2.6, -3.2, 2.1); gg.lineTo(-3.2, 4.6); gg.quadraticCurveTo(-1.6, 5.1, 0, 4.5); gg.quadraticCurveTo(1.6, 5.1, 3.2, 4.6); gg.lineTo(3.2, 2.1); gg.quadraticCurveTo(1.6, 2.6, 0, 2.0); gg.fill();
  }, { w: 6.8, h: 5.2, name: 'giant book' });
  const bookPaint = (P) => {
    const { box, g } = P; P.fill(C.cream); P.felt(0.5);
    P.layer((gg) => gg.fillRect(-1.3, box.y0 - 0.1, 2.6, 2.2), C.wood, { lip: 0.6 });
    P.draw(() => { g.fillStyle = P2.rgba(C.ink, 0.28); for (const sd of [-1, 1]) for (let i = 0; i < 6; i++) g.fillRect(sd > 0 ? 0.4 : -2.9, 2.75 + i * 0.3, 2.5 - (i === 5 ? 1.2 : 0), 0.08); });
    P.layer((gg) => gg.fillRect(-0.06, 2.0, 0.12, 2.6), P2.shade(C.cream, -0.2), { lip: 0 });
    P.innerShade('#5a3a20', { alpha: 0.3, blurPx: 8 });
  };
  const decor = [];
  decor.push(popup(bookPts, bookPaint, { x: SQUARE[0], z: SQUARE[1] - 1.5, yaw: 0, solid: 1.6 }));
  decor.push(kinds.flowers(SQUARE[0] - 3.8, SQUARE[1] - 1.2, 0.8, C.mustard), kinds.flowers(SQUARE[0] + 3.9, SQUARE[1] - 1.0, 0.8));
  decor.push(kinds.bush(SQUARE[0] - 5.2, SQUARE[1] - 3.2, 0.8), kinds.rock(SQUARE[0] + 5.5, SQUARE[1] - 3, 0.8));

  // ---- the four places: three stages each, flat until solved ----------------------------------------------------
  const places = {};
  const npcs = {};
  for (const [id, [px, pz]] of Object.entries(PLACE_AT)) {
    const [ox, oz] = NPC_OFF[id];
    const npc = popup(...NPC[id], { x: px + ox, z: pz + oz, yaw: 0, scale: 1.15, sway: 0.15 });
    npcs[id] = { x: px + ox, z: pz + oz, h: npc };
    walk.solid(px + ox, pz + oz, 0.8);
    decor.push(npc);
  }
  rnd = P2.rng(23);
  FWD = Math.PI / 2 - 0.01;
  {
    const [x, z] = PLACE_AT.garden, s1 = [], s2 = [], s3 = [];
    s1.push(kinds.flowers(x - 3, z + 2, 1, C.berry), kinds.flowers(x + 0.5, z + 2.6, 1, '#f3e6c8'), kinds.flowers(x + 3.5, z + 1.8, 0.9, C.mustard), kinds.fence(x - 3.5, z + 4.2, 0.1), kinds.fence(x + 1.2, z + 4.4, -0.05));
    const arch = P2.fromDrawing((gg) => { D.rect(gg, -1.8, 0, 0.4, 3.4); D.rect(gg, 1.4, 0, 0.4, 3.4); gg.beginPath(); gg.arc(0, 3.3, 1.8, 0, Math.PI); gg.arc(0, 3.3, 1.4, Math.PI, 0, true); gg.fill(); }, { w: 3.8, h: 5.2, name: 'arch' });
    s2.push(popup(arch, (P) => { planks('#9a6a3e', 1)(P); P.marks('leaf', { color: C.leaf, alpha: 0.95, size: 0.1 }); P.draw((gg) => { for (let i = 0; i < 7; i++) P2.motif.flower(gg, -1.9 + rnd() * 3.8, 3 + rnd() * 1.9, 0.25, C.berry, C.mustard); }); }, { x, z: z + 0.5 }));
    s2.push(kinds.bush(x - 4.5, z - 0.5, 1), kinds.bush(x + 4.2, z - 0.8, 0.9));
    s3.push(kinds.tree(x - 2.5, z - 3, 1.15, false), kinds.tree(x + 3.2, z - 3.4, 1, false));   // single cards: a cross cannot lie face-down
    const sun = () => P2.fromDrawing((gg) => { D.rect(gg, -0.1, 0, 0.2, 3); D.ell(gg, 0.35, 1.3, 0.35, 0.15, 0.5); gg.beginPath(); for (let i = 0; i < 24; i++) { const a = i / 24 * 6.283, r = i % 2 ? 0.55 : 0.8; gg.lineTo(Math.cos(a) * r, 3.3 + Math.sin(a) * r); } gg.fill(); }, { w: 1.8, h: 4.2, name: 'sunflower' });
    const sunP = (P) => { const { g } = P; P.fill(C.leafB); P.draw(() => { g.fillStyle = C.mustard; g.beginPath(); for (let i = 0; i < 24; i++) { const a = i / 24 * 6.283, r = i % 2 ? 0.55 : 0.8; g.lineTo(Math.cos(a) * r, 3.3 + Math.sin(a) * r); } g.fill(); g.fillStyle = '#6a4024'; g.beginPath(); g.arc(0, 3.3, 0.36, 0, 7); g.fill(); }); P.innerShade('#2a1608', { alpha: 0.3, blurPx: 6 }); };
    s3.push(popup(sun(), sunP, { x: x - 0.8, z: z - 1, sway: 0.5 }), popup(sun(), sunP, { x: x + 1.2, z: z - 1.4, sway: 0.5, scale: 1.15 }));
    places.garden = { stages: [s1, s2, s3], block: null };
  }
  {
    const [x, z] = PLACE_AT.workshop, s1 = [], s2 = [], s3 = [];
    s1.push(kinds.crate(x - 3.2, z + 3, 1, 0.2), kinds.crate(x - 2.2, z + 3.6, 0.75, -0.3), kinds.barrel(x + 3.4, z + 3.2), kinds.barrel(x + 4.4, z + 2.4, 0.85));
    s1.push(popup(P2.fromDrawing((gg) => { D.rect(gg, -1.8, 1.1, 3.6, 0.35); D.rect(gg, -1.6, 0, 0.3, 1.2); D.rect(gg, 1.3, 0, 0.3, 1.2); }, { w: 3.8, h: 1.5, name: 'bench' }), planks(C.wood, 1), { x: x + 0.2, z: z + 3.8 }));
    s2.push(building(x, z - 0.8, { w: 7, d: 4.8, wallH: 4.2, roofH: 2.8, roof: C.roofB, windows: 2, door: '#3f6a6e', seed: 41, label: 'Workshop' }));
    const cog = P2.fromDrawing((gg) => { D.rect(gg, -0.15, 0, 0.3, 2.2); gg.beginPath(); for (let i = 0; i < 32; i++) { const a = i / 32 * 6.283, r = Math.floor(i / 2) % 2 ? 1.1 : 1.45; gg.lineTo(Math.cos(a) * r, 3.4 + Math.sin(a) * r); } gg.fill(); }, { w: 3.1, h: 5, name: 'cog' });
    s3.push(popup(cog, (P) => { plain(C.mustard)(P); P.layer((gg) => { gg.beginPath(); gg.arc(0, 3.4, 0.75, 0, 7); gg.fill(); }, P2.shade(C.mustard, -0.2), { lip: 0.8 }); P.layer((gg) => { gg.beginPath(); gg.arc(0, 3.4, 0.3, 0, 7); gg.fill(); }, C.ink, { lip: 0.4 }); }, { x: x + 5, z: z + 0.5 }));
    s3.push(kinds.sign(x - 5.2, z + 1.5, 'Word parts', 0.15, 0.9), kinds.crate(x + 5.6, z + 2.8, 0.9, 0.4));
    places.workshop = { stages: [s1, s2, s3], block: [x, z - 0.8 - 2.4, 3.8, 2.7] };
  }
  {
    const [x, z] = PLACE_AT.tower, s1 = [], s2 = [], s3 = [];
    const wallP = stoneP('#c2b293');
    for (const [dx, yaw] of [[-4.4, 0.25], [4.4, -0.25]]) s1.push(popup(P2.fromDrawing((gg) => { D.rect(gg, -1.6, 0, 3.2, 1.3); for (let i = 0; i < 4; i++) D.rect(gg, -1.6 + i * 0.95, 1.2, 0.5, 0.4); }, { w: 3.8, h: 1.8, name: 'wall' }), wallP, { x: x + dx, z: z + 2.5, yaw }));
    s1.push(kinds.lamp(x - 2.6, z + 3.6, 1.1), kinds.lamp(x + 2.6, z + 3.6, 1.1));
    s2.push(building(x, z - 0.5, { w: 4.4, d: 4.2, wallH: 9, roofH: 3.4, roof: C.roofC, wall: '#e8d4ae', windows: 2, door: '#7a3a2a', seed: 61 }));
    const clock = P2.fromDrawing((gg) => { D.rect(gg, -0.7, 0, 1.4, 6.0); gg.beginPath(); gg.arc(0, 6.6, 1.5, 0, 7); gg.fill(); }, { w: 3.2, h: 8.2, name: 'clock' });
    s3.push(popup(clock, (P) => { const { box, g } = P; P.fill('#e8d4ae'); P.felt(0.5);
      P.layer((gg) => { gg.beginPath(); gg.arc(0, 6.6, 1.5, 0, 7); gg.fill(); }, C.roofC, { lip: 0.8 });
      P.layer((gg) => { gg.beginPath(); gg.arc(0, 6.6, 1.2, 0, 7); gg.fill(); }, C.cream, { lip: 0.8 });
      P.draw(() => { g.fillStyle = C.ink; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; g.beginPath(); g.arc(Math.cos(a) * 0.98, 6.6 + Math.sin(a) * 0.98, 0.07, 0, 7); g.fill(); }
        g.lineCap = 'round'; g.strokeStyle = C.ink; g.lineWidth = 0.12; g.beginPath(); g.moveTo(0, 6.6); g.lineTo(0, 7.35); g.moveTo(0, 6.6); g.lineTo(0.5, 6.4); g.stroke(); g.fillStyle = 'rgba(0,0,0,0)'; });
      P.innerShade('#3a2410', { alpha: 0.25, blurPx: 8 }); void box; }, { x, z: z - 0.5 + 0.22, yaw: 0, level: true }));
    const flag = (c) => P2.fromDrawing((gg) => { D.rect(gg, -0.66, 0, 0.12, 3.2); D.poly(gg, [[-0.56, 3.2], [0.7, 2.85], [-0.56, 2.5]]); }, { w: 1.6, h: 3.4, name: 'flag' });
    s3.push(popup(flag(), plain(C.berry), { x: x - 3.4, z: z + 1.5, sway: 0.6 }), popup(flag(), plain(C.mustard), { x: x + 3.4, z: z + 1.4, sway: 0.6 }));
    places.tower = { stages: [s1, s2, s3], block: [x, z - 0.5 - 2.1, 2.5, 2.4] };
  }
  {
    const [x, z] = PLACE_AT.library, s1 = [], s2 = [], s3 = [];
    const books = (n) => P2.fromDrawing((gg) => { let y = 0; for (let i = 0; i < n; i++) { const w = 1.6 - (i % 3) * 0.2; D.rect(gg, -w / 2 + (i % 2) * 0.12, y, w, 0.36, 0.05); y += 0.33; } }, { w: 1.9, h: n * 0.37 + 0.1, name: 'books' });
    const bookP = (P) => { const { box, g } = P; P.fill(C.roofA); P.draw(() => { const cols = [C.roofA, C.berry, C.mustard, C.roofC, C.leafB]; for (let i = 0; i * 0.33 < box.h; i++) { g.fillStyle = cols[i % 5]; g.fillRect(box.x0 - 1, i * 0.33, box.w + 2, 0.33); g.fillStyle = C.cream; g.fillRect(box.x0 + box.w * 0.15, i * 0.33 + 0.12, box.w * 0.5, 0.06); } }); P.innerShade('#2a1608', { alpha: 0.3, blurPx: 6 }); };
    s1.push(popup(books(5), bookP, { x: x - 3.5, z: z + 3 }), popup(books(4), bookP, { x: x + 3.2, z: z + 3.3 }), popup(books(3), bookP, { x: x + 4.3, z: z + 2.6, scale: 0.9 }));
    s1.push(popup(P2.fromDrawing((gg) => { D.rect(gg, -1.6, 0.8, 3.2, 0.3); D.rect(gg, -1.6, 1.1, 0.25, 1.0); D.rect(gg, -1.4, 0, 0.25, 0.85); D.rect(gg, 1.15, 0, 0.25, 0.85); }, { w: 3.4, h: 2.2, name: 'reading bench' }), planks('#7a4f3a', 1), { x: x - 0.8, z: z + 4 }));
    s2.push(building(x, z - 0.8, { w: 8, d: 5, wallH: 4.6, roofH: 2.6, roof: C.roofA, wall: '#eee0c2', windows: 4, door: '#7a4f7a', seed: 81, label: 'Library' }));
    const openBook = P2.fromDrawing((gg) => { D.rect(gg, -0.15, 0, 0.3, 3); gg.beginPath(); gg.moveTo(0, 2.6); gg.quadraticCurveTo(-1.2, 3.1, -2.2, 2.7); gg.lineTo(-2.2, 4.4); gg.quadraticCurveTo(-1.2, 4.8, 0, 4.3); gg.quadraticCurveTo(1.2, 4.8, 2.2, 4.4); gg.lineTo(2.2, 2.7); gg.quadraticCurveTo(1.2, 3.1, 0, 2.6); gg.fill(); }, { w: 4.6, h: 4.9, name: 'open book' });
    const ob = (P) => { const { g } = P; P.fill(C.cream); P.layer((gg) => gg.fillRect(-0.2, -0.1, 0.4, 2.75), C.roofC, { lip: 0.6 }); P.draw(() => { g.fillStyle = P2.rgba(C.ink, 0.35); for (const sd of [-1, 1]) for (let i = 0; i < 4; i++) g.fillRect(sd > 0 ? 0.3 : -1.9, 3.15 + i * 0.28, 1.6, 0.08); }); P.innerShade('#3a2410', { alpha: 0.3, blurPx: 8 }); };
    s3.push(popup(openBook, ob, { x: x - 5.4, z: z + 1.2 }), popup(openBook, ob, { x: x + 5.6, z: z + 1.0, scale: 0.9 }), kinds.lamp(x + 1.6, z + 3.8, 1.1));
    places.library = { stages: [s1, s2, s3], block: [x, z - 0.8 - 2.5, 4.3, 2.8] };
  }
  FWD = null;
  // buildings block the walk only once they stand (the plot is walkable while it lies flat)
  const state = { garden: 0, workshop: 0, tower: 0, library: 0 };
  walk.block((x, z) => Object.entries(places).some(([id, p]) => p.block && state[id] >= 2 && Math.abs(x - p.block[0]) < p.block[2] && Math.abs(z - p.block[1]) < p.block[3]));

  // ---- the finale: lanterns along the lanes and bunting at the square --------------------------------------------
  rnd = P2.rng(31);
  FWD = Math.PI / 2 - 0.01;
  const finale = [];
  for (const l of [lanes.garden, lanes.workshop, lanes.tower, lanes.library]) {
    for (const t of [0.35, 0.7]) { const i = Math.floor(l.pts.length * t), [lx, lz] = l.pts[i], [ax, az] = l.pts[Math.max(0, i - 1)], [bx, bz] = l.pts[Math.min(l.pts.length - 1, i + 1)], n = Math.hypot(bx - ax, bz - az) || 1;
      const side = (s) => [lx - s * (bz - az) / n * 2.3, lz + s * (bx - ax) / n * 2.3];
      const clear = ([sx, sz]) => Object.values(npcs).every((c) => Math.hypot(c.x - sx, c.z - sz) > 3.5);   // never in front of a character
      const [x, z] = clear(side(1)) ? side(1) : side(-1); finale.push(kinds.lamp(x, z, 1.15)); H.lamp(x, 3.6, z + 0.3, 0.8, 10); }
  }
  const bunting = P2.fromDrawing((gg) => { D.rect(gg, -4, 0, 0.18, 3.4); D.rect(gg, 3.82, 0, 0.18, 3.4); gg.beginPath(); gg.moveTo(-4, 3.2); gg.quadraticCurveTo(0, 2.4, 4, 3.2); gg.lineTo(4, 3.0); gg.quadraticCurveTo(0, 2.2, -4, 3.0); gg.fill(); for (let i = 0; i < 7; i++) { const fx = -3.2 + i * 1.07, fy = 3.02 - 0.4 * (1 - ((fx / 4) ** 2)); D.poly(gg, [[fx - 0.35, fy + 0.12], [fx + 0.35, fy + 0.12], [fx, fy - 0.6]]); } }, { w: 8.2, h: 3.5, name: 'bunting' });
  finale.push(popup(bunting, (P) => { const { g } = P; P.fill(C.wood); P.draw(() => { const cols = [C.berry, C.mustard, C.roofA, C.cream, C.roofC]; for (let i = 0; i < 7; i++) { const fx = -3.2 + i * 1.07, fy = 3.02 - 0.4 * (1 - ((fx / 4) ** 2)); g.fillStyle = cols[i % 5]; g.beginPath(); g.moveTo(fx - 0.35, fy + 0.05); g.lineTo(fx + 0.35, fy + 0.05); g.lineTo(fx, fy - 0.6); g.fill(); } }); P.innerShade('#2a1608', { alpha: 0.25, blurPx: 6 }); }, { x: SQUARE[0], z: SQUARE[1] + 3.6, yaw: 0 }));
  H.lamp(SQUARE[0], 3, SQUARE[1], 1.2, 14);
  FWD = null;

  // ---- the fill: trees and groups ring the village, off the lanes and plots -------------------------------------
  rnd = P2.rng(57);
  const trees = [];
  const fillCell = (x, z) => {
    if (!free(x, z, 1.2)) return;
    const edge = Math.max(Math.abs(x) / 40, (z < -6 ? -z - 6 : z + 2) / 34);
    if (edge > 0.55 && rnd() < 0.62 && trees.every(([tx, tz]) => Math.hypot(x - tx, z - tz) > 5)) { trees.push([x, z]); decor.push(kinds.tree(x, z, between(0.9, 1.15))); return; }
    const r = rnd();
    if (r < 0.35) decor.push(kinds.bush(x, z, between(0.8, 1.1)));
    else if (r < 0.55) decor.push(kinds.rock(x, z));
    else if (r < 0.75) decor.push(kinds.flowers(x, z, between(0.7, 1), rnd() < 0.5 ? C.berry : '#f3e6c8'));
  };
  for (let gz = -48; gz <= 20; gz += 5.2) for (let gx = -50; gx <= 50; gx += 5.2) {
    const x = gx + (rnd() - 0.5) * 3.4, z = gz + (rnd() - 0.5) * 3.4;
    if (Math.hypot(x / 44, (z + 14) / 32) < 0.42 && rnd() < 0.35) continue;   // keep the middle open: the lanes and square read
    fillCell(x, z);
  }

  // ---- the hero: Tab, a small paper traveler (a 3D paper model, built like the kit's example doll) ---------------
  const doll = traveller(H, P2, makeCard);
  const hero = popup(null, null, { node: doll, height: 3.1, x: HERO_AT[0], z: HERO_AT[1], sway: 0.1, scale: 1.2 });
  H.setHero(hero, { stride: doll.userData.stride, surface: (x, z) => (laneDist(x, z) < 1.5 ? 'path' : 'grass') });

  // ---- life: butterflies at the garden, a few birds, cloud shadows -----------------------------------------------
  const life = createLife({ scene: H.scene, camera: H.camera, heroHeight: H.heroHeight, seed: 7, wind: [0.9, 0.4] });
  const g0 = PLACE_AT.garden;
  life.flyers({ count: 5, colors: ['#fff6e0', C.mustard, C.berry], anchors: [[g0[0] - 3, g0[1] + 2], [g0[0] + 3, g0[1] + 2], [SQUARE[0] - 4, SQUARE[1]], [SQUARE[0] + 4, SQUARE[1]]], roam: 1.6 });
  life.flock({ size: 4, height: 3.6, colors: ['#f6f1e6', '#e9e2d4'] });
  life.cloudShadows({ count: 3 });
  life.reset(H.target);
  H.onStep((t, dt) => life.update(dt, H.target));

  // fewer draw calls: one material per card (the printed face; its rim already prints the cut edge), and only
  // pieces taller than the hero's knee cast shadows (small cards keep their printed contact shading)
  if (!HIGH) slimCards(H, hero);

  H.start();
  const baker = HIGH ? { soon() {}, now() {} } : createBaker(H, { exclude: new Set([hero, ...Object.values(npcs).map((n) => n.h)]) });

  // ---- the game's handles -------------------------------------------------------------------------------------
  let up = false;
  const api = {
    H, life, baker, npcs, places, PLACE_AT, SQUARE, state,
    openWorld(instant = false) {     // the book opens: everything but the places' stages and the finale rises
      if (up) return; up = true;
      const order = decor.slice().sort((a, b) => a.order - b.order);
      order.forEach((h, i) => (instant ? h.reset(1) : H.fold(h, true, 0.15 + i * 0.025 + h.jit)));
      if (instant) hero.reset(1); else H.fold(hero, true, 0.1);
      if (instant) baker.now(); else baker.soon(0.4 + order.length * 0.025 + 1.8);
    },
    raise(id, stage, instant = false) {   // stage 0..2 of a place folds up
      state[id] = Math.max(state[id], stage + 1);
      places[id].stages[stage].slice().sort((a, b) => a.order - b.order).forEach((h, i) => (instant ? h.reset(1) : H.fold(h, true, 0.05 + i * 0.12)));
      if (instant) baker.now(); else baker.soon(3);
    },
    finale(instant = false) {
      finale.forEach((h, i) => (instant ? h.reset(1) : H.fold(h, true, 0.4 + i * 0.18)));
      if (instant) baker.now(); else baker.soon(0.6 + finale.length * 0.18 + 2);
      if (instant) { H.mixMood('day', 'dusk', 1); life.setNight(0.5); return; }
      let t = 0; const T = 4;
      H.onStep((_, dt) => { if (t > T) return; t += dt; const k = Math.min(1, t / T); H.mixMood('day', 'dusk', k * k * (3 - 2 * k)); life.setNight(0.5 * k); });
    },
    // where a place's marker points: above the character
    markerAt: (id) => [npcs[id].x, 4.4, npcs[id].z],
  };
  return api;
}

// Ramer-Douglas-Peucker on a closed outline: keeps the silhouette within tol units
export function simplify(pts, tol) {
  if (pts.length < 12) return pts;
  const keep = new Uint8Array(pts.length); keep[0] = keep[pts.length - 1] = 1;
  const stack = [[0, pts.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop(); const [ax, ay] = pts[a], [bx, by] = pts[b], dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy) || 1e-9;
    let md = 0, mi = -1;
    for (let i = a + 1; i < b; i++) { const d = Math.abs((pts[i][0] - ax) * dy - (pts[i][1] - ay) * dx) / L; if (d > md) { md = d; mi = i; } }
    if (md > tol && mi > 0) { keep[mi] = 1; stack.push([a, mi], [mi, b]); }
  }
  const out = pts.filter((_, i) => keep[i]);
  return out.length >= 4 ? out : pts;
}

function slimCards(H, hero) {
  const heroMeshes = new Set(); hero.group.traverse((o) => heroMeshes.add(o));
  const forward = new Set(); for (const h of H.hinges) if (h.forward) h.group.traverse((o) => forward.add(o));
  const box = new H.THREE.Box3();
  H.scene.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh || !Array.isArray(o.material) || o.material.length < 2) return;
    const fwd = forward.has(o), gr = o.geometry.groups;
    if (fwd && o.material.length > 2 && gr.length === 3) {   // back lid (kraft) + front lid and sides (print): 2 draws
      const [b, f, sd] = gr; o.material = [o.material[0], o.material[2]]; o.geometry.clearGroups();
      o.geometry.addGroup(b.start, b.count, 1); o.geometry.addGroup(f.start, f.count + sd.count, 0);
    } else { o.material = o.material[0]; o.geometry.clearGroups(); }
    if (!heroMeshes.has(o)) { box.setFromObject(o); const s = box.getSize(new H.THREE.Vector3()); if (Math.max(s.x, s.y, s.z) < 1.6) o.userData.noShadow = true; }
  });
  // a card lying flat on the page casts nothing: shadows follow each hinge as it rises (fewer shadow-pass draws)
  const casters = H.hinges.filter((h) => h !== hero).map((h) => { const m = []; h.group.traverse((o) => { if (o.isMesh) m.push(o); }); return [h, m, null]; });
  H.onStep(() => { for (const c of casters) { const on = c[0].p > 0.15; if (on !== c[2]) { c[2] = on; for (const o of c[1]) o.castShadow = on && !o.userData.noShadow; } } });
}

// Tab: a small paper traveler. The construction follows the kit's example doll (references/mechanisms.md section 12:
// front cards with profile cards just behind them, limbs on pivots beside the body, nothing cuts into anything), with
// this game's own design: a cream page-paper body with printed text lines, an ink-blue scarf, a folded paper-boat hat
// and a satchel of letters on the back.
function traveller(H, P2, makeCard) {
  const D = P2.draw2;
  const g = new H.THREE.Group(), body = new H.THREE.Group(); g.add(body);
  const PROFILE = -Math.PI / 2, T = 0.05, GAP = 0.03, SIDE = 0.01;
  const card = ([pts, paint], seed, { x = 0, y = 0, z = 0, ry = 0, parent = body, back = 'mirror', name = '', cut = null } = {}) => {
    const m = makeCard(pts, { paint, paper: H.paper, thickness: T, edgeWidth: 0.04, pxPerUnit: 64, seed, back, folds: [], geomPts: cut });
    m.position.set(x, y, z); m.rotation.y = ry; m.name = name; parent.add(m); return m;
  };
  const ext = ([pts]) => pts.reduce((e, [x, y]) => ({ x0: Math.min(e.x0, x), x1: Math.max(e.x1, x), y0: Math.min(e.y0, y), y1: Math.max(e.y1, y) }), { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity });
  const behind = (piece, z0) => z0 - T / 2 - GAP - ext(piece).x1;
  const band = (pts, lo, hi, k = 1) => [[lo, 1], [hi, -1]].reduce((poly, [v, s]) => {
    const out = [], ok = (p) => s * (p[k] - v) >= 0;
    poly.forEach((a, i) => { const b = poly[(i + 1) % poly.length]; if (ok(a)) out.push(a); if (ok(a) !== ok(b)) { const t = (v - a[k]) / (b[k] - a[k]); out.push(k ? [a[0] + (b[0] - a[0]) * t, v] : [v, a[1] + (b[1] - a[1]) * t]); } });
    return out;
  }, pts);
  const plain = (c) => (P) => { P.gradient(P2.shade(c, 0.08), P2.shade(c, -0.1), 0.5); P.felt(); P.innerShade(P2.shade(c, -0.5), { alpha: 0.25, blurPx: 8 }); };
  const coat = '#f1e6cc', coatSide = '#e2d4b4', scarf = '#2f5f8a', boots = '#5b3a2a', skin = '#f0d6b4', hat = '#f7efdc', trousers = '#46505e';
  const Z = { hat: 0.16, face: 0.08, jacket: 0, legs: -0.16 };
  const jacketFront = P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(coat); D.rect(gg, -0.38, 0, 0.76, 1.28, 0.22);
    gg.fillStyle = ink('#8a7a62', 'print'); for (let i = 0; i < 5; i++) D.rect(gg, -0.26, 0.2 + i * 0.16, i === 4 ? 0.3 : 0.52, 0.035);   // printed lines of text
    gg.fillStyle = ink(scarf); D.rect(gg, -0.4, 1.06, 0.8, 0.24, 0.08); D.rect(gg, 0.08, 0.6, 0.2, 0.5, 0.05);
    gg.fillStyle = ink('#c8452d', 'print'); D.rect(gg, 0.08, 0.66, 0.2, 0.05);
  }, { w: 0.85, h: 1.32, name: 'coat' });
  const jacketY = 0.78, jx = ext(jacketFront), jacketTop = jacketY + jx.y1;
  card(jacketFront, 301, { y: jacketY, z: Z.jacket, back: plain(P2.shade(coat, -0.06)), name: 'coat' });
  const jacketSidePiece = P2.drawnPiece((gg, ink) => { gg.fillStyle = ink(coatSide); D.rect(gg, -0.24, 0, 0.48, 1.24, 0.18); gg.fillStyle = ink(scarf); D.rect(gg, -0.24, 1.02, 0.48, 0.22, 0.06); }, { w: 0.55, h: 1.3, name: 'coat side' });
  const TORSO = 0.32;
  const jacketSideZ = behind(jacketSidePiece, Z.jacket), jacketBack = Z.jacket - T / 2 - GAP - TORSO;
  card(jacketSidePiece, 302, { y: 0.8, z: jacketSideZ, ry: PROFILE, name: 'coat side', cut: band(jacketSidePiece[0], jacketBack - jacketSideZ, 9, 0) });
  const legFront = (i) => P2.drawnPiece((gg, ink) => { gg.fillStyle = ink(trousers); D.rect(gg, -0.1, 0.18, 0.2, 0.8, 0.05); gg.fillStyle = ink(boots); D.rect(gg, -0.12, 0, 0.24, 0.24, 0.07); }, { w: 0.3, h: 1.0, name: `leg ${i}` });
  const legSide = (i) => P2.drawnPiece((gg, ink) => { gg.fillStyle = ink(P2.shade(trousers, -0.08)); D.rect(gg, -0.1, 0.18, 0.2, 0.8, 0.05); gg.fillStyle = ink(boots); D.rect(gg, -0.1, 0, 0.3, 0.24, 0.08); }, { w: 0.45, h: 1.0, name: `leg ${i} side` });
  const hipX = ext(legFront(0)).x1 + T / 2 + SIDE;
  const legs = [-hipX, hipX].map((x, i) => {
    const hip = new H.THREE.Group(); hip.position.set(x, 0.95, Z.legs); body.add(hip);
    const side = legSide(i);
    card(legFront(i), 310 + i, { y: -0.97, parent: hip, name: `leg ${i}` });
    card(side, 320 + i, { y: -0.97, z: behind(side, 0), ry: PROFILE, parent: hip, name: `leg ${i} side` });
    return hip;
  });
  const face = P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(skin); D.ell(gg, 0, 0.38, 0.36, 0.38);
    gg.fillStyle = ink('#2a1608', 'print'); D.ell(gg, -0.12, 0.36, 0.045, 0.055); D.ell(gg, 0.12, 0.36, 0.045, 0.055);
    gg.fillStyle = ink('#e39a80', 'print'); D.ell(gg, -0.2, 0.25, 0.05, 0.03); D.ell(gg, 0.2, 0.25, 0.05, 0.03);
    gg.fillStyle = ink('#8a3a22', 'print'); D.rect(gg, -0.06, 0.17, 0.12, 0.03, 0.015);
    gg.fillStyle = ink('#3a2a1e', 'print'); D.rect(gg, -0.3, 0.56, 0.6, 0.1, 0.05);
  }, { w: 0.8, h: 0.8, name: 'face' });
  card(face, 304, { y: 1.88, z: Z.face, back: plain('#3a2a1e'), name: 'face' });
  const hatY = 2.4, headY = 1.86;
  const headSide = P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(P2.shade(skin, -0.04)); D.ell(gg, 0, 0.38, 0.34, 0.38);
    gg.fillStyle = ink('#3a2a1e'); D.ell(gg, -0.12, 0.46, 0.24, 0.3);
    gg.fillStyle = ink('#2a1608', 'print'); D.ell(gg, 0.22, 0.36, 0.03, 0.045);
  }, { w: 0.75, h: 0.8, name: 'head side' });
  const headSideZ = behind(headSide, Z.face), headBack = headSideZ + ext(headSide).x0;
  card(headSide, 305, { y: headY, z: headSideZ, ry: PROFILE, name: 'head side', cut: band(headSide[0], jacketTop + GAP - headY, hatY - GAP - headY) });
  // the folded paper-boat hat: a trapezoid brim and a triangle crown, a printed fold crease
  const hatPiece = (c) => P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(c); D.poly(gg, [[-0.46, 0.14], [0.46, 0.14], [0.36, 0], [-0.36, 0]]); D.poly(gg, [[-0.32, 0.12], [0.32, 0.12], [0, 0.6]]);
    gg.fillStyle = ink('#b8a988', 'print'); D.rect(gg, -0.4, 0.12, 0.8, 0.025); D.rect(gg, -0.01, 0.14, 0.02, 0.42);
  }, { w: 1.0, h: 0.65, name: 'hat' });
  card(hatPiece(hat), 306, { y: hatY, z: Z.hat, name: 'hat' });
  const hatSide = hatPiece(P2.shade(hat, -0.06));
  card(hatSide, 307, { y: hatY, z: behind(hatSide, Z.face), ry: PROFILE, name: 'hat side' });
  const armArt = (c, name) => P2.drawnPiece((gg, ink) => { gg.fillStyle = ink(c); D.rect(gg, -0.1, 0.14, 0.2, 0.66, 0.09); gg.fillStyle = ink(skin); D.ell(gg, 0, 0.08, 0.09, 0.08); }, { w: 0.3, h: 0.85, name });
  const shoulderX = jx.x1 + ext(armArt(coat, 'arm')).x1 + SIDE;
  const arms = [-shoulderX, shoulderX].map((x, i) => {
    const sh = new H.THREE.Group(); sh.position.set(x, 1.98, Z.jacket); body.add(sh);
    const side = armArt(coatSide, `arm ${i} side`);
    card(armArt(coat, `arm ${i}`), 330 + i, { y: -0.8, parent: sh, name: `arm ${i}` });
    card(side, 340 + i, { y: -0.8, z: behind(side, 0), ry: PROFILE, parent: sh, name: `arm ${i} side` });
    return sh;
  });
  // the satchel of letters on the back
  const satchel = (side) => P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(C.cream); for (const [x, a] of [[-0.14, -0.2], [0.02, 0.1], [0.16, 0.3]]) D.poly(gg, [[x - 0.08, 0.6], [x + 0.08, 0.6], [x + Math.sin(a) * 0.2 + 0.08, 0.95], [x + Math.sin(a) * 0.2 - 0.08, 0.95]]);
    gg.fillStyle = ink(side ? '#7a4f3a' : '#8a5a40'); D.rect(gg, side ? -0.2 : -0.3, 0, side ? 0.4 : 0.6, 0.7, 0.1);
    gg.fillStyle = ink('#6a4030', 'print'); D.rect(gg, side ? -0.2 : -0.3, 0.42, side ? 0.4 : 0.6, 0.06);
  }, { w: 0.7, h: 1.0, name: 'satchel' });
  const satSide = satchel(true), bs = ext(satSide), satY = 1.0, DEPTH = 0.22;
  const satSideZ = jacketBack - GAP - bs.x1, satZ = satSideZ + bs.x1 - DEPTH - GAP - T / 2;
  card(satSide, 361, { x: T + SIDE, y: satY, z: satSideZ, ry: PROFILE, name: 'satchel side', cut: band(satSide[0], bs.x1 - DEPTH, 9, 0) });
  card(satchel(false), 360, { y: satY, z: Math.min(satZ, headBack - T / 2 - GAP), name: 'satchel' });
  const legLen = 0.97 * 1.2, stepLen = 1.2, R = stepLen / (2 * legLen);
  const leg = (ph, gait) => { const u = (ph / Math.PI) % 2, A = gait * R; if (u >= 1) return A * (3 - 2 * u); const e = u * u * (3 - 2 * u); return A * (2 * e - 1); };
  g.userData.stride = (walked, gait) => {
    const ph = walked / stepLen * Math.PI, l0 = leg(ph, gait), l1 = leg(ph + Math.PI, gait);
    legs[0].rotation.x = -l0; legs[1].rotation.x = -l1;
    arms[0].rotation.x = l0 * 0.7; arms[1].rotation.x = l1 * 0.7;
    body.position.y = Math.abs(Math.sin(ph)) * 0.04 * gait;
  };
  return g;
}
