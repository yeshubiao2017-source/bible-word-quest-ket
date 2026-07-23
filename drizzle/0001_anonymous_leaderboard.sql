ALTER TABLE `cloud_profiles` ADD `anonymous_alias` text;--> statement-breakpoint
ALTER TABLE `cloud_profiles` ADD `leaderboard_eligible` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `cloud_profiles` ADD `highest_level` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `cloud_profiles` ADD `mastered_words` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
CREATE INDEX `cloud_profiles_leaderboard_idx` ON `cloud_profiles` (`leaderboard_eligible`,`highest_level`,`mastered_words`,`anonymous_alias`);
