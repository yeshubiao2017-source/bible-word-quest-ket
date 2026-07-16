export type SelectionRow = Readonly<{
  gameWordId: string;
  headwordDisplay: string;
  posRaw: string;
  sourceStableId: string;
  sourcePage: number;
  levelId: number;
  placementRepresentative: boolean;
  reviewStatus: "reviewed";
}>;

const SELECTION_KEYS = Object.freeze([
  "gameWordId",
  "headwordDisplay",
  "posRaw",
  "sourceStableId",
  "sourcePage",
  "levelId",
  "placementRepresentative",
  "reviewStatus",
] as const);

type SelectionKey = (typeof SELECTION_KEYS)[number];

function isPlainObject(value: unknown): value is Record<PropertyKey, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

function readDataFields(
  value: Record<PropertyKey, unknown>,
  index: number,
): Readonly<Record<SelectionKey, unknown>> {
  const ownKeys = Reflect.ownKeys(value);
  const hasExactKeys =
    ownKeys.length === SELECTION_KEYS.length &&
    ownKeys.every(
      (key) => typeof key === "string" && SELECTION_KEYS.includes(key as SelectionKey),
    );
  if (!hasExactKeys) {
    throw new Error(
      `selection[${index}] must contain exactly ${SELECTION_KEYS.join(", ")}`,
    );
  }

  const fields = {} as Record<SelectionKey, unknown>;
  for (const key of SELECTION_KEYS) {
    const descriptor = Object.getOwnPropertyDescriptor(value, key);
    if (!descriptor || !("value" in descriptor) || !descriptor.enumerable) {
      throw new Error(`selection[${index}].${key} must be a data field`);
    }
    fields[key] = descriptor.value;
  }
  return fields;
}

function nonEmptyString(
  value: unknown,
  index: number,
  key: SelectionKey,
): string {
  if (typeof value !== "string" || value.trim().length === 0) {
    throw new Error(`selection[${index}].${key} must be a non-empty string`);
  }
  return value;
}

function parseRow(value: unknown, index: number): SelectionRow {
  if (!isPlainObject(value)) {
    throw new Error(`selection[${index}] must be a plain object`);
  }
  const fields = readDataFields(value, index);
  const gameWordId = nonEmptyString(fields.gameWordId, index, "gameWordId");
  const headwordDisplay = nonEmptyString(
    fields.headwordDisplay,
    index,
    "headwordDisplay",
  );
  const posRaw = nonEmptyString(fields.posRaw, index, "posRaw");
  const sourceStableId = nonEmptyString(
    fields.sourceStableId,
    index,
    "sourceStableId",
  );

  if (!/^a2-[a-z0-9]+(?:-[a-z0-9]+)*$/.test(gameWordId)) {
    throw new Error(`selection[${index}].gameWordId must use the a2- slug format`);
  }
  if (
    !/^\S(?:.*\S)?::\S(?:.*\S)?$/.test(sourceStableId) ||
    sourceStableId.includes("--")
  ) {
    throw new Error(
      `selection[${index}].sourceStableId must use the official :: format`,
    );
  }
  if (
    !Number.isInteger(fields.sourcePage) ||
    (fields.sourcePage as number) < 4 ||
    (fields.sourcePage as number) > 23
  ) {
    throw new Error(`selection[${index}].sourcePage must be an integer from 4 to 23`);
  }
  if (
    !Number.isInteger(fields.levelId) ||
    (fields.levelId as number) < 1 ||
    (fields.levelId as number) > 10
  ) {
    throw new Error(`selection[${index}].levelId must be an integer from 1 to 10`);
  }
  if (typeof fields.placementRepresentative !== "boolean") {
    throw new Error(
      `selection[${index}].placementRepresentative must be a boolean`,
    );
  }
  if (fields.reviewStatus !== "reviewed") {
    throw new Error(`selection[${index}].reviewStatus must equal reviewed`);
  }

  return Object.freeze({
    gameWordId,
    headwordDisplay,
    posRaw,
    sourceStableId,
    sourcePage: fields.sourcePage as number,
    levelId: fields.levelId as number,
    placementRepresentative: fields.placementRepresentative,
    reviewStatus: fields.reviewStatus,
  });
}

