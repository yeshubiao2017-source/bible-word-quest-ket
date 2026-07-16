export type CardVariant = Readonly<{
  id: string;
  cardId: string;
}>;

export type CardIndex<T extends CardVariant> = Readonly<{
  byCardId: ReadonlyMap<string, readonly T[]>;
  cardIdByQuestionId: ReadonlyMap<string, string>;
}>;

const ID_PATTERN = /^a2-[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function buildCardIndex<T extends CardVariant>(
  variants: readonly T[],
): CardIndex<T> {
  if (!Array.isArray(variants)) throw new Error("INVALID_VARIANTS");

  const mutableByCardId = new Map<string, T[]>();
  const cardIdByQuestionId = new Map<string, string>();
  for (let index = 0; index < variants.length; index += 1) {
    if (!Object.hasOwn(variants, index)) {
      throw new Error("INVALID_VARIANTS");
    }
    const variant = variants[index];
    if (
      typeof variant !== "object" ||
      variant === null ||
      !ID_PATTERN.test(variant.cardId)
    ) {
      throw new Error("INVALID_CARD_ID");
    }
    if (!ID_PATTERN.test(variant.id)) {
      throw new Error("INVALID_QUESTION_ID");
    }
    if (cardIdByQuestionId.has(variant.id)) {
      throw new Error(`DUPLICATE_QUESTION_ID:${variant.id}`);
    }
    cardIdByQuestionId.set(variant.id, variant.cardId);
    const variantsForCard = mutableByCardId.get(variant.cardId) ?? [];
    variantsForCard.push(variant);
    mutableByCardId.set(variant.cardId, variantsForCard);
  }

  const byCardId = new Map<string, readonly T[]>();
  for (const [cardId, variantsForCard] of mutableByCardId) {
    byCardId.set(cardId, Object.freeze([...variantsForCard]));
  }
  return Object.freeze({ byCardId, cardIdByQuestionId });
}

export function questionIdForCard<T extends CardVariant>(
  index: CardIndex<T>,
  cardId: string,
  attempts: number,
): string {
  if (!Number.isSafeInteger(attempts) || attempts < 0) {
    throw new Error("INVALID_ATTEMPTS");
  }
  const variants = index.byCardId.get(cardId);
  if (!variants || variants.length === 0) {
    throw new Error(`UNKNOWN_CARD_ID:${cardId}`);
  }
  return variants[attempts % variants.length]!.id;
}

export function progressIdForQuestion<T extends CardVariant>(
  index: CardIndex<T>,
  questionId: string,
): string {
  const cardId = index.cardIdByQuestionId.get(questionId);
  if (!cardId) throw new Error(`UNKNOWN_QUESTION_ID:${questionId}`);
  return cardId;
}
