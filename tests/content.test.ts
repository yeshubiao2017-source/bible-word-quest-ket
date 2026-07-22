import assert from "node:assert/strict";
import test from "node:test";

const loadModules = async () => {
  const content = await import("../lib/content/words");
  const levels = await import("../lib/content/levels");
  const validators = await import("../lib/content/validate");
  return { ...content, ...levels, ...validators };
};

test("catalog has forty-nine levels, 1727 questions, 1722 cards, and four choices", async () => {
  const { LEVELS, WORDS, validateCatalog, validateLevels } =
    await loadModules();

  assert.deepEqual(validateCatalog(WORDS), []);
  assert.deepEqual(validateLevels(LEVELS, WORDS), []);
  assert.equal(LEVELS.length, 49);
  assert.equal(WORDS.length, 1727);
  assert.equal(new Set(WORDS.map((word) => word.id)).size, 1727);
  assert.equal(new Set(WORDS.map((word) => word.cardId)).size, 1722);
  assert.deepEqual(
    LEVELS.map((level) => level.wordIds.length),
    [
      ...Array<number>(10).fill(25),
      ...Array<number>(10).fill(30),
      ...Array<number>(10).fill(35),
      ...Array<number>(10).fill(40),
      ...Array<number>(8).fill(50),
      22,
    ],
  );

  assert.ok(Object.isFrozen(WORDS));
  assert.ok(Object.isFrozen(LEVELS));
  for (const word of WORDS) {
    assert.match(word.cardId, /^a2-/);
    assert.ok(
      word.contextKind === "bible-story" ||
      word.contextKind === "christian-life" ||
      word.contextKind === "faith-life",
    );
    assert.equal(word.choicesZh.length, 4);
    assert.equal(new Set(word.choicesZh).size, 4);
    assert.equal(
      word.choicesZh.filter((choice) => choice === word.meaningZh).length,
      1,
    );
    assert.ok(word.contextSentence.toLowerCase().includes(word.word.toLowerCase()));
    assert.ok(Object.isFrozen(word));
    assert.ok(Object.isFrozen(word.choicesZh));
    assert.ok(Object.isFrozen(word.storyGlosses));
    assert.ok(word.storyGlosses.every((gloss) => Object.isFrozen(gloss)));
    assert.ok(Object.isFrozen(word.acceptedSpellings));
    if (word.phonics !== null) {
      assert.ok(Object.isFrozen(word.phonics));
      assert.ok(Object.isFrozen(word.phonics.options));
      assert.ok(Object.isFrozen(word.phonics.soundBlocks));
    }
  }
});

test("levels 11 to 20 use authored life contexts instead of definition templates", async () => {
  const { WORDS } = await loadModules();
  const targetWords = WORDS.filter(
    ({ levelId }) => levelId >= 11 && levelId <= 20,
  );
  const definitionTemplate = /^(?:In a family story|Mia used “)/;

  assert.equal(targetWords.length, 301);
  assert.deepEqual(
    targetWords.filter(({ contextSentence }) => definitionTemplate.test(contextSentence)),
    [],
  );
});

test("levels 21 to 30 use authored life contexts instead of definition templates", async () => {
  const { WORDS } = await loadModules();
  const targetWords = WORDS.filter(
    ({ levelId }) => levelId >= 21 && levelId <= 30,
  );
  const definitionTemplate = /^(?:In a family story|Mia used “)/;

  assert.equal(targetWords.length, 354);
  assert.deepEqual(
    targetWords.filter(({ contextSentence }) => definitionTemplate.test(contextSentence)),
    [],
  );
});

test("levels 31 to 40 use authored life contexts instead of definition templates", async () => {
  const { WORDS } = await loadModules();
  const targetWords = WORDS.filter(
    ({ levelId }) => levelId >= 31 && levelId <= 40,
  );
  const definitionTemplate = /^(?:In a family story|Mia used “)/;

  assert.equal(targetWords.length, 400);
  assert.deepEqual(
    targetWords.filter(({ contextSentence }) => definitionTemplate.test(contextSentence)),
    [],
  );
});