export function parseSelection(value: unknown): readonly SelectionRow[] {
  if (!Array.isArray(value)) throw new Error("selection must be an array");
  return Object.freeze(value.map(parseRow));
}

export type FullSelectionRow = Readonly<{
  gameCardId: string;
  gameQuestionId: string;
  headwordDisplay: string;
  spokenWord: string;
  acceptedSpellings: readonly string[];
  posRaw: string;
  sourceStableId: string;
  sourcePage: number;
  levelId: number;
  bandId: number;
  placementRepresentative: boolean;
  reviewStatus: "reviewed";
}>;

const FULL_SELECTION_KEYS = Object.freeze([
  "gameCardId",
  "gameQuestionId",
  "headwordDisplay",
  "spokenWord",
  "acceptedSpellings",
  "posRaw",
  "sourceStableId",
  "sourcePage",
  "levelId",
  "bandId",
  "placementRepresentative",
  "reviewStatus",
] as const);

type FullSelectionKey = (typeof FULL_SELECTION_KEYS)[number];

function readFullDataFields(
  value: Record<PropertyKey, unknown>,
  index: number,
): Readonly<Record<FullSelectionKey, unknown>> {
  const ownKeys = Reflect.ownKeys(value);
  const hasExactKeys =
    ownKeys.length === FULL_SELECTION_KEYS.length &&
    ownKeys.every(
      (key) =>
        typeof key === "string" &&
        FULL_SELECTION_KEYS.includes(key as FullSelectionKey),
    );
  if (!hasExactKeys) {
    throw new Error(
      `fullSelection[${index}] must contain exactly ${FULL_SELECTION_KEYS.join(", ")}`,
    );
  }

  const fields = {} as Record<FullSelectionKey, unknown>;
  for (const key of FULL_SELECTION_KEYS) {
    const descriptor = Object.getOwnPropertyDescriptor(value, key);
    if (!descriptor || !("value" in descriptor) || !descriptor.enumerable) {
      throw new Error(`fullSelection[${index}].${key} must be a data field`);
    }
    fields[key] = descriptor.value;
  }
  return fields;
}

function canonicalString(
  value: unknown,
  index: number,
  key: FullSelectionKey,
): string {
  if (
    typeof value !== "string" ||
    value.length === 0 ||
    value !== value.trim()
  ) {
    throw new Error(
      `fullSelection[${index}].${key} must be a canonical non-empty string`,
    );
  }
  return value;
}

function parseAcceptedSpellings(
  value: unknown,
  spokenWord: string,
  index: number,
): readonly string[] {
  if (!Array.isArray(value) || value.length === 0) {
    throw new Error(
      `fullSelection[${index}].acceptedSpellings must be a non-empty array`,
    );
  }
  const spellings: string[] = [];
  for (let spellingIndex = 0; spellingIndex < value.length; spellingIndex += 1) {
    if (!Object.hasOwn(value, spellingIndex)) {
      throw new Error(
        `fullSelection[${index}].acceptedSpellings must be dense`,
      );
    }
    const spelling = value[spellingIndex];
    if (
      typeof spelling !== "string" ||
      spelling.length === 0 ||
      spelling !== spelling.trim()
    ) {
      throw new Error(
        `fullSelection[${index}].acceptedSpellings[${spellingIndex}] must be canonical`,
      );
    }
    spellings.push(spelling);
  }
  if (new Set(spellings).size !== spellings.length) {
    throw new Error(
      `fullSelection[${index}].acceptedSpellings must be unique`,
    );
  }
  if (!spellings.includes(spokenWord)) {
    throw new Error(
      `fullSelection[${index}].acceptedSpellings must include spokenWord`,
    );
  }
  return Object.freeze(spellings);
}

