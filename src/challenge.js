// The challenge card: three kinds (pick an answer, build a word from pieces, tap the proving sentence), by mouse and
// by keyboard. A wrong answer shows the hint and lets the player try again; a right one closes the card and reports.
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export function createChallenge({ root, onClose }) {
  const $ = (sel) => root.querySelector(sel);
  const body = $('#ch-body'), fb = $('#ch-feedback'), buttons = $('#ch-buttons'), keys = $('#ch-keys');
  let current = null;

  const close = (report = true) => {
    root.classList.add('hidden');
    removeEventListener('keydown', onKey, true);
    const c = current; current = null;
    if (report && c) onClose();
  };
  const hint = (text) => { fb.className = 'hint'; fb.textContent = `Not quite. ${text} Try again.`; };
  // One right answer counts once: later clicks and keys are ignored until the card closes.
  const right = (delay) => {
    const c = current; c.solved = true;
    setTimeout(() => { close(false); c.onRight(); }, delay);
  };

  function onKey(e) {
    if (!current) return;
    if (current.solved) { e.preventDefault(); e.stopPropagation(); return; }
    if (e.code === 'Escape') { e.preventDefault(); close(); return; }
    const n = /^(Digit|Numpad)([1-9])$/.exec(e.code);
    if (n) { const b = root.querySelectorAll('[data-key]')[Number(n[2]) - 1]; if (b && !b.disabled) { e.preventDefault(); b.click(); (current.type === 'build' ? buttons.querySelector('.primary') : b).focus(); } }
    if (current.type === 'build') {
      if (e.code === 'Backspace') { e.preventDefault(); current.undo(); }
      if (e.code === 'Enter' && document.activeElement?.dataset.key === undefined && !document.activeElement?.classList.contains('btn')) { e.preventDefault(); current.check(); }
    }
    e.stopPropagation();   // the world's keys (walk, talk) stay quiet while the card is open
  }

  function open(place, index, { onRight }) {
    const c = place.challenges[index];
    current = { type: c.type, onRight };
    root.classList.remove('hidden');
    $('#ch-place').textContent = `${place.name}: ${place.skill}`;
    $('#ch-count').textContent = `Question ${index + 1} of ${place.challenges.length}`;
    fb.className = ''; fb.textContent = '';
    buttons.innerHTML = '';
    let html = '';
    if (c.type === 'choice') {
      if (c.prompt) html += `<p class="prompt"><span class="tag">Read the sentence.</span>${esc(c.prompt).replace(new RegExp(`\\b${c.word}\\b`, 'i'), (m) => `<strong>${m}</strong>`)}</p>`;
      if (c.broken) html += `<p class="broken"><span class="tag">This sentence is broken:</span>${esc(c.broken)}</p>`;
      html += `<p class="question" id="ch-question">${esc(c.question)}</p><div class="choices">`;
      html += c.choices.map((t, i) => `<button class="choice" data-key data-i="${i}"><span class="n">${i + 1}.</span>${esc(t)}</button>`).join('');
      html += '</div>';
      body.innerHTML = html;
      body.querySelectorAll('.choice').forEach((b) => b.addEventListener('click', () => {
        if (current.solved) return;
        const i = Number(b.dataset.i);
        if (i === c.answer) { b.classList.add('right'); fb.className = 'good'; fb.textContent = c.praise; right(650); }
        else { b.classList.add('wrong'); b.disabled = true; hint(c.hint); }
      }));
      keys.textContent = 'Keys: press 1 to ' + c.choices.length + ' to answer. Tab moves, Enter picks. Esc closes.';
    } else if (c.type === 'build') {
      const built = [];
      html += `<p class="question" id="ch-question">${esc(c.question)}</p><div class="build-slot" aria-live="polite"></div><div class="pieces">`;
      html += c.pieces.map((t, i) => `<button class="piece" data-key data-i="${i}" aria-label="piece ${esc(t)}"><span class="n">${i + 1}</span>${esc(t)}</button>`).join('');
      html += '</div>';
      body.innerHTML = html;
      const slot = body.querySelector('.build-slot'), pieceBtns = [...body.querySelectorAll('.piece')];
      const draw = () => {
        slot.innerHTML = built.length ? built.map((i) => `<span class="chip">${esc(c.pieces[i])}</span>`).join('') + `<span class="sr">= ${esc(built.map((i) => c.pieces[i]).join(''))}</span>` : '<span class="empty">Tap pieces to build the word.</span>';
        pieceBtns.forEach((b, i) => { b.disabled = built.includes(i); });
      };
      current.undo = () => { if (current.solved) return; built.pop(); draw(); };
      current.check = () => {
        if (current.solved) return;
        if (!built.length) { fb.className = 'hint'; fb.textContent = 'Tap a piece first.'; return; }
        const word = built.map((i) => c.pieces[i]);
        if (word.join('|') === c.answer.join('|')) { fb.className = 'good'; fb.textContent = c.praise; right(650); }
        else { hint(c.hint); built.length = 0; draw(); }
      };
      pieceBtns.forEach((b) => b.addEventListener('click', () => { const i = Number(b.dataset.i); if (!built.includes(i)) { built.push(i); draw(); } }));
      for (const [label, fn, cls] of [['Undo', current.undo, 'btn'], ['Check word', current.check, 'btn primary']]) {
        const b = document.createElement('button'); b.className = cls; b.textContent = label; b.onclick = fn; buttons.appendChild(b);
      }
      draw();
      keys.textContent = 'Keys: press 1 to ' + c.pieces.length + ' to add a piece, Backspace to undo, Enter to check. Esc closes.';
    } else if (c.type === 'proof') {
      html += `<p class="passage-title">${esc(place.passageTitle || '')}</p><div class="passage">`;
      html += place.passage.map((t, i) => `<button class="sentence" data-key data-i="${i}"><span class="n">${i + 1}</span>${esc(t)}</button>`).join('');
      html += `</div><p class="question" id="ch-question">${esc(c.question)}</p>`;
      body.innerHTML = html;
      body.querySelectorAll('.sentence').forEach((b) => b.addEventListener('click', () => {
        if (current.solved) return;
        const i = Number(b.dataset.i);
        body.querySelectorAll('.sentence.wrong').forEach((x) => x.classList.remove('wrong'));
        if (i === c.answer) { b.classList.add('right'); fb.className = 'good'; fb.textContent = c.praise; right(900); }
        else { b.classList.add('wrong'); hint(c.hint); }
      }));
      keys.textContent = 'Keys: press 1 to ' + place.passage.length + ' to pick a sentence. Tab moves, Enter picks. Esc closes.';
    }
    const closeBtn = document.createElement('button'); closeBtn.className = 'btn'; closeBtn.textContent = 'Close'; closeBtn.onclick = () => { if (!current.solved) close(); };
    buttons.appendChild(closeBtn);
    addEventListener('keydown', onKey, true);
    setTimeout(() => (root.querySelector('[data-key]') || closeBtn).focus(), 0);
  }
  return { open, close };
}
