// Paper Quest: start-up, saving, and the game flow (talk, challenges, fold-ups, finale) over the 3D world.
import { chapter, places as PLACES } from './content/chapter1.js';
import { createChallenge } from './challenge.js';

const $ = (id) => document.getElementById(id);
const Q = new URLSearchParams(location.search);
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
const SAVE_KEY = 'paperquest.chapter1';

// ---- saving: localStorage only, and the game still runs when it is blocked (an iframe, a private window) ----------
const store = {
  load() { try { const v = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); return v && typeof v === 'object' && v.solved ? v : null; } catch { return null; } },
  save(v) { try { localStorage.setItem(SAVE_KEY, JSON.stringify(v)); } catch { /* blocked: progress lasts this visit only */ } },
  clear() { try { localStorage.removeItem(SAVE_KEY); } catch { /* blocked */ } },
};

function hasWebGL() {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; }
}

if (!hasWebGL()) { $('loading').classList.add('hidden'); $('nogl').classList.remove('hidden'); }
else setTimeout(boot, 30);   // let the loading card paint before the build

async function boot() {
  const { buildWorld } = await import('./world.js');
  const { QUALITY } = await import('./harness.js');
  const W = buildWorld();
  const { H } = W;
  H.locked = true;
  const progress = { solved: { garden: 0, workshop: 0, tower: 0, library: 0 }, done: false };
  const byId = Object.fromEntries(PLACES.map((p) => [p.id, p]));
  const placeDone = (id) => progress.solved[id] >= byId[id].challenges.length;
  const isOpen = (id) => (byId[id].needs || []).every(placeDone);

  // ---- title -----------------------------------------------------------------------------------------------------
  $('loading').classList.add('hidden');
  $('title').classList.remove('hidden');
  const saved = store.load();
  if (saved) $('btn-continue').hidden = false;
  (saved ? $('btn-continue') : $('btn-new')).focus();
  $('story').innerHTML = chapter.opening.map((s) => `<p>${s}</p>`).join('');

  $('btn-new').onclick = () => {
    $('title-buttons').classList.add('hidden'); $('story').classList.remove('hidden'); $('story-buttons').classList.remove('hidden');
    $('btn-begin').focus();
  };
  $('btn-begin').onclick = () => { store.save(progress); startPlay(false); };
  $('btn-continue').onclick = () => {
    for (const id in progress.solved) progress.solved[id] = Math.min(byId[id].challenges.length, Math.max(0, saved.solved[id] | 0));
    progress.done = !!saved.done;
    startPlay(true);
  };
  $('btn-again').onclick = () => { store.clear(); location.reload(); };
  $('btn-look').onclick = () => { $('ending').classList.add('hidden'); H.locked = false; frame(null); };

  function startPlay(resume) {
    $('title').classList.add('hidden');
    $('hud').classList.remove('hidden');
    H.sound.unlock();
    W.openWorld(REDUCED || resume);
    if (resume) {
      for (const id in progress.solved) for (let s = 0; s < progress.solved[id]; s++) W.raise(id, s, true);
      if (progress.done) W.finale(true);
    }
    H.locked = false;
    renderQuest();
    toast(resume ? 'Welcome back, Tab.' : 'Follow the red marker to a place that needs help.');
    if (resume && progress.done) showEnding();
  }

  // ---- quest list, marker, talk prompt ----------------------------------------------------------------------------
  function renderQuest() {
    $('quest-list').innerHTML = PLACES.map((p) => {
      const n = progress.solved[p.id], done = placeDone(p.id), open = isOpen(p.id);
      const cls = done ? 'done' : open ? '' : 'locked';
      const tail = done ? 'done' : open ? `${n} of 3` : 'opens later';
      return `<li class="${cls}"><span class="box"></span>${p.name}: ${p.skill} (${tail})</li>`;
    }).join('');
  }
  function toast(text, ms = 3200) {
    const t = $('toast'); t.textContent = text; t.classList.remove('hidden');
    clearTimeout(toast.timer); toast.timer = setTimeout(() => t.classList.add('hidden'), ms);
  }
  const v = new H.THREE.Vector3();
  const heroXZ = () => [H.heroPos.x, H.heroPos.z];
  const near = () => {
    const [x, z] = heroXZ();
    let best = null, bd = 5.2;
    for (const id in W.npcs) { const d = Math.hypot(W.npcs[id].x - x, W.npcs[id].z - z); if (d < bd) { bd = d; best = id; } }
    return best;
  };
  const nextGoal = () => {
    const [x, z] = heroXZ();
    let best = null, bd = Infinity;
    for (const p of PLACES) { if (placeDone(p.id) || !isOpen(p.id)) continue; const d = Math.hypot(W.npcs[p.id].x - x, W.npcs[p.id].z - z); if (d < bd) { bd = d; best = p.id; } }
    return best;
  };
  const marker = $('marker'), talkBtn = $('talk');
  let talkTarget = null;
  H.frameHooks.push(() => {
    // marker: over the nearest unfinished place, or at the screen edge pointing toward it
    const goal = H.locked ? null : nextGoal();
    if (!goal) marker.style.display = 'none';
    else {
      marker.style.display = '';
      v.set(...W.markerAt(goal)).project(H.camera);
      const behind = v.z > 1, w = innerWidth, h = innerHeight;
      let sx = (v.x * 0.5 + 0.5) * w, sy = (-v.y * 0.5 + 0.5) * h;
      if (behind) { sx = w - sx; sy = h - 40; }
      const m = 46, inside = !behind && sx > m && sx < w - m && sy > m + 20 && sy < h - m;
      if (inside) { marker.classList.remove('off'); marker.style.transform = `translate(${sx}px, ${sy}px)`; }
      else {
        const cx = w / 2, cy = h / 2, dx = sx - cx, dy = sy - cy, k = Math.min((w / 2 - m) / Math.abs(dx || 1e-6), (h / 2 - m) / Math.abs(dy || 1e-6));
        const ex = cx + dx * k, ey = cy + dy * k, ang = Math.atan2(dy, dx) * 180 / Math.PI - 90;
        marker.classList.add('off'); marker.style.transform = `translate(${ex}px, ${ey}px) rotate(${ang}deg)`;
      }
    }
    // talk prompt
    const id = H.locked ? null : near();
    if (id !== talkTarget) {
      talkTarget = id;
      if (id) { talkBtn.textContent = `Talk to ${byId[id].who} (Space or E)`; talkBtn.classList.remove('hidden'); } else talkBtn.classList.add('hidden');
    }
    // click-to-walk
    if (walkTo) {
      const [x, z] = heroXZ(), dx = walkTo[0] - x, dz = walkTo[1] - z, d = Math.hypot(dx, dz);
      if (d < 0.6 || H.locked || (walkTo.t += 1) > 900 || (walkTo.t > 20 && H.speed() < 0.05 && d > 0.6 && (walkTo.stuck = (walkTo.stuck || 0) + 1) > 25)) {
        H.steer(null); const then = walkTo.then; walkTo = null; if (then && !H.locked && near() === then) talk(then);
      } else H.steer(dx, dz);
    }
  });

  // ---- input: keys to talk, click the ground to walk ------------------------------------------------------------
  let walkTo = null;
  addEventListener('keydown', (e) => {
    if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code) && walkTo) { walkTo = null; H.steer(null); }
    if (H.locked) return;
    if ((e.code === 'Space' || e.code === 'KeyE') && !e.repeat) {
      if (document.activeElement && document.activeElement.tagName === 'BUTTON' && e.code === 'Space') document.activeElement.blur();
      e.preventDefault();
      const id = near(); if (id) talk(id);
    }
  });
  talkBtn.onclick = () => { if (talkTarget) talk(talkTarget); };
  const ray = new H.THREE.Raycaster(), plane = new H.THREE.Plane(new H.THREE.Vector3(0, 1, 0), 0), hit = new H.THREE.Vector3(), ndc = new H.THREE.Vector2();
  H.renderer.domElement.addEventListener('pointerdown', (e) => {
    if (H.locked || e.button !== 0) return;
    const r = H.renderer.domElement.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, H.camera);
    if (!ray.ray.intersectPlane(plane, hit)) return;
    // a click on (or near) a character walks there and talks
    let then = null;
    for (const id in W.npcs) { const n = W.npcs[id]; v.set(n.x, 1.5, n.z).project(H.camera); const sx = (v.x * 0.5 + 0.5) * r.width, sy = (-v.y * 0.5 + 0.5) * r.height; if (Math.hypot(sx - (e.clientX - r.left), sy - (e.clientY - r.top)) < 60) then = id; }
    walkTo = then ? [W.npcs[then].x, W.npcs[then].z + 2.2] : [hit.x, hit.z];
    walkTo.then = then; walkTo.t = 0;
  });

  // ---- mute -----------------------------------------------------------------------------------------------------
  let muted = false;
  try { muted = localStorage.getItem('paperquest.muted') === '1'; } catch { /* blocked */ }
  const applyMute = () => { H.sound.setMuted(muted); $('btn-mute').textContent = muted ? 'Sound: off' : 'Sound: on'; $('btn-mute').setAttribute('aria-pressed', String(muted)); };
  applyMute();
  $('btn-mute').onclick = () => { muted = !muted; applyMute(); try { localStorage.setItem('paperquest.muted', muted ? '1' : '0'); } catch { /* blocked */ } };

  // ---- while talking, the camera frames the place (above the dialog bar), then hands back to the follow camera ----
  let focusId = null;
  const goal = new H.THREE.Vector3();
  const frameController = (t, dt, ctx) => {
    const [px, pz] = W.PLACE_AT[focusId];
    goal.set(px * 0.7 + H.heroPos.x * 0.3, 1.5, pz * 0.7 + H.heroPos.z * 0.3 + 2.5);
    ctx.target.lerp(goal, REDUCED ? 1 : 1 - Math.exp(-dt * 3));
    const yaw = 0, pit = ctx.view.pitch * Math.PI / 180, d = ctx.view.dist;
    ctx.camera.position.set(ctx.target.x + Math.sin(yaw) * Math.cos(pit) * d, ctx.target.y + Math.sin(pit) * d, ctx.target.z + Math.cos(yaw) * Math.cos(pit) * d);
    ctx.camera.lookAt(ctx.target);
    ctx.setFocus(px, 2, pz + 2);
    if (ctx.target.distanceTo(ctx.shadowAt) > 2) { ctx.shadowAt.copy(ctx.target); ctx.fitShadow(ctx.lights, ctx.shadowAt); }
  };
  // the finale: pull back until all four places and the lanes between them are in the picture
  let wide = 1;
  const wideController = (t, dt, ctx) => {
    const k = REDUCED ? 1 : 1 - Math.exp(-dt * 1.2), pit = ctx.view.pitch * Math.PI / 180;
    ctx.target.lerp(goal.set(0, 1.5, -19), k);
    wide += (1.45 - wide) * k;
    const d = ctx.view.dist * wide;
    ctx.camera.position.set(ctx.target.x, ctx.target.y + Math.sin(pit) * d, ctx.target.z + Math.cos(pit) * d);
    ctx.camera.lookAt(ctx.target);
    ctx.setFocus(ctx.target.x, 2, ctx.target.z);
    if (ctx.target.distanceTo(ctx.shadowAt) > 2) { ctx.shadowAt.copy(ctx.target); ctx.fitShadow(ctx.lights, ctx.shadowAt); }
  };
  const frame = (id) => { focusId = id; H.setCameraController(id ? frameController : null); };

  // ---- dialog bar -------------------------------------------------------------------------------------------------
  function say(who, text, buttons) {
    H.locked = true;
    $('dialog').classList.remove('hidden');
    $('dialog-who').textContent = who; $('dialog-text').textContent = text;
    const row = $('dialog-buttons'); row.innerHTML = '';
    buttons.forEach(([label, fn, primary], i) => {
      const b = document.createElement('button'); b.className = 'btn' + (primary ? ' primary' : ''); b.textContent = label;
      b.onclick = () => { $('dialog').classList.add('hidden'); fn(); };
      row.appendChild(b); if (i === 0) setTimeout(() => b.focus(), 0);
    });
  }
  const close = () => { H.locked = false; frame(null); };

  function talk(id) {
    if (H.locked) return;
    walkTo = null; H.steer(null);
    const p = byId[id];
    frame(id);
    if (!isOpen(id)) return say(p.who, chapter.libraryLocked, [['OK', close, true]]);
    if (placeDone(id)) return say(p.who, p.thanks, [['Goodbye', close, true]]);
    const n = progress.solved[id];
    say(p.who, n ? `Welcome back! ${3 - n} more to go.` : p.hello, [["Let's go", () => ask(id), true], ['Not now', close]]);
  }

  // ---- challenges ---------------------------------------------------------------------------------------------
  const ch = createChallenge({
    root: $('challenge'),
    onClose: () => close(),
  });
  function ask(id) {
    const p = byId[id], i = progress.solved[id];
    H.locked = true;
    ch.open(p, i, {
      onRight: () => {
        progress.solved[id] = i + 1;
        store.save(progress);
        W.raise(id, i, REDUCED);
        renderQuest();
        const c = p.challenges[i];
        if (placeDone(id)) {
          const all = PLACES.every((q) => placeDone(q.id));
          say(p.who, `${c.praise} ${p.thanks}`, [[all ? 'See the village' : 'Thank you', () => { close(); if (all) finish(); else { const nx = nextGoal(); if (nx) toast(`Next, find the ${byId[nx].name.toLowerCase()}. Follow the red marker.`, 4000); } }, true]]);
          if (!all && PLACES.filter((q) => q.needs).some((q) => isOpen(q.id) && progress.solved[q.id] === 0) && ['garden', 'workshop', 'tower'].every(placeDone)) toast('The library is open now!', 4000);
        } else say(p.who, `${c.praise} Look, the ${p.name.toLowerCase()} is folding up!`, [['Next question', () => ask(id), true], ['Take a break', close]]);
      },
    });
  }

  function finish() {
    progress.done = true; store.save(progress);
    H.locked = true;
    wide = 1; H.setCameraController(wideController);
    W.finale(REDUCED);
    toast('Quillby is coming back to life...', 5000);
    setTimeout(showEnding, REDUCED ? 600 : 7000);
  }
  function showEnding() {
    H.locked = true;
    $('ending-text').innerHTML = chapter.ending.map((s) => `<p>${s}</p>`).join('');
    $('ending').classList.remove('hidden');
    $('btn-again').focus();
  }

  // ---- quality: medium by default, lower it automatically when frames are slow; ?stats shows the numbers ---------
  const stats = Q.has('stats') ? $('stats') : null;
  if (stats) stats.classList.remove('hidden');
  let frames = 0, acc = 0, slow = 0, level = Q.get('quality') === 'high' ? 3 : Q.get('quality') === 'low' ? 0 : 2;
  const applyLevel = () => {
    if (level <= 1) QUALITY.post = false;
    if (level <= 0) { QUALITY.pixelRatio = 0.75; dispatchEvent(new Event('resize')); }
  };
  applyLevel();
  H.frameHooks.push((now, dt) => {
    frames++; acc += dt;
    if (acc >= 1) {
      const fps = frames / acc; frames = 0; acc = 0;
      if (!Q.get('quality') && fps < 32 && level > 0 && !document.hidden) { if (++slow >= 3) { level--; slow = 0; applyLevel(); } } else slow = 0;
      if (stats) { const i = H.renderer.info.render; stats.textContent = `fps ${fps.toFixed(0)}  quality ${['low', 'low+', 'medium', 'high'][level]}\ndraw calls ${i.calls}\ntriangles ${i.triangles}`; }
    }
  });
  window.__pq = { W, PLACES, progress, store, talk, ask: (id) => ask(id) };   // a handle for testing in the browser console
}