test("levels 41 to 49 use authored life contexts instead of definition templates", async () => {
  const { WORDS } = await loadModules();
  const targetWords = WORDS.filter(
    ({ levelId }) => levelId >= 41 && levelId <= 49,
  );
  const definitionTemplate = /^(?:In a family story|Mia used “)/;

  assert.equal(targetWords.length, 422);
  assert.deepEqual(
    targetWords.filter(({ contextSentence }) => definitionTemplate.test(contextSentence)),
    [],
  );
  assert.equal(
    WORDS.filter(({ contextSentence }) => definitionTemplate.test(contextSentence)).length,
    0,
  );
});

test("choice builder fills three unique distractors across variable level sizes", async () => {
  const { buildMeaningChoices } = await loadModules();
  const level = Object.freeze([
    Object.freeze({ meaningZh: "船" }),
    Object.freeze({ meaningZh: "山" }),
    Object.freeze({ meaningZh: "山" }),
    Object.freeze({ meaningZh: "湖" }),
  ]);
  const catalog = Object.freeze([
    ...level,
    Object.freeze({ meaningZh: "房子" }),
  ]);

  assert.deepEqual(buildMeaningChoices(level[0]!, level, catalog), [
    "船",
    "山",
    "湖",
    "房子",
  ]);
  assert.throws(
    () => buildMeaningChoices(level[0]!, level, level),
    /INSUFFICIENT_MEANING_CHOICES:船/,
  );
});

