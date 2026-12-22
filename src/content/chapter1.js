// Paper Quest, Chapter 1: every word a player reads in the chapter lives here, so a teacher can edit it.
//
// How to edit a question:
//   - Keep each line short and plain. No emoji.
//   - type 'choice': `choices` is a list of answers, `answer` is the NUMBER of the right one, counting from 0.
//   - type 'build':  `pieces` are the paper pieces, `answer` is the list of pieces in the right order.
//   - type 'proof':  the place's `passage` is a list of sentences, `answer` is the NUMBER of the proving sentence (from 0).
//   - Every question needs a `hint` (shown after a wrong answer: teach, do not just say "try again") and a `standard`.
//   - After editing, run `npm run check` to make sure every question still has a valid answer, a hint and a standard.

export const chapter = {
  title: 'Paper Quest',
  subtitle: 'Chapter 1: The Flat Village',
  opening: [
    'The words have fallen out of the giant pop-up book, and the village of Quillby lies flat and blank.',
    'You are Tab, a small paper traveler.',
    'Bring the words back, and every place you help will fold up out of the page.',
  ],
  ending: [
    'The last word slides back into place. All of Quillby stands up tall.',
    'The lanterns glow, and the village is ready for the evening.',
    'You brought the words back, Tab. The end of Chapter 1.',
  ],
  libraryLocked: 'The library doors are still flat. Help the garden, the workshop and the clock tower first.',
};

