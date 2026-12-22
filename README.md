# Paper Quest

A pop-up paper book game for 6th grade ELA, made for school Chromebooks. The words have fallen out of a giant
pop-up book, so the village of Quillby lies flat. The player, Tab, a small paper traveler, helps four characters.
Each right answer folds part of a place up out of the page.

Chapter 1 (about 6 to 10 minutes):

| Place | Character | Skill | Standard |
|---|---|---|---|
| Garden | Hazel the hedgehog | Context clues | L.6.4a |
| Workshop | Otto the badger | Build words from prefixes, roots, suffixes | L.6.4b |
| Clock Tower | Tock the owl | Fix the sentence: capitals, commas, pronouns | L.6.1a, L.6.2, L.6.2a |
| Library (opens last) | Ms. Wren the mouse | Tap the sentence that proves the answer | RL.6.1 |

## Run, build, check

```sh
npm install
npm run dev      # play at the printed local address
npm run build    # writes docs/ (the live site) with relative paths: host it in any subfolder or iframe
npm run preview  # serve the built docs/
npm run check    # every question has a valid answer, a hint and a standard
```

URL options: `?stats` shows FPS, draw calls and triangles. `?quality=low|medium|high` fixes the quality (by default
it starts at medium and steps down by itself if frames are slow).

Controls: WASD or arrow keys, or click the ground to walk (click a character to walk there and talk). Space or E
talks. In a challenge: number keys pick, Tab and Enter work, Backspace undoes in the word builder, Esc closes.

## Edit the questions

All player-facing text is in `src/content/chapter1.js`. The comments at the top of that file explain each field.
In short:

- `type: 'choice'`: `choices` is a list, `answer` is the number of the right one, counting from 0.
- `type: 'build'`: `pieces` are the paper pieces, `answer` is the list of pieces in order. Keep at least one extra piece.
- `type: 'proof'`: the place's `passage` is a list of sentences, `answer` is the number of the proving sentence.
- Every question needs a `hint` (it should teach, not just say "try again") and a `standard`.

Each place needs exactly three questions, because each one raises one stage of the place. Run `npm run check` after
editing.

## How it is built

- `src/world.js`: the village, its pieces and the four places, each with three fold-up stages.
- `src/main.js`: start-up, saving, talking, the quest list, the marker, click-to-walk, the finale, quality.
- `src/challenge.js`: the challenge card (mouse and keyboard).
- `src/bake.js`: merges settled cards into one atlas mesh to stay inside the Chromebook draw-call budget.
- `src/harness.js`, `src/lib/`: the papercraft kit by Shikhar (MIT), with small edits marked `Paper Quest edit`.
  See `THIRD-PARTY-LICENSES.md`.

Privacy: nothing is sent anywhere. Progress and the mute setting are saved in `localStorage` only. If storage is
blocked (for example in some iframes), the game still runs and progress lasts for that visit only.

## Known gaps

- Not tested on a real Chromebook. FPS and the auto quality drop were only seen in desktop Chrome (headless
  Playwright). Draw calls measured about 90 to 160 and triangles about 95k at 1366x768, medium quality.
- Building the world takes about 7 s on a fast Mac (mostly printing ~500 cards), so expect a longer
  "Opening the book..." wait on a Chromebook.
- Baked (settled) pieces stop swaying in the wind. Only characters and the hero keep moving.
- The "no WebGL" message was not tested on a machine without WebGL.
- Reduced motion makes folds instant and stops the marker bob. The small camera drift and the paper life
  (birds, butterflies) still move.
- Unraised pieces lie face-down on their plots. The hero can walk over them until they rise.
- System serif font (Georgia) is used. No font files are bundled.
- Screen readers: buttons and dialogs have labels, but the 3D world itself is not described.
