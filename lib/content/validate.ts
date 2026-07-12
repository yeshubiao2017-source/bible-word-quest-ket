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

function hasOwn(value: object, key: PropertyKey): boolean {
  return Object.prototype.hasOwnProperty.call(value, key);
}

function isDenseArray(value: unknown): value is unknown[] {
  if (!Array.isArray(value)) {
    return false;
  }
  for (let index = 0; index < value.length; index += 1) {
    if (!hasOwn(value, index)) {
      return false;
    }
  }
  return true;
}

function isNonEmptyStringArray(value: unknown): value is string[] {
  if (!isDenseArray(value) || value.length === 0) {
    return false;
  }
  for (let index = 0; index < value.length; index += 1) {
    if (!isNonEmptyString(value[index])) {
      return false;
    }
  }
  return true;
}

function containsString(values: readonly string[], expected: string): boolean {
  for (let index = 0; index < values.length; index += 1) {
    if (values[index] === expected) {
      return true;
    }
  }
  return false;
}

function escapeRegularExpression(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function containsWholeAsciiWord(text: string, word: string): boolean {
  const escapedWord = escapeRegularExpression(word);
  const expression = new RegExp(
    `(^|[^A-Za-z])${escapedWord}($|[^A-Za-z])`,
    "i",
  );
  return expression.test(text);
}

function inspectCatalog(input: unknown): string[] {
  const errors: string[] = [];
  if (!Array.isArray(input)) {
    return ["catalog must be an array"];
  }
  if (hasOwn(input, "forEach")) {
    return ["catalog could not be inspected"];
  }

  const seenIds = new Set<string>();
  const catalogIsDense = isDenseArray(input);

  for (let index = 0; index < input.length; index += 1) {
    const path = `catalog[${index}]`;
    if (!catalogIsDense && !hasOwn(input, index)) {
      errors.push(`${path} must be an object`);
      continue;
    }

    const candidate = input[index];
    if (!isRecord(candidate)) {
      errors.push(`${path} must be an object`);
      continue;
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
    const denseChoices = isDenseArray(choicesZh) ? choicesZh : null;
    let hasThreeChineseChoices =
      denseChoices !== null && denseChoices.length === 3;
    if (hasThreeChineseChoices && denseChoices !== null) {
      for (let choiceIndex = 0; choiceIndex < denseChoices.length; choiceIndex += 1) {
        if (!isChineseChoice(denseChoices[choiceIndex])) {
          hasThreeChineseChoices = false;
          break;
        }
      }
    }
    if (!hasThreeChineseChoices) {
      errors.push(`${path}.choicesZh must contain exactly 3 Chinese choices`);
    }

    if (denseChoices !== null && denseChoices.length === 3) {
      const uniqueChoices = new Set<unknown>();
      for (let choiceIndex = 0; choiceIndex < denseChoices.length; choiceIndex += 1) {
        uniqueChoices.add(denseChoices[choiceIndex]);
      }
      if (uniqueChoices.size !== 3) {
        errors.push(`${path}.choicesZh must contain 3 unique choices`);
      }
    }

    if (denseChoices !== null && isNonEmptyString(meaningZh)) {
      let matchingMeanings = 0;
      for (let choiceIndex = 0; choiceIndex < denseChoices.length; choiceIndex += 1) {
        if (denseChoices[choiceIndex] === meaningZh) {
          matchingMeanings += 1;
        }
      }
      if (matchingMeanings !== 1) {
        errors.push(`${path}.choicesZh must contain meaningZh exactly once`);
      }
    }

    if (
      isNonEmptyString(word) &&
      isNonEmptyString(contextSentence) &&
      !containsWholeAsciiWord(contextSentence, word)
    ) {
      errors.push(`${path}.contextSentence must contain word`);
    }

    const { acceptedSpellings } = candidate;
    if (!isNonEmptyStringArray(acceptedSpellings)) {
      errors.push(`${path}.acceptedSpellings must be a non-empty string array`);
    } else if (
      isNonEmptyString(word) &&
      !containsString(acceptedSpellings, word)
    ) {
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

      const optionsAreStrings = isNonEmptyStringArray(options);
      let optionsAreUnique = false;
      if (optionsAreStrings) {
        const uniqueOptions = new Set<string>();
        for (let optionIndex = 0; optionIndex < options.length; optionIndex += 1) {
          uniqueOptions.add(options[optionIndex]);
        }
        optionsAreUnique = uniqueOptions.size === options.length;
      }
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
        let hasAnswer = false;
        let hasDistractor = false;
        for (let optionIndex = 0; optionIndex < options.length; optionIndex += 1) {
          if (options[optionIndex] === answer) {
            hasAnswer = true;
          } else {
            hasDistractor = true;
          }
        }
        if (!hasAnswer) {
          errors.push(`${path}.phonics.options must include answer`);
        }
        if (!hasDistractor) {
          errors.push(
            `${path}.phonics.options must include at least one distractor`,
          );
        }
      }

      if (!isNonEmptyStringArray(soundBlocks)) {
        errors.push(
          `${path}.phonics.soundBlocks must be a non-empty string array`,
        );
      } else if (isNonEmptyString(word)) {
        let joinedSoundBlocks = "";
        for (
          let blockIndex = 0;
          blockIndex < soundBlocks.length;
          blockIndex += 1
        ) {
          joinedSoundBlocks += soundBlocks[blockIndex];
        }
        if (joinedSoundBlocks !== word) {
          errors.push(`${path}.phonics.soundBlocks must join to word`);
        }
      }
    }

    const { storyGlosses } = candidate;
    const denseGlosses = isDenseArray(storyGlosses) ? storyGlosses : null;
    let glossesAreValid = denseGlosses !== null;
    if (denseGlosses !== null) {
      for (let glossIndex = 0; glossIndex < denseGlosses.length; glossIndex += 1) {
        const gloss = denseGlosses[glossIndex];
        if (
          !isRecord(gloss) ||
          !isNonEmptyString(gloss.term) ||
          !isNonEmptyString(gloss.meaningZh)
        ) {
          glossesAreValid = false;
          break;
        }
      }
    }
    if (!glossesAreValid) {
      errors.push(`${path}.storyGlosses must be an array of valid glosses`);
    }
  }

  return errors;
}

export function validateCatalog(input: unknown): string[] {
  try {
    return inspectCatalog(input);
  } catch {
    return ["catalog could not be inspected"];
  }
}

type IndexedTarget = Readonly<{
  id: string;
  index: number;
}>;

function inspectListeningPassage(passage: unknown, words: unknown): string[] {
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

  const indexedTargets: IndexedTarget[] = [];
  if (targetsAreUsable) {
    const targetsAreDense = isDenseArray(targetWordIds);
    for (let index = 0; index < targetWordIds.length; index += 1) {
      if (!targetsAreDense && !hasOwn(targetWordIds, index)) {
        errors.push(
          `passage.targetWordIds[${index}] must be a non-empty string`,
        );
        continue;
      }
      const targetId = targetWordIds[index];
      if (!isNonEmptyString(targetId)) {
        errors.push(
          `passage.targetWordIds[${index}] must be a non-empty string`,
        );
      } else {
        indexedTargets.push({ id: targetId, index });
      }
    }

    const seenTargetIds = new Set<string>();
    let hasDuplicateTarget = false;
    for (let index = 0; index < indexedTargets.length; index += 1) {
      const targetId = indexedTargets[index].id;
      if (seenTargetIds.has(targetId)) {
        hasDuplicateTarget = true;
      } else {
        seenTargetIds.add(targetId);
      }
    }
    if (hasDuplicateTarget) {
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
    for (let index = 0; index < words.length; index += 1) {
      const candidate = words[index];
      if (
        isRecord(candidate) &&
        isNonEmptyString(candidate.id) &&
        isNonEmptyString(candidate.word)
      ) {
        wordsById.set(candidate.id, candidate.word);
      }
    }

    const inspectedTargetIds = new Set<string>();
    const reportedMissingWordErrors = new Set<string>();
    for (let index = 0; index < indexedTargets.length; index += 1) {
      const target = indexedTargets[index];
      if (inspectedTargetIds.has(target.id)) {
        continue;
      }
      inspectedTargetIds.add(target.id);

      const targetWord = wordsById.get(target.id);
      if (targetWord === undefined) {
        errors.push(
          `passage.targetWordIds[${target.index}] must reference an existing word`,
        );
      } else if (
        isNonEmptyString(text) &&
        !containsWholeAsciiWord(text, targetWord)
      ) {
        const missingWordError =
          `passage.text must contain target word "${targetWord}"`;
        if (!reportedMissingWordErrors.has(missingWordError)) {
          reportedMissingWordErrors.add(missingWordError);
          errors.push(missingWordError);
        }
      }
    }
  }

  return errors;
}

export function validateListeningPassage(
  passage: unknown,
  words: unknown,
): string[] {
  try {
    return inspectListeningPassage(passage, words);
  } catch {
    return ["passage could not be inspected"];
  }
}
