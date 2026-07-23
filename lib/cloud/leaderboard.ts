import { WORD_CARD_INDEX } from "../content/words";
import { MASTERED_AT } from "../learning/levels";
import type { ChildProfile } from "../learning/progress";

export const LEADERBOARD_LIMIT = 20;
export const LEADERBOARD_ELIGIBILITY_LEVEL = 10;

export type LeaderboardEntry = Readonly<{
  rank: number;
  anonymousAlias: string;
  avatarId: string;
  highestLevel: number;
  masteredWords: number;
}>;

export type LeaderboardPayload = Readonly<{
  entries: readonly LeaderboardEntry[];
}>;

export type LeaderboardStats = Readonly<{
  eligible: boolean;
  highestLevel: number;
  masteredWords: number;
}>;

const ALIAS_ADJECTIVES = Object.freeze([
  "勇敢", "喜乐", "温柔", "明亮", "勤学", "友爱", "平安", "盼望",
  "诚实", "耐心", "善良", "坚定", "活力", "聪慧", "感恩", "热心",
] as const);

const ALIAS_NOUNS = Object.freeze([
  "小舟", "晨星", "葡萄", "溪水", "橄榄", "麦穗", "灯光", "彩云",
  "泉水", "小径", "号角", "花园", "书卷", "牧杖", "月桂", "方舟",
] as const);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function leaderboardStatsFor(profile: ChildProfile): LeaderboardStats {
  const crowns = Array.isArray(profile.crowns)
    ? profile.crowns.filter(
        (level): level is number =>
          Number.isSafeInteger(level) && level >= 1 && level <= 49,
      )
    : [];
  const highestLevel = crowns.length === 0 ? 0 : Math.max(...crowns);
  let masteredWords = 0;
  if (isRecord(profile.progress)) {
    for (const [cardId, progress] of Object.entries(profile.progress)) {
      if (!WORD_CARD_INDEX.byCardId.has(cardId) || !isRecord(progress)) continue;
      const meaning = progress.meaning;
      if (!isRecord(meaning)) continue;
      const mastery = meaning.mastery;
      if (
        Number.isSafeInteger(mastery) &&
        (mastery as number) >= MASTERED_AT &&
        (mastery as number) <= 3
      ) {
        masteredWords += 1;
      }
    }
  }
  return {
    eligible: crowns.includes(LEADERBOARD_ELIGIBILITY_LEVEL),
    highestLevel,
    masteredWords,
  };
}

export async function anonymousAliasFor(
  profileId: string,
  recoveryCodeHash: string,
): Promise<string> {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(`${profileId}\u0000${recoveryCodeHash}`),
  );
  const bytes = new Uint8Array(digest);
  const suffix = (
    ((bytes[2] ?? 0) << 16) |
    ((bytes[3] ?? 0) << 8) |
    (bytes[4] ?? 0)
  ) % 1_000_000;
  return `${ALIAS_ADJECTIVES[(bytes[0] ?? 0) % ALIAS_ADJECTIVES.length]}${
    ALIAS_NOUNS[(bytes[1] ?? 0) % ALIAS_NOUNS.length]
  }-${suffix.toString().padStart(6, "0")}`;
}

export function isLeaderboardEntry(value: unknown): value is LeaderboardEntry {
  if (!isRecord(value)) return false;
  const keys = Object.keys(value).sort();
  if (
    keys.join(",") !==
    "anonymousAlias,avatarId,highestLevel,masteredWords,rank"
  ) {
    return false;
  }
  return (
    Number.isSafeInteger(value.rank) &&
    (value.rank as number) >= 1 &&
    (value.rank as number) <= LEADERBOARD_LIMIT &&
    typeof value.anonymousAlias === "string" &&
    /^[^\s-][^-]{1,20}-\d{6}$/.test(value.anonymousAlias) &&
    typeof value.avatarId === "string" &&
    value.avatarId.length > 0 &&
    value.avatarId.length <= 160 &&
    Number.isSafeInteger(value.highestLevel) &&
    (value.highestLevel as number) >= LEADERBOARD_ELIGIBILITY_LEVEL &&
    (value.highestLevel as number) <= 49 &&
    Number.isSafeInteger(value.masteredWords) &&
    (value.masteredWords as number) >= 0 &&
    (value.masteredWords as number) <= WORD_CARD_INDEX.byCardId.size
  );
}

export function isLeaderboardPayload(value: unknown): value is LeaderboardPayload {
  if (!isRecord(value) || Object.keys(value).join(",") !== "entries") return false;
  return (
    Array.isArray(value.entries) &&
    value.entries.length <= LEADERBOARD_LIMIT &&
    value.entries.every(
      (entry, index) => isLeaderboardEntry(entry) && entry.rank === index + 1,
    )
  );
}