function parseFullRow(value: unknown, index: number): FullSelectionRow {
  if (!isPlainObject(value)) {
    throw new Error(`fullSelection[${index}] must be a plain object`);
  }
  const fields = readFullDataFields(value, index);
  const gameCardId = canonicalString(
    fields.gameCardId,
    index,
    "gameCardId",
  );
  const gameQuestionId = canonicalString(
    fields.gameQuestionId,
    index,
    "gameQuestionId",
  );
  const headwordDisplay = canonicalString(
    fields.headwordDisplay,
    index,
    "headwordDisplay",
  );
  const spokenWord = canonicalString(fields.spokenWord, index, "spokenWord");
  const posRaw = canonicalString(fields.posRaw, index, "posRaw");
  const sourceStableId = canonicalString(
    fields.sourceStableId,
    index,
    "sourceStableId",
  );
  const idPattern = /^a2-[a-z0-9]+(?:-[a-z0-9]+)*$/;
  if (!idPattern.test(gameCardId)) {
    throw new Error(`fullSelection[${index}].gameCardId must use the a2- slug format`);
  }
  if (!idPattern.test(gameQuestionId)) {
    throw new Error(
      `fullSelection[${index}].gameQuestionId must use the a2- slug format`,
    );
  }
  if (
    !/^\S(?:.*\S)?::\S(?:.*\S)?$/.test(sourceStableId) ||
    sourceStableId.includes("--")
  ) {
    throw new Error(
      `fullSelection[${index}].sourceStableId must use the official :: format`,
    );
  }
  if (
    !Number.isInteger(fields.sourcePage) ||
    (fields.sourcePage as number) < 4 ||
    (fields.sourcePage as number) > 23
  ) {
    throw new Error(
      `fullSelection[${index}].sourcePage must be an integer from 4 to 23`,
    );
  }
  if (
    !Number.isInteger(fields.levelId) ||
    (fields.levelId as number) < 1 ||
    (fields.levelId as number) > 49
  ) {
    throw new Error(
      `fullSelection[${index}].levelId must be an integer from 1 to 49`,
    );
  }
  const levelId = fields.levelId as number;
  const expectedBandId = Math.min(5, Math.floor((levelId - 1) / 10) + 1);
  if (fields.bandId !== expectedBandId) {
    throw new Error(
      `fullSelection[${index}].bandId must match levelId`,
    );
  }
  if (typeof fields.placementRepresentative !== "boolean") {
    throw new Error(
      `fullSelection[${index}].placementRepresentative must be a boolean`,
    );
  }
  if (fields.reviewStatus !== "reviewed") {
    throw new Error(
      `fullSelection[${index}].reviewStatus must equal reviewed`,
    );
  }
  const acceptedSpellings = parseAcceptedSpellings(
    fields.acceptedSpellings,
    spokenWord,
    index,
  );

  return Object.freeze({
    gameCardId,
    gameQuestionId,
    headwordDisplay,
    spokenWord,
    acceptedSpellings,
    posRaw,
    sourceStableId,
    sourcePage: fields.sourcePage as number,
    levelId,
    bandId: expectedBandId,
    placementRepresentative: fields.placementRepresentative,
    reviewStatus: fields.reviewStatus,
  });
}

export function parseFullSelection(value: unknown): readonly FullSelectionRow[] {
  if (!Array.isArray(value)) {
    throw new Error("fullSelection must be an array");
  }
  const rows: FullSelectionRow[] = [];
  for (let index = 0; index < value.length; index += 1) {
    if (!Object.hasOwn(value, index)) {
      throw new Error(`fullSelection[${index}] must exist`);
    }
    rows.push(parseFullRow(value[index], index));
  }
  return Object.freeze(rows);
}
