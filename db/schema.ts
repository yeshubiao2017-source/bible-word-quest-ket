import { index, integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const cloudProfiles = sqliteTable(
  "cloud_profiles",
  {
    id: text("id").primaryKey(),
    recoveryCodeHash: text("recovery_code_hash").notNull().unique(),
    displayName: text("display_name").notNull(),
    avatar: text("avatar").notNull(),
    snapshotJson: text("snapshot_json").notNull(),
    anonymousAlias: text("anonymous_alias"),
    leaderboardEligible: integer("leaderboard_eligible", { mode: "boolean" })
      .notNull()
      .default(false),
    highestLevel: integer("highest_level").notNull().default(0),
    masteredWords: integer("mastered_words").notNull().default(0),
    createdAt: text("created_at").notNull(),
    updatedAt: text("updated_at").notNull(),
  },
  (table) => [
    index("cloud_profiles_leaderboard_idx").on(
      table.leaderboardEligible,
      table.highestLevel,
      table.masteredWords,
      table.anonymousAlias,
    ),
  ],
);

export const answerEvents = sqliteTable(
  "answer_events",
  {
    id: text("id").primaryKey(),
    profileId: text("profile_id")
      .notNull()
      .references(() => cloudProfiles.id, { onDelete: "cascade" }),
    cardId: text("card_id").notNull(),
    questionId: text("question_id").notNull(),
    targetWord: text("target_word").notNull(),
    track: text("track").notNull(),
    mode: text("mode").notNull(),
    correct: integer("correct", { mode: "boolean" }).notNull(),
    answeredAt: text("answered_at").notNull(),
    receivedAt: text("received_at").notNull(),
  },
  (table) => [
    index("answer_events_profile_answered_idx").on(table.profileId, table.answeredAt),
    index("answer_events_profile_correct_idx").on(table.profileId, table.correct),
  ],
);
