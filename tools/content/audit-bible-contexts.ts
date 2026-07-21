import { createHash } from "node:crypto";
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { mkdirSync } from "node:fs";

import { WORDS, type WordEntry } from "../../lib/content/words";

type Verse = Readonly<{ reference: string; text: string }>;
type Story = Readonly<{ id: string; title: string; reference: string; text: string }>;

type CandidateClass =
  | "existing-bible-story"
  | "A-story-language-candidate"
  | "B-manual-story-description-review"
  | "C-keep-faith-life";

type AuditRow = Readonly<{
  questionId: string;
  cardId: string;
  word: string;
  acceptedSpellings: readonly string[];
  partOfSpeech: string;
  meaningZh: string;
  sense: string;
  levelId: number;
  currentKind: WordEntry["contextKind"];
  currentReference: string;
  currentContext: string;
  webExactMatch: boolean;
  webMatchedVariant: string | null;
  webMatchedVerseCount: number;
  webExampleReferences: readonly string[];
  obsExactMatch: boolean;
  obsMatchedVariant: string | null;
  obsMatchedStoryCount: number;
  obsExampleStories: readonly string[];
  candidateClass: CandidateClass;
  classReason: string;
  manualReviewRequired: boolean;
}>;

const CANONICAL_BOOKS = new Set([
  "GEN", "EXO", "LEV", "NUM", "DEU", "JOS", "JDG", "RUT", "1SA", "2SA",
  "1KI", "2KI", "1CH", "2CH", "EZR", "NEH", "EST", "JOB", "PSA", "PRO",
  "ECC", "SNG", "ISA", "JER", "LAM", "EZK", "DAN", "HOS", "JOL", "AMO",
  "OBA", "JON", "MIC", "NAM", "HAB", "ZEP", "HAG", "ZEC", "MAL", "MAT",
  "MRK", "LUK", "JHN", "ACT", "ROM", "1CO", "2CO", "GAL", "EPH", "PHP",
  "COL", "1TH", "2TH", "1TI", "2TI", "TIT", "PHM", "HEB", "JAS", "1PE",
  "2PE", "1JN", "2JN", "3JN", "JUD", "REV",
]);

const HIGH_CONFIDENCE_MODERN_RULES: readonly Readonly<{
  id: string;
  pattern: RegExp;
}>[] = [
  {
    id: "digital-or-electronic",
    pattern: /\b(?:app|blog|CD|chatroom|computer|digital|download|DVD|email|e-mail|headphones?|internet|keyboard|laptop|mobile phone|mouse|online|password|PC|printer|screen|selfie|smartphone|software|text message|upload|video game|website|web page|wifi)\b/i,
  },
  {
    id: "modern-media",
    pattern: /\b(?:album|camera|cartoon|channel|cinema|documentary|film|film star|magazine|movie|movie star|newsreader|photograph|radio|television|video|TV programme)\b/i,
  },
  {
    id: "modern-transport",
    pattern: /\b(?:aeroplane|airplane|airport|ambulance|bicycle|bike|bus station|bus stop|car park|driving licence|helicopter|lorry|motorbike|motorway|passport|petrol station|railway|roundabout|scooter|taxi|traffic lights?|underground train)\b/i,
  },
  {
    id: "modern-sport",
    pattern: /\b(?:badminton|baseball|basketball|cricket|football|golf|hockey|Olympic|rugby|skateboard|skiing|snowboard|soccer|sports centre|stadium|table tennis|tennis|volleyball|windsurfing)\b/i,
  },
  {
    id: "modern-school-or-office",
    pattern: /\b(?:classroom|college|exam|homework|office worker|photocopier|projector|school subject|university)\b/i,
  },
  {
    id: "modern-consumer-item",
    pattern: /\b(?:credit card|fridge|hoodie|jeans|microwave|plastic|shampoo|shopping centre|supermarket|T-shirt|toothbrush|toothpaste|washing machine)\b/i,
  },
  {
    id: "modern-service-or-venue",
    pattern: /\b(?:bank account|café|department store|hotel|museum|police station|post office|restaurant|theatre|tourist information)\b/i,
  },
];

const HIGH_CONFIDENCE_MODERN_QUESTION_IDS = new Set([
  "a2-file",
  "a2-it-n",
  "a2-link-technology",
  "a2-program",
  "a2-share-digitally",
]);

