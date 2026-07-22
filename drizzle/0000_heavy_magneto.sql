CREATE TABLE `answer_events` (
	`id` text PRIMARY KEY NOT NULL,
	`profile_id` text NOT NULL,
	`card_id` text NOT NULL,
	`question_id` text NOT NULL,
	`target_word` text NOT NULL,
	`track` text NOT NULL,
	`mode` text NOT NULL,
	`correct` integer NOT NULL,
	`answered_at` text NOT NULL,
	`received_at` text NOT NULL,
	FOREIGN KEY (`profile_id`) REFERENCES `cloud_profiles`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `answer_events_profile_answered_idx` ON `answer_events` (`profile_id`,`answered_at`);--> statement-breakpoint
CREATE INDEX `answer_events_profile_correct_idx` ON `answer_events` (`profile_id`,`correct`);--> statement-breakpoint
CREATE TABLE `cloud_profiles` (
	`id` text PRIMARY KEY NOT NULL,
	`recovery_code_hash` text NOT NULL,
	`display_name` text NOT NULL,
	`avatar` text NOT NULL,
	`snapshot_json` text NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `cloud_profiles_recovery_code_hash_unique` ON `cloud_profiles` (`recovery_code_hash`);