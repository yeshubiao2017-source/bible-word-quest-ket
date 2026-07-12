import assert from "node:assert/strict";
import test from "node:test";

const EXPECTED_WORDS = [
  "boat",
  "lake",
  "sleep",
  "afraid",
  "bread",
  "fish",
  "hungry",
  "share",
  "sheep",
  "lost",
  "find",
  "home",
  "calm",
  "promise",
  "protect",
] as const;

const loadModules = async () => {
  const content = await import("../lib/content/words");
  const validators = await import("../lib/content/validate");
  return { ...content, ...validators };
};

test("catalog contains the approved 12 A2 and 3 B1 entries", async () => {
  const { WORDS, validateCatalog } = await loadModules();

  assert.deepEqual(validateCatalog(WORDS), []);
  assert.equal(WORDS.length, 15);
  assert.equal(WORDS.filter(({ level }) => level === "a2").length, 12);
  assert.deepEqual(
    WORDS.filter(({ level }) => level === "b1").map(({ word }) => word),
    ["calm", "promise", "protect"],
  );
  assert.deepEqual(
    WORDS.map(({ word }) => word),
    EXPECTED_WORDS,
  );
  assert.deepEqual(
    WORDS.map(({ id }) => id),
    EXPECTED_WORDS.map((word, index) =>
      `${index < 12 ? "a2" : "b1"}-${word}`,
    ),
  );

  assert.ok(Object.isFrozen(WORDS));
  for (const word of WORDS) {
    assert.ok(Object.isFrozen(word));
    assert.ok(Object.isFrozen(word.choicesZh));
    assert.ok(Object.isFrozen(word.storyGlosses));
    assert.ok(word.storyGlosses.every((gloss) => Object.isFrozen(gloss)));
    assert.ok(Object.isFrozen(word.acceptedSpellings));
    assert.ok(Object.isFrozen(word.phonics));
    assert.ok(Object.isFrozen(word.phonics.options));
    assert.ok(Object.isFrozen(word.phonics.soundBlocks));
  }
});

test("boat exposes the approved vowel-choice exercise", async () => {
  const { WORDS } = await loadModules();
  const boat = WORDS.find(({ id }) => id === "a2-boat");

  assert.ok(boat);
  assert.equal(boat.meaningZh, "船");
  assert.equal(
    boat.contextSentence,
    "Jesus got into the boat, and his disciples followed him.",
  );
  assert.equal(boat.reference, "Matthew 8:23 · simplified");
  assert.equal(boat.phonics.pattern, "b _ t");
  assert.equal(boat.phonics.answer, "oa");
  assert.deepEqual(boat.phonics.options, ["oa", "oo", "ou"]);
  assert.deepEqual(boat.phonics.soundBlocks, ["b", "oa", "t"]);
});

test("supporting listening passage reuses taught words", async () => {
  const { LISTENING_PASSAGE, WORDS, validateListeningPassage } =
    await loadModules();

  assert.deepEqual(validateListeningPassage(LISTENING_PASSAGE, WORDS), []);
  assert.equal(LISTENING_PASSAGE.id, "storm-listening-1");
  assert.equal(LISTENING_PASSAGE.title, "Jesus Calms the Storm");
  assert.equal(LISTENING_PASSAGE.reference, "Mark 4:35–41 · simplified");
  assert.equal(
    LISTENING_PASSAGE.text,
    "Jesus and his disciples were in a boat on the lake. Jesus went to sleep. A strong storm came, and the disciples were afraid. Jesus spoke, and the lake became calm.",
  );
  assert.deepEqual(LISTENING_PASSAGE.targetWordIds, [
    "a2-boat",
    "a2-lake",
    "a2-sleep",
    "a2-afraid",
    "b1-calm",
  ]);

  for (const id of LISTENING_PASSAGE.targetWordIds) {
    const taughtWord = WORDS.find((word) => word.id === id);
    assert.ok(taughtWord);
    assert.ok(
      LISTENING_PASSAGE.text.toLowerCase().includes(taughtWord.word.toLowerCase()),
    );
  }
  assert.ok(Object.isFrozen(LISTENING_PASSAGE));
  assert.ok(Object.isFrozen(LISTENING_PASSAGE.targetWordIds));
});

test("validators report malformed data without throwing", async () => {
  const {
    LISTENING_PASSAGE,
    WORDS,
    validateCatalog,
    validateListeningPassage,
  } = await loadModules();
  const freshBoat = (): Record<string, unknown> =>
    structuredClone(WORDS[0]) as unknown as Record<string, unknown>;
  const catalogWith = (overrides: Record<string, unknown>): unknown[] => [
    { ...freshBoat(), ...overrides },
  ];
  const phonicsWith = (
    overrides: Record<string, unknown>,
  ): Record<string, unknown> => ({
    ...structuredClone(WORDS[0].phonics),
    ...overrides,
  });

  const catalogCases: ReadonlyArray<{
    name: string;
    input: unknown;
    expected: string;
  }> = [
    {
      name: "non-array catalog",
      input: { word: "boat" },
      expected: "catalog must be an array",
    },
    {
      name: "null entry",
      input: [null],
      expected: "catalog[0] must be an object",
    },
    {
      name: "primitive entry",
      input: ["boat"],
      expected: "catalog[0] must be an object",
    },
    {
      name: "duplicate id",
      input: [freshBoat(), freshBoat()],
      expected: "catalog[1].id must be unique",
    },
    {
      name: "missing id",
      input: catalogWith({ id: "" }),
      expected: "catalog[0].id must be a non-empty string",
    },
    {
      name: "missing word",
      input: catalogWith({ word: "" }),
      expected: "catalog[0].word must be a non-empty string",
    },
    {
      name: "missing meaning",
      input: catalogWith({ meaningZh: "" }),
      expected: "catalog[0].meaningZh must be a non-empty string",
    },
    {
      name: "missing sentence",
      input: catalogWith({ contextSentence: "" }),
      expected: "catalog[0].contextSentence must be a non-empty string",
    },
    {
      name: "missing reference",
      input: catalogWith({ reference: "" }),
      expected: "catalog[0].reference must be a non-empty string",
    },
    {
      name: "bad difficulty",
      input: catalogWith({ difficulty: "a1" }),
      expected: "catalog[0].difficulty must be valid",
    },
    {
      name: "bad level",
      input: catalogWith({ level: "b1" }),
      expected: "catalog[0].level must match difficulty",
    },
    {
      name: "wrong choice count",
      input: catalogWith({ choicesZh: ["船", "房子"] }),
      expected: "catalog[0].choicesZh must contain exactly 3 Chinese choices",
    },
    {
      name: "non-Chinese choice",
      input: catalogWith({ choicesZh: ["船", "house", "山"] }),
      expected: "catalog[0].choicesZh must contain exactly 3 Chinese choices",
    },
    {
      name: "meaning absent from choices",
      input: catalogWith({ choicesZh: ["房子", "山", "海"] }),
      expected: "catalog[0].choicesZh must contain meaningZh exactly once",
    },
    {
      name: "sentence omits word",
      input: catalogWith({ contextSentence: "Jesus rested." }),
      expected: "catalog[0].contextSentence must contain word",
    },
    {
      name: "spellings are not an array",
      input: catalogWith({ acceptedSpellings: "boat" }),
      expected: "catalog[0].acceptedSpellings must be a non-empty string array",
    },
    {
      name: "spellings omit the main word",
      input: catalogWith({ acceptedSpellings: ["boats"] }),
      expected: "catalog[0].acceptedSpellings must include word",
    },
    {
      name: "phonics is null",
      input: catalogWith({ phonics: null }),
      expected: "catalog[0].phonics must be an object",
    },
    {
      name: "pattern omits blank",
      input: catalogWith({ phonics: phonicsWith({ pattern: "boat" }) }),
      expected: "catalog[0].phonics.pattern must contain _",
    },
    {
      name: "answer is empty",
      input: catalogWith({ phonics: phonicsWith({ answer: "" }) }),
      expected: "catalog[0].phonics.answer must be a non-empty string",
    },
    {
      name: "options contain a non-string",
      input: catalogWith({ phonics: phonicsWith({ options: ["oa", 7] }) }),
      expected: "catalog[0].phonics.options must contain at least 2 unique strings",
    },
    {
      name: "options omit answer",
      input: catalogWith({ phonics: phonicsWith({ options: ["oo", "ou"] }) }),
      expected: "catalog[0].phonics.options must include answer",
    },
    {
      name: "options omit distractor",
      input: catalogWith({ phonics: phonicsWith({ options: ["oa", "oa"] }) }),
      expected: "catalog[0].phonics.options must include at least one distractor",
    },
    {
      name: "sound blocks are empty",
      input: catalogWith({ phonics: phonicsWith({ soundBlocks: [] }) }),
      expected: "catalog[0].phonics.soundBlocks must be a non-empty string array",
    },
    {
      name: "sound blocks do not form word",
      input: catalogWith({
        phonics: phonicsWith({ soundBlocks: ["b", "oo", "t"] }),
      }),
      expected: "catalog[0].phonics.soundBlocks must join to word",
    },
    {
      name: "glosses are not an array",
      input: catalogWith({ storyGlosses: null }),
      expected: "catalog[0].storyGlosses must be an array of valid glosses",
    },
    {
      name: "gloss is malformed",
      input: catalogWith({ storyGlosses: [{ term: "", meaningZh: "门徒" }] }),
      expected: "catalog[0].storyGlosses must be an array of valid glosses",
    },
  ];

  for (const { name, input, expected } of catalogCases) {
    let errors: string[] = [];
    assert.doesNotThrow(() => {
      errors = validateCatalog(input);
    }, name);
    assert.ok(
      errors.some((error) => error.includes(expected)),
      `${name}: expected "${expected}" in ${JSON.stringify(errors)}`,
    );
  }

  const validPassage = structuredClone(LISTENING_PASSAGE);
  const passageCases: ReadonlyArray<{
    name: string;
    passage: unknown;
    words: unknown;
    expected: string;
  }> = [
    {
      name: "null passage",
      passage: null,
      words: WORDS,
      expected: "passage must be an object",
    },
    {
      name: "passage missing fields",
      passage: {},
      words: WORDS,
      expected: "passage.id must be a non-empty string",
    },
    {
      name: "targets are not an array",
      passage: { ...validPassage, targetWordIds: "a2-boat" },
      words: WORDS,
      expected: "passage.targetWordIds must be a non-empty array",
    },
    {
      name: "targets are empty",
      passage: { ...validPassage, targetWordIds: [] },
      words: WORDS,
      expected: "passage.targetWordIds must be a non-empty array",
    },
    {
      name: "targets contain duplicates",
      passage: {
        ...validPassage,
        targetWordIds: ["a2-boat", "a2-boat"],
      },
      words: WORDS,
      expected: "passage.targetWordIds must contain unique ids",
    },
    {
      name: "target is unknown",
      passage: { ...validPassage, targetWordIds: ["a2-missing"] },
      words: WORDS,
      expected: "passage.targetWordIds[0] must reference an existing word",
    },
    {
      name: "target word is absent from text",
      passage: {
        ...validPassage,
        text: "Jesus rested.",
        targetWordIds: ["a2-boat"],
      },
      words: WORDS,
      expected: 'passage.text must contain target word "boat"',
    },
    {
      name: "words input is not an array",
      passage: validPassage,
      words: null,
      expected: "words must be a valid catalog array",
    },
    {
      name: "words input contains malformed entries",
      passage: validPassage,
      words: [null],
      expected: "words must be a valid catalog array",
    },
  ];

  for (const { name, passage, words, expected } of passageCases) {
    let errors: string[] = [];
    assert.doesNotThrow(() => {
      errors = validateListeningPassage(passage, words);
    }, name);
    assert.ok(
      errors.some((error) => error.includes(expected)),
      `${name}: expected "${expected}" in ${JSON.stringify(errors)}`,
    );
  }
});
