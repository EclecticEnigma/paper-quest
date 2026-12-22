// npm run check: every question in src/content/chapter1.js has a valid answer, a hint and a standard.
import { places, chapter } from '../src/content/chapter1.js';

const errors = [];
const STD = /^(L|RL|RI|W)\.6\.\d+[a-f]?$/;
const text = (v) => typeof v === 'string' && v.trim().length > 0;
const emoji = /\p{Extended_Pictographic}/u;
const ids = new Set(places.map((p) => p.id));

if (!text(chapter.title) || !Array.isArray(chapter.opening) || !chapter.opening.length) errors.push('chapter: needs a title and an opening');
if (places.length !== 4) errors.push(`chapter: expected 4 places, found ${places.length}`);
for (const p of places) {
  const at = `place "${p.id}"`;
  for (const k of ['id', 'name', 'who', 'hello', 'thanks']) if (!text(p[k])) errors.push(`${at}: missing ${k}`);
  for (const n of p.needs || []) if (!ids.has(n) || n === p.id) errors.push(`${at}: needs unknown place "${n}"`);
  if (!Array.isArray(p.challenges) || p.challenges.length !== 3) errors.push(`${at}: needs exactly 3 challenges`);
  (p.challenges || []).forEach((c, i) => {
    const where = `${at} challenge ${i + 1}`;
    if (!text(c.hint)) errors.push(`${where}: missing hint`);
    if (!text(c.question)) errors.push(`${where}: missing question`);
    if (!text(c.standard) || !STD.test(c.standard)) errors.push(`${where}: missing or odd standard "${c.standard}"`);
    for (const s of [c.prompt, c.question, c.hint, c.praise, c.broken, ...(c.choices || []), ...(c.pieces || [])]) if (s && emoji.test(s)) errors.push(`${where}: no emoji in player text`);
    if (c.type === 'choice') {
      if (!Array.isArray(c.choices) || c.choices.length < 2) errors.push(`${where}: needs at least 2 choices`);
      else if (!Number.isInteger(c.answer) || c.answer < 0 || c.answer >= c.choices.length) errors.push(`${where}: answer must be a choice number from 0 to ${c.choices.length - 1}`);
      else if (new Set(c.choices).size !== c.choices.length) errors.push(`${where}: two choices are the same`);
    } else if (c.type === 'build') {
      if (!Array.isArray(c.pieces) || !Array.isArray(c.answer) || !c.answer.length) errors.push(`${where}: needs pieces and an answer list`);
      else {
        const left = [...c.pieces];
        for (const a of c.answer) { const k = left.indexOf(a); if (k < 0) errors.push(`${where}: answer piece "${a}" is not in pieces`); else left.splice(k, 1); }
        if (!left.length) errors.push(`${where}: add at least one extra piece that is not in the answer`);
      }
    } else if (c.type === 'proof') {
      if (!Array.isArray(p.passage) || !p.passage.length) errors.push(`${where}: the place needs a passage`);
      else if (!Number.isInteger(c.answer) || c.answer < 0 || c.answer >= p.passage.length) errors.push(`${where}: answer must be a sentence number from 0 to ${p.passage.length - 1}`);
    } else errors.push(`${where}: unknown type "${c.type}"`);
  });
}

if (errors.length) { console.error(`check failed (${errors.length}):\n- ` + errors.join('\n- ')); process.exit(1); }
console.log(`check passed: ${places.length} places, ${places.reduce((n, p) => n + p.challenges.length, 0)} questions, each with a valid answer, a hint and a standard.`);
