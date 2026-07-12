const DIFFICULTIES = new Set([
  "a2-easy",
  "a2-standard",
  "b1-challenge",
]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function isDifficulty(value: unknown): value is string {
  return typeof value === "string" && DIFFICULTIES.has(value);
}

function isChineseChoice(value: unknown): value is string {
  return isNonEmptyString(value) && /\p{Script=Han}/u.test(value);
}

function isNonEmptyStringArray(value: unknown): value is string[] {
  return (
    Array.isArray(value) &&
    value.length > 0 &&
    value.every(isNonEmptyString)
  );
}

export function validateCatalog(input: unknown): string[] {
  const errors: string[] = [];
  if (!Array.isArray(input)) {
    return ["catalog must be an array"];
  }

  const seenIds = new Set<string>();

  input.forEach((candidate, index) => {
    const path = `catalog[${index}]`;
    if (!isRecord(candidate)) {
      errors.push(`${path} must be an object`);
      return;
    }

    const { id, word, meaningZh, contextSentence, reference } = candidate;

    if (!isNonEmptyString(id)) {
      errors.push(`${path}.id must be a non-empty string`);
    } else if (seenIds.has(id)) {
      errors.push(`${path}.id must be unique`);
    } else {
      seenIds.add(id);
    }

    if (!isNonEmptyString(word)) {
      errors.push(`${path}.word must be a non-empty string`);
    }
    if (!isNonEmptyString(meaningZh)) {
      errors.push(`${path}.meaningZh must be a non-empty string`);
    }
    if (!isNonEmptyString(contextSentence)) {
      errors.push(`${path}.contextSentence must be a non-empty string`);
    }
    if (!isNonEmptyString(reference)) {
      errors.push(`${path}.reference must be a non-empty string`);
    }

    const { difficulty, level } = candidate;
    if (!isDifficulty(difficulty)) {
      errors.push(`${path}.difficulty must be valid`);
    }
    if (level !== "a2" && level !== "b1") {
      errors.push(`${path}.level must be valid`);
    }
    if (isDifficulty(difficulty)) {
      const expectedLevel = difficulty === "b1-challenge" ? "b1" : "a2";
      if (level !== expectedLevel) {
        errors.push(`${path}.level must match difficulty`);
      }
    }

    const { choicesZh } = candidate;
    const hasThreeChineseChoices =
      Array.isArray(choicesZh) &&
      choicesZh.length === 3 &&
      choicesZh.every(isChineseChoice);
    if (!hasThreeChineseChoices) {
      errors.push(`${path}.choicesZh must contain exactly 3 Chinese choices`);
    }
    if (Array.isArray(choicesZh) && isNonEmptyString(meaningZh)) {
      const matchingMeanings = choicesZh.filter(
        (choice) => choice === meaningZh,
      ).length;
      if (matchingMeanings !== 1) {
        errors.push(`${path}.choicesZh must contain meaningZh exactly once`);
      }
    }

    if (
      isNonEmptyString(word) &&
      isNonEmptyString(contextSentence) &&
      !contextSentence.toLowerCase().includes(word.toLowerCase())
    ) {
      errors.push(`${path}.contextSentence must contain word`);
    }

    const { acceptedSpellings } = candidate;
    if (!isNonEmptyStringArray(acceptedSpellings)) {
      errors.push(`${path}.acceptedSpellings must be a non-empty string array`);
    } else if (isNonEmptyString(word) && !acceptedSpellings.includes(word)) {
      errors.push(`${path}.acceptedSpellings must include word`);
    }

    const { phonics } = candidate;
    if (!isRecord(phonics)) {
      errors.push(`${path}.phonics must be an object`);
    } else {
      const { pattern, answer, options, soundBlocks } = phonics;
      if (!isNonEmptyString(pattern) || !pattern.includes("_")) {
        errors.push(`${path}.phonics.pattern must contain _`);
      }
      if (!isNonEmptyString(answer)) {
        errors.push(`${path}.phonics.answer must be a non-empty string`);
      }

      const optionsAreStrings =
        Array.isArray(options) && options.every(isNonEmptyString);
      const optionsAreUnique =
        optionsAreStrings && new Set(options).size === options.length;
      if (
        !optionsAreStrings ||
        options.length < 2 ||
        !optionsAreUnique
      ) {
        errors.push(
          `${path}.phonics.options must contain at least 2 unique strings`,
        );
      }
      if (optionsAreStrings && isNonEmptyString(answer)) {
        if (!options.includes(answer)) {
          errors.push(`${path}.phonics.options must include answer`);
        }
        if (!options.some((option) => option !== answer)) {
          errors.push(
            `${path}.phonics.options must include at least one distractor`,
          );
        }
      }

      if (!isNonEmptyStringArray(soundBlocks)) {
        errors.push(
          `${path}.phonics.soundBlocks must be a non-empty string array`,
        );
      } else if (
        isNonEmptyString(word) &&
        soundBlocks.join("") !== word
      ) {
        errors.push(`${path}.phonics.soundBlocks must join to word`);
      }
    }

    const { storyGlosses } = candidate;
    const glossesAreValid =
      Array.isArray(storyGlosses) &&
      storyGlosses.every(
        (gloss) =>
          isRecord(gloss) &&
          isNonEmptyString(gloss.term) &&
          isNonEmptyString(gloss.meaningZh),
      );
    if (!glossesAreValid) {
      errors.push(`${path}.storyGlosses must be an array of valid glosses`);
    }
  });

  return errors;
}

export function validateListeningPassage(
  passage: unknown,
  words: unknown,
): string[] {
  if (!isRecord(passage)) {
    return ["passage must be an object"];
  }

  const errors: string[] = [];
  const { id, title, text, reference, targetWordIds } = passage;

  if (!isNonEmptyString(id)) {
    errors.push("passage.id must be a non-empty string");
  }
  if (!isNonEmptyString(title)) {
    errors.push("passage.title must be a non-empty string");
  }
  if (!isNonEmptyString(text)) {
    errors.push("passage.text must be a non-empty string");
  }
  if (!isNonEmptyString(reference)) {
    errors.push("passage.reference must be a non-empty string");
  }

  const targetsAreUsable =
    Array.isArray(targetWordIds) && targetWordIds.length > 0;
  if (!targetsAreUsable) {
    errors.push("passage.targetWordIds must be a non-empty array");
  }

  const validTargetIds: string[] = [];
  if (targetsAreUsable) {
    targetWordIds.forEach((targetId, index) => {
      if (!isNonEmptyString(targetId)) {
        errors.push(
          `passage.targetWordIds[${index}] must be a non-empty string`,
        );
      } else {
        validTargetIds.push(targetId);
      }
    });
    if (new Set(validTargetIds).size !== validTargetIds.length) {
      errors.push("passage.targetWordIds must contain unique ids");
    }
  }

  const catalogErrors = validateCatalog(words);
  const wordsAreUsable = Array.isArray(words) && catalogErrors.length === 0;
  if (!wordsAreUsable) {
    errors.push("words must be a valid catalog array");
  }

  if (wordsAreUsable) {
    const wordsById = new Map<string, string>();
    words.forEach((candidate) => {
      if (
        isRecord(candidate) &&
        isNonEmptyString(candidate.id) &&
        isNonEmptyString(candidate.word)
      ) {
        wordsById.set(candidate.id, candidate.word);
      }
    });

    validTargetIds.forEach((targetId, index) => {
      const targetWord = wordsById.get(targetId);
      if (targetWord === undefined) {
        errors.push(
          `passage.targetWordIds[${index}] must reference an existing word`,
        );
      } else if (
        isNonEmptyString(text) &&
        !text.toLowerCase().includes(targetWord.toLowerCase())
      ) {
        errors.push(`passage.text must contain target word "${targetWord}"`);
      }
    });
  }

  return errors;
}
