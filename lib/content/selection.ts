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