export const places = [
  {
    id: 'garden',
    name: 'Garden',
    who: 'Hazel the hedgehog',
    skill: 'Context clues',
    hello: 'Oh, hello! My garden lost its words. Use the clues in each sentence to find what the word means.',
    thanks: 'My garden is growing again. Thank you, Tab!',
    challenges: [
      {
        type: 'choice',
        standard: 'L.6.4a',
        prompt: 'The competent gardener fixed the broken gate in less than an hour.',
        word: 'competent',
        question: 'What does "competent" mean?',
        choices: ['skilled', 'lazy', 'tired', 'worried'],
        answer: 0,
        hint: 'Look at what the gardener did. Fixing a gate that fast shows they know how to do the job well.',
        praise: 'Yes! Competent means skilled.',
      },
      {
        type: 'choice',
        standard: 'L.6.4a',
        prompt: 'Water is vital for the seeds. Without it, they will not grow.',
        word: 'vital',
        question: 'What does "vital" mean?',
        choices: ['very cold', 'very important', 'not needed', 'too heavy'],
        answer: 1,
        hint: 'Read the next sentence. The seeds will not grow without water, so water must matter a lot.',
        praise: 'Right! Vital means very important.',
      },
      {
        type: 'choice',
        standard: 'L.6.4a',
        prompt: 'The seeds stayed dormant all winter, but in spring they woke up and sprouted.',
        word: 'dormant',
        question: 'What does "dormant" mean?',
        choices: ['colorful', 'noisy', 'inactive, like sleeping', 'broken'],
        answer: 2,
        hint: 'The word "but" shows a change. In spring the seeds "woke up", so in winter they were not active.',
        praise: 'Exactly! Dormant means inactive, like sleeping.',
      },
    ],
  },
  {
    id: 'workshop',
    name: 'Workshop',
    who: 'Otto the badger',
    skill: 'Word parts',
    hello: 'My workshop makes words from pieces. Put the paper pieces in order to build each word.',
    thanks: 'The workshop is busy again. You are a fine word builder!',
    challenges: [
      {
        type: 'build',
        standard: 'L.6.4b',
        question: 'Build a word that means "to read again".',
        pieces: ['un', 're', 'read', 'able', 'er'],
        answer: ['re', 'read'],
        hint: 'The prefix "re-" means "again". Put it in front of the root word.',
        praise: 'Reread! "Re-" means again.',
      },
      {
        type: 'build',
        standard: 'L.6.4b',
        question: 'Build a word that means "full of hope".',
        pieces: ['dis', 'hope', 'less', 'ful', 're'],
        answer: ['hope', 'ful'],
        hint: 'The suffix "-ful" means "full of". The suffix "-less" means "without". Which one fits?',
        praise: 'Hopeful! "-ful" means full of.',
      },
      {
        type: 'build',
        standard: 'L.6.4b',
        question: 'Build a word that means "not able to be seen".',
        pieces: ['port', 'ible', 'in', 're', 'vis'],
        answer: ['in', 'vis', 'ible'],
        hint: 'The root "vis" means "see". The prefix "in-" can mean "not". The suffix "-ible" means "able to be". Put them in that order.',
        praise: 'Invisible! In + vis + ible.',
      },
    ],
  },
  {
    id: 'tower',
    name: 'Clock Tower',
    who: 'Tock the owl',
    skill: 'Fix the sentence',
    hello: 'Hoo! My clock stopped because the sentences broke. Pick the sentence that is fixed with no mistakes.',
    thanks: 'Tick, tock! The clock is running again. Well done!',
    challenges: [
      {
        type: 'choice',
        standard: 'L.6.2',
        broken: 'on monday, maria climbed the clock tower.',
        question: 'Which sentence fixes the capital letters?',
        choices: [
          'On monday, maria climbed the clock tower.',
          'On Monday, Maria climbed the clock tower.',
          'on Monday, Maria climbed the Clock Tower.',
        ],
        answer: 1,
        hint: 'A sentence starts with a capital letter. Days of the week and names of people also start with capitals.',
        praise: 'Yes! On, Monday and Maria all need capitals.',
      },
      {
        type: 'choice',
        standard: 'L.6.2a',
        broken: 'My brother who fixes clocks is ten.',
        question: 'The words "who fixes clocks" are extra information. Which sentence uses commas correctly?',
        choices: [
          'My brother, who fixes clocks is ten.',
          'My brother who, fixes clocks, is ten.',
          'My brother, who fixes clocks, is ten.',
        ],
        answer: 2,
        hint: 'Extra information in the middle of a sentence needs a comma before it AND a comma after it.',
        praise: 'Right! Commas go on both sides of the extra information.',
      },
      {
        type: 'choice',
        standard: 'L.6.1a',
        broken: 'The owl gave a gear to Mia and I.',
        question: 'Which sentence uses the correct pronoun?',
        choices: [
          'The owl gave a gear to Mia and me.',
          'The owl gave a gear to Mia and myself.',
          'The owl gave a gear to Mia and I.',
        ],
        answer: 0,
        hint: 'Cover up "Mia and". Would you say "gave a gear to I" or "gave a gear to me"?',
        praise: 'Correct! "Me" is right after "to".',
      },
    ],
  },
  {
    id: 'library',
    name: 'Library',
    who: 'Ms. Wren the mouse',
    skill: 'Find the proof',
    needs: ['garden', 'workshop', 'tower'],
    hello: 'Welcome to the library. Read this story. Then tap the sentence that proves each answer.',
    thanks: 'Every book has its words again. Quillby is whole!',
    passageTitle: 'The Lantern Keeper',
    passage: [
      'Every evening, old Rosa climbed the hill to light the lantern by the harbor.',
      'Her knees ached, so she stopped twice to rest on the stone steps.',
      'One night a storm rolled in, and the wind blew out her match again and again.',
      'Rosa tucked her last match inside her coat to keep it dry.',
      "When the flame finally caught, she heard a ship's horn far out on the water.",
      'The sailors found their way home because the lantern was burning.',
    ],
    challenges: [
      {
        type: 'proof',
        standard: 'RL.6.1',
        question: 'Climbing the hill was hard for Rosa. Which sentence proves it?',
        answer: 1,
        hint: 'Look for a sentence about how her body felt on the way up.',
        praise: 'Yes! Aching knees and stopping to rest show it was hard.',
      },
      {
        type: 'proof',
        standard: 'RL.6.1',
        question: 'Rosa solved a problem during the storm. Which sentence proves it?',
        answer: 3,
        hint: 'The wind kept blowing out her matches. Find what Rosa did to protect the last one.',
        praise: 'Right! She kept her last match dry.',
      },
      {
        type: 'proof',
        standard: 'RL.6.1',
        question: 'The lantern helped the sailors. Which sentence proves it?',
        answer: 5,
        hint: 'Find the sentence that tells what happened to the sailors because of the light.',
        praise: 'Exactly! The sailors got home because the lantern was burning.',
      },
    ],
  },
];