function decodeXml(text: string): string {
  return text
    .replaceAll("&amp;", "&")
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&quot;", "\"")
    .replaceAll("&apos;", "'")
    .replace(/&#(\d+);/g, (_, value: string) => String.fromCodePoint(Number(value)))
    .replace(/&#x([0-9a-f]+);/gi, (_, value: string) => String.fromCodePoint(Number.parseInt(value, 16)));
}

function normaliseText(text: string): string {
  return decodeXml(text)
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, "\"")
    .replace(/[‐‑‒–—]/g, "-")
    .replace(/\s+/g, " ")
    .trim();
}

function parseCanonicalVerses(xml: string): readonly Verse[] {
  const verses: Verse[] = [];
  const bookPattern = /<book id="([^"]+)">([\s\S]*?)<\/book>/g;
  for (const bookMatch of xml.matchAll(bookPattern)) {
    const bookId = bookMatch[1]!;
    if (!CANONICAL_BOOKS.has(bookId)) {
      continue;
    }

    const body = bookMatch[2]!
      .replace(/<f\b[\s\S]*?<\/f>/g, "")
      .replace(/<fe\b[\s\S]*?<\/fe>/g, "")
      .replace(/<x\b[\s\S]*?<\/x>/g, "");
    let chapter = "";
    let verse = "";
    let verseText = "";

    const flushVerse = () => {
      const text = normaliseText(verseText.replace(/<[^>]+>/g, " "));
      if (chapter && verse && text) {
        verses.push(Object.freeze({ reference: `${bookId} ${chapter}:${verse}`, text }));
      }
      verseText = "";
    };

    const tokenPattern = /<c id="([^"]+)"\s*\/>|<v id="([^"]+)"\s*\/>|<ve\s*\/>|([^<]+)|<[^>]+>/g;
    for (const token of body.matchAll(tokenPattern)) {
      if (token[1]) {
        flushVerse();
        chapter = token[1];
        verse = "";
      } else if (token[2]) {
        flushVerse();
        verse = token[2];
      } else if (token[0].startsWith("<ve")) {
        flushVerse();
        verse = "";
      } else if (token[3] && verse) {
        verseText += ` ${token[3]}`;
      }
    }
    flushVerse();
  }
  return Object.freeze(verses);
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function wholePhrasePattern(value: string): RegExp | null {
  const sourceValue = normaliseText(value);
  const caseSensitiveAcronym = /^[A-Z]{2,4}$/.test(sourceValue);
  const normalised = caseSensitiveAcronym ? sourceValue : sourceValue.toLowerCase();
  if (!/[a-z]/.test(normalised)) {
    return null;
  }
  const escaped = escapeRegExp(normalised)
    .replace(/\\ /g, "\\s+")
    .replace(/\\-/g, "[-\\s]");
  return new RegExp(`(?:^|[^a-z0-9])${escaped}(?=$|[^a-z0-9])`, caseSensitiveAcronym ? "" : "i");
}

function findModernRule(word: WordEntry): string | null {
  const auditText = [
    word.word,
    word.meaningZh,
  ].join(" | ");
  if (word.word === "IT") {
    return "digital-or-electronic";
  }
  if (HIGH_CONFIDENCE_MODERN_QUESTION_IDS.has(word.id)) {
    return "explicit-modern-sense";
  }
  return HIGH_CONFIDENCE_MODERN_RULES.find((rule) => rule.pattern.test(auditText))?.id ?? null;
}

function parseOpenBibleStories(contentDirectory: string): readonly Story[] {
  const stories = readdirSync(contentDirectory)
    .filter((name) => /^\d{2}\.md$/.test(name))
    .sort()
    .map((name) => {
      const markdown = readFileSync(`${contentDirectory}/${name}`, "utf8");
      const id = name.slice(0, 2);
      const title = markdown.match(/^#\s+(.+)$/m)?.[1]?.trim() ?? `Story ${id}`;
      const reference = markdown.match(/^_A Bible story from:\s*(.+)_$/m)?.[1]?.trim() ?? "";
      const text = normaliseText(markdown
        .replace(/^#.*$/gm, " ")
        .replace(/^!\[[^\]]*\]\([^)]*\)$/gm, " ")
        .replace(/^_A Bible story from:.*$/gm, " ")
        .replace(/[*_`#>[\]()]/g, " "));
      return Object.freeze({ id, title, reference, text });
    });
  if (stories.length !== 50) {
    throw new Error(`expected 50 Open Bible Stories, got ${stories.length}`);
  }
  return Object.freeze(stories);
}

function findExactMatches(word: WordEntry, verses: readonly Verse[]): Readonly<{
  variant: string | null;
  references: readonly string[];
}> {
  const variants = [...new Set([word.word, ...word.acceptedSpellings].map(normaliseText).filter(Boolean))];
  let bestVariant: string | null = null;
  let bestReferences: string[] = [];
  for (const variant of variants) {
    const pattern = wholePhrasePattern(variant);
    if (!pattern) {
      continue;
    }
    const references = verses.filter((verse) => pattern.test(verse.text)).map((verse) => verse.reference);
    if (references.length > bestReferences.length) {
      bestVariant = variant;
      bestReferences = references;
    }
  }
  return Object.freeze({ variant: bestVariant, references: Object.freeze(bestReferences) });
}

function findStoryMatches(word: WordEntry, stories: readonly Story[]): Readonly<{
  variant: string | null;
  stories: readonly Story[];
}> {
  const variants = [...new Set([word.word, ...word.acceptedSpellings].map(normaliseText).filter(Boolean))];
  let bestVariant: string | null = null;
  let bestStories: Story[] = [];
  for (const variant of variants) {
    const pattern = wholePhrasePattern(variant);
    if (!pattern) {
      continue;
    }
    const matchingStories = stories.filter((story) => pattern.test(story.text));
    if (matchingStories.length > bestStories.length) {
      bestVariant = variant;
      bestStories = matchingStories;
    }
  }
  return Object.freeze({ variant: bestVariant, stories: Object.freeze(bestStories) });
}

function classify(word: WordEntry, webExactMatch: boolean, obsExactMatch: boolean): Readonly<{
  candidateClass: CandidateClass;
  classReason: string;
  manualReviewRequired: boolean;
}> {
  if (word.contextKind === "bible-story") {
    return Object.freeze({
      candidateClass: "existing-bible-story",
      classReason: "already-labelled-with-reviewed-reference",
      manualReviewRequired: false,
    });
  }

  const modernRule = findModernRule(word);
  if (modernRule) {
    return Object.freeze({
      candidateClass: "C-keep-faith-life",
      classReason: `high-confidence-anachronism:${modernRule}`,
      manualReviewRequired: true,
    });
  }

  if (obsExactMatch) {
    return Object.freeze({
      candidateClass: "A-story-language-candidate",
      classReason: "target-form-found-in-Open-Bible-Stories-v9",
      manualReviewRequired: true,
    });
  }

  return Object.freeze({
    candidateClass: "B-manual-story-description-review",
    classReason: webExactMatch
      ? "target-form-found-in-WEB-but-not-in-Open-Bible-Stories-v9"
      : "target-form-not-found-in-audit-sources-and-no-high-confidence-anachronism-rule-matched",
    manualReviewRequired: true,
  });
}

function tsvCell(value: unknown): string {
  return String(value ?? "").replace(/[\t\r\n]+/g, " ");
}

function toTsv(rows: readonly AuditRow[]): string {
  const headers = [
    "questionId", "cardId", "levelId", "word", "partOfSpeech", "meaningZh", "sense", "currentKind",
    "candidateClass", "classReason", "webExactMatch", "webMatchedVariant",
    "webMatchedVerseCount", "webExampleReferences", "obsExactMatch", "obsMatchedVariant",
    "obsMatchedStoryCount", "obsExampleStories", "currentReference", "currentContext",
  ];
  const lines = rows.map((row) => headers.map((header) => {
    const value = row[header as keyof AuditRow];
    return tsvCell(Array.isArray(value) ? value.join(" | ") : value);
  }).join("\t"));
  return `${headers.join("\t")}\n${lines.join("\n")}\n`;
}

function countBy<T extends string>(values: readonly T[]): Record<T, number> {
  const counts = {} as Record<T, number>;
  for (const value of values) {
    counts[value] = (counts[value] ?? 0) + 1;
  }
  return counts;
}

function main(): void {
  const [xmlPath, obsDirectory, jsonPath, tsvPath] = process.argv.slice(2);
  if (!xmlPath || !obsDirectory || !jsonPath || !tsvPath) {
    throw new Error("usage: audit-bible-contexts.ts WEB_XML OBS_CONTENT_DIR OUTPUT_JSON OUTPUT_TSV");
  }

  const xml = readFileSync(xmlPath, "utf8");
  const verses = parseCanonicalVerses(xml);
  if (verses.length < 30_000) {
    throw new Error(`expected at least 30000 canonical verses, got ${verses.length}`);
  }
  const stories = parseOpenBibleStories(obsDirectory);

  const rows: AuditRow[] = WORDS.map((word) => {
    const exact = findExactMatches(word, verses);
    const story = findStoryMatches(word, stories);
    const classification = classify(word, exact.references.length > 0, story.stories.length > 0);
    return Object.freeze({
      questionId: word.id,
      cardId: word.cardId,
      word: word.word,
      acceptedSpellings: word.acceptedSpellings,
      partOfSpeech: word.partOfSpeech,
      meaningZh: word.meaningZh,
      sense: word.sense,
      levelId: word.levelId,
      currentKind: word.contextKind,
      currentReference: word.reference,
      currentContext: word.contextSentence,
      webExactMatch: exact.references.length > 0,
      webMatchedVariant: exact.variant,
      webMatchedVerseCount: exact.references.length,
      webExampleReferences: Object.freeze(exact.references.slice(0, 5)),
      obsExactMatch: story.stories.length > 0,
      obsMatchedVariant: story.variant,
      obsMatchedStoryCount: story.stories.length,
      obsExampleStories: Object.freeze(story.stories.slice(0, 5).map((item) => (
        `${item.id} ${item.title}${item.reference ? ` · ${item.reference}` : ""}`
      ))),
      ...classification,
    });
  });

  const source = Object.freeze({
    web: {
      name: "World English Bible (WEB)",
      license: "Public Domain",
      sourceUrl: "https://github.com/seven1m/open-bibles/blob/master/eng-web.usfx.xml",
      sha256: createHash("sha256").update(xml).digest("hex"),
      canonicalVerseCount: verses.length,
    },
    openBibleStories: {
      name: "unfoldingWord Open Bible Stories v9",
      license: "CC BY-SA 4.0",
      sourceUrl: "https://git.door43.org/unfoldingWord/en_obs/releases/tag/v9",
      archiveSha256: "acda700f26ece09fceec8205895b3fd966ad5880ae794bab9bdfbbfe0efbf54a",
      storyCount: stories.length,
      usageBoundary: "lexical occurrence and story-reference indexing only; no source prose copied to project content",
    },
  });
  const summary = Object.freeze({
    source,
    totalQuestions: WORDS.length,
    totalCards: new Set(WORDS.map((word) => word.cardId)).size,
    currentKinds: countBy(rows.map((row) => row.currentKind)),
    candidateClasses: countBy(rows.map((row) => row.candidateClass)),
    exactWebMatchQuestions: rows.filter((row) => row.webExactMatch).length,
    exactWebMatchFaithLifeQuestions: rows.filter((row) => row.currentKind === "faith-life" && row.webExactMatch).length,
    exactObsMatchQuestions: rows.filter((row) => row.obsExactMatch).length,
    exactObsMatchFaithLifeQuestions: rows.filter((row) => row.currentKind === "faith-life" && row.obsExactMatch).length,
    cardKinds: (() => {
      const kindsByCard = new Map<string, Set<WordEntry["contextKind"]>>();
      for (const word of WORDS) {
        const kinds = kindsByCard.get(word.cardId) ?? new Set<WordEntry["contextKind"]>();
        kinds.add(word.contextKind);
        kindsByCard.set(word.cardId, kinds);
      }
      return {
        bibleOnly: [...kindsByCard.values()].filter((kinds) => kinds.size === 1 && kinds.has("bible-story")).length,
        faithLifeOnly: [...kindsByCard.values()].filter((kinds) => kinds.size === 1 && kinds.has("faith-life")).length,
        mixed: [...kindsByCard.values()].filter((kinds) => kinds.size > 1).length,
      };
    })(),
    byLevel: Object.fromEntries(Array.from({ length: 49 }, (_, index) => {
      const levelId = index + 1;
      const levelRows = rows.filter((row) => row.levelId === levelId);
      return [String(levelId), {
        total: levelRows.length,
        currentKinds: countBy(levelRows.map((row) => row.currentKind)),
        candidateClasses: countBy(levelRows.map((row) => row.candidateClass)),
      }];
    })),
    byBand: Object.fromEntries([[1, 10], [11, 20], [21, 30], [31, 40], [41, 49]].map(([start, end]) => {
      const bandRows = rows.filter((row) => row.levelId >= start && row.levelId <= end);
      return [`${start}-${end}`, {
        total: bandRows.length,
        currentKinds: countBy(bandRows.map((row) => row.currentKind)),
        candidateClasses: countBy(bandRows.map((row) => row.candidateClass)),
        exactWebMatchFaithLife: bandRows.filter((row) => row.currentKind === "faith-life" && row.webExactMatch).length,
        exactObsMatchFaithLife: bandRows.filter((row) => row.currentKind === "faith-life" && row.obsExactMatch).length,
      }];
    })),
  });

  mkdirSync(dirname(jsonPath), { recursive: true });
  mkdirSync(dirname(tsvPath), { recursive: true });
  writeFileSync(jsonPath, `${JSON.stringify({ summary, rows }, null, 2)}\n`);
  writeFileSync(tsvPath, toTsv(rows));
  console.log(JSON.stringify(summary, null, 2));
}

main();