test("boat exposes the approved vowel-choice exercise", async () => {
  const { WORDS } = await loadModules();
  const boat = WORDS.find(({ id }) => id === "a2-boat");

  assert.ok(boat);
  assert.ok(boat.phonics);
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
    "Jesus and his disciples were in a boat on the lake. Jesus went to sleep. A strong storm came, and the disciples were afraid. Jesus spoke, and the lake became quiet.",
  );
  assert.deepEqual(LISTENING_PASSAGE.targetWordIds, [
    "a2-boat",
    "a2-lake",
    "a2-sleep",
    "a2-afraid",
    "a2-quiet",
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
  const freshBoat = (): Record<string, unknown> => {
    const boat = WORDS.find(({ id }) => id === "a2-boat");
    assert.ok(boat);
    return structuredClone(boat) as unknown as Record<string, unknown>;
  };
  const phonicsBoat = WORDS.find(({ id }) => id === "a2-boat");
  assert.ok(phonicsBoat);
  assert.ok(phonicsBoat.phonics);
  const catalogWith = (overrides: Record<string, unknown>): unknown[] => [
    { ...freshBoat(), ...overrides },
  ];
  const phonicsWith = (
    overrides: Record<string, unknown>,
  ): Record<string, unknown> => ({
    ...structuredClone(phonicsBoat.phonics),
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
      name: "missing card id",
      input: catalogWith({ cardId: "" }),
      expected: "catalog[0].cardId must be a non-empty string",
    },
    {
      name: "bad context kind",
      input: catalogWith({ contextKind: "quotation" }),
      expected: "catalog[0].contextKind must be valid",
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
      name: "bad level id",
      input: catalogWith({ levelId: 50 }),
      expected: "catalog[0].levelId must be an integer from 1 to 49",
    },
    {
      name: "wrong choice count",
      input: catalogWith({ choicesZh: ["船", "房子"] }),
      expected: "catalog[0].choicesZh must contain exactly 4 Chinese choices",
    },
    {
      name: "non-Chinese choice",
      input: catalogWith({ choicesZh: ["船", "house", "山", "湖"] }),
      expected: "catalog[0].choicesZh must contain exactly 4 Chinese choices",
    },
    {
      name: "meaning absent from choices",
      input: catalogWith({ choicesZh: ["房子", "山", "海", "湖"] }),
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
      name: "phonics is a string",
      input: catalogWith({ phonics: "boat" }),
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
    {
      name: "gloss term absent from context",
      input: catalogWith({
        storyGlosses: [{ term: "apostles", meaningZh: "使徒" }],
      }),
      expected: "catalog[0].storyGlosses[0].term must occur in contextSentence",
    },
    {
      name: "gloss repeats target word",
      input: catalogWith({
        storyGlosses: [{ term: "boat", meaningZh: "船" }],
      }),
      expected: "catalog[0].storyGlosses[0].term must not equal word",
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
      passage: { ...validPassage, targetWordIds: ["a2-not-in-catalog"] },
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

  const reviewFailures: string[] = [];
  const sparseArray = (
    length: number,
    entries: ReadonlyArray<readonly [number, unknown]>,
  ): unknown[] => {
    const result: unknown[] = [];
    result.length = length;
    for (const [index, value] of entries) {
      result[index] = value;
    }
    return result;
  };
  const expectCatalogError = (
    name: string,
    input: unknown,
    expected: string,
  ): void => {
    let errors: string[];
    try {
      errors = validateCatalog(input);
    } catch (error) {
      reviewFailures.push(`${name}: threw ${String(error)}`);
      return;
    }
    if (!errors.some((error) => error.includes(expected))) {
      reviewFailures.push(
        `${name}: expected "${expected}" in ${JSON.stringify(errors)}`,
      );
    }
  };
  const expectPassageError = (
    name: string,
    passage: unknown,
    words: unknown,
    expected: string,
  ): string[] => {
    let errors: string[];
    try {
      errors = validateListeningPassage(passage, words);
    } catch (error) {
      reviewFailures.push(`${name}: threw ${String(error)}`);
      return [];
    }
    if (!errors.some((error) => error.includes(expected))) {
      reviewFailures.push(
        `${name}: expected "${expected}" in ${JSON.stringify(errors)}`,
      );
    }
    return errors;
  };

  expectCatalogError(
    "sparse catalog",
    sparseArray(1, []),
    "catalog[0] must be an object",
  );
  expectCatalogError(
    "sparse choices",
    catalogWith({
      choicesZh: sparseArray(4, [
        [0, "船"],
        [2, "山"],
        [3, "湖"],
      ]),
    }),
    "catalog[0].choicesZh must contain exactly 4 Chinese choices",
  );
  expectCatalogError(
    "sparse spellings",
    catalogWith({ acceptedSpellings: sparseArray(1, []) }),
    "catalog[0].acceptedSpellings must be a non-empty string array",
  );
  expectCatalogError(
    "sparse phonics options",
    catalogWith({
      phonics: phonicsWith({
        options: sparseArray(2, [[0, "oa"]]),
      }),
    }),
    "catalog[0].phonics.options must contain at least 2 unique strings",
  );
  expectCatalogError(
    "sparse sound blocks",
    catalogWith({
      phonics: phonicsWith({
        soundBlocks: sparseArray(3, [
          [0, "b"],
          [2, "t"],
        ]),
      }),
    }),
    "catalog[0].phonics.soundBlocks must be a non-empty string array",
  );
  expectCatalogError(
    "sparse glosses",
    catalogWith({ storyGlosses: sparseArray(1, []) }),
    "catalog[0].storyGlosses must be an array of valid glosses",
  );
  expectPassageError(
    "sparse targets",
    {
      ...validPassage,
      targetWordIds: sparseArray(2, [[1, "a2-boat"]]),
    },
    WORDS,
    "passage.targetWordIds[0] must be a non-empty string",
  );

  expectCatalogError(
    "duplicate choices",
    catalogWith({ choicesZh: ["船", "房子", "房子", "湖"] }),
    "catalog[0].choicesZh must contain 4 unique choices",
  );

  const throwingEntry = freshBoat();
  Object.defineProperty(throwingEntry, "word", {
    enumerable: true,
    get() {
      throw new Error("hostile word getter");
    },
  });
  expectCatalogError(
    "throwing entry getter",
    [throwingEntry],
    "catalog could not be inspected",
  );

  const nullForEachCatalog = [freshBoat()];
  Object.defineProperty(nullForEachCatalog, "forEach", { value: null });
  expectCatalogError(
    "catalog with shadowed forEach",
    nullForEachCatalog,
    "catalog could not be inspected",
  );

  const throwingCatalog = sparseArray(1, []);
  Object.defineProperty(throwingCatalog, 0, {
    get() {
      throw new Error("hostile catalog index getter");
    },
  });
  expectCatalogError(
    "throwing catalog index getter",
    throwingCatalog,
    "catalog could not be inspected",
  );

  const throwingPassage = structuredClone(validPassage) as unknown as Record<
    string,
    unknown
  >;
  Object.defineProperty(throwingPassage, "text", {
    enumerable: true,
    get() {
      throw new Error("hostile passage getter");
    },
  });
  expectPassageError(
    "throwing passage getter",
    throwingPassage,
    WORDS,
    "passage could not be inspected",
  );

  const throwingTargets = sparseArray(1, []);
  Object.defineProperty(throwingTargets, 0, {
    get() {
      throw new Error("hostile target getter");
    },
  });
  expectPassageError(
    "throwing target getter",
    { ...validPassage, targetWordIds: throwingTargets },
    WORDS,
    "passage could not be inspected",
  );

  const indexedErrors = expectPassageError(
    "target errors preserve original index",
    { ...validPassage, targetWordIds: [null, "a2-not-in-catalog"] },
    WORDS,
    "passage.targetWordIds[1] must reference an existing word",
  );
  if (
    indexedErrors.includes(
      "passage.targetWordIds[0] must reference an existing word",
    )
  ) {
    reviewFailures.push("target errors preserve original index: used index 0");
  }

  const duplicateTargetErrors = expectPassageError(
    "duplicate target text error is deduplicated",
    {
      ...validPassage,
      text: "Jesus rested.",
      targetWordIds: ["a2-boat", "a2-boat"],
    },
    WORDS,
    "passage.targetWordIds must contain unique ids",
  );
  const duplicateTextErrors = duplicateTargetErrors.filter(
    (error) => error === 'passage.text must contain target word "boat"',
  ).length;
  if (duplicateTextErrors !== 1) {
    reviewFailures.push(
      `duplicate target text error is deduplicated: expected 1, got ${duplicateTextErrors}`,
    );
  }

  const boatOne = { ...freshBoat(), id: "boat-one" };
  const boatTwo = { ...freshBoat(), id: "boat-two" };
  const sharedWordErrors = expectPassageError(
    "different target ids sharing a missing word are deduplicated",
    {
      ...validPassage,
      text: "Jesus rested.",
      targetWordIds: ["boat-one", "boat-two"],
    },
    [boatOne, boatTwo],
    'passage.text must contain target word "boat"',
  );
  const sharedWordTextErrors = sharedWordErrors.filter(
    (error) => error === 'passage.text must contain target word "boat"',
  ).length;
  if (sharedWordTextErrors !== 1) {
    reviewFailures.push(
      `different target ids sharing a missing word are deduplicated: expected 1, got ${sharedWordTextErrors}`,
    );
  }

  const quietWord = WORDS.find((word) => word.id === "a2-quiet");
  assert.ok(quietWord);
  const quietEntry = structuredClone(quietWord);
  expectCatalogError(
    "catalog requires whole-word match",
    [{ ...quietEntry, contextSentence: "The lake was still." }],
    "catalog[0].contextSentence must contain word",
  );
  expectPassageError(
    "passage requires whole-word match",
    {
      ...validPassage,
      text: "The lake was still.",
      targetWordIds: ["a2-quiet"],
    },
    WORDS,
    'passage.text must contain target word "quiet"',
  );

  assert.deepEqual(reviewFailures, []);
});
