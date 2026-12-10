CREATE TABLE `guilds` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`type` text NOT NULL,
	`time_zone` text DEFAULT 'UTC' NOT NULL,
	`require_approval` integer NOT NULL,
	`gold_per_unit` integer,
	`currency` text DEFAULT 'USD' NOT NULL,
	`invite_code` text NOT NULL,
	`created_at` integer DEFAULT (unixepoch() * 1000) NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `guilds_invite_code_unique` ON `guilds` (`invite_code`);--> statement-breakpoint
CREATE TABLE `ledger_entries` (
	`id` text PRIMARY KEY NOT NULL,
	`guild_id` text NOT NULL,
	`member_id` text NOT NULL,
	`kind` text NOT NULL,
	`xp` integer DEFAULT 0 NOT NULL,
	`gold` integer DEFAULT 0 NOT NULL,
	`note` text NOT NULL,
	`quest_instance_id` text,
	`redemption_id` text,
	`created_by_id` text,
	`created_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	FOREIGN KEY (`guild_id`) REFERENCES `guilds`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`member_id`) REFERENCES `members`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`quest_instance_id`) REFERENCES `quest_instances`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`redemption_id`) REFERENCES `redemptions`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`created_by_id`) REFERENCES `members`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `ledger_member_idx` ON `ledger_entries` (`member_id`);--> statement-breakpoint
CREATE INDEX `ledger_guild_idx` ON `ledger_entries` (`guild_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `ledger_quest_payout_idx` ON `ledger_entries` (`quest_instance_id`) WHERE kind = 'quest';--> statement-breakpoint
CREATE TABLE `members` (
	`id` text PRIMARY KEY NOT NULL,
	`guild_id` text NOT NULL,
	`user_id` text,
	`role` text NOT NULL,
	`display_name` text NOT NULL,
	`avatar` text NOT NULL,
	`color` text NOT NULL,
	`age_band` text,
	`pin_hash` text,
	`pin_failures` integer DEFAULT 0 NOT NULL,
	`pin_locked_until` integer,
	`archived_at` integer,
	`created_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	FOREIGN KEY (`guild_id`) REFERENCES `guilds`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `members_guild_idx` ON `members` (`guild_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `members_guild_user_idx` ON `members` (`guild_id`,`user_id`);--> statement-breakpoint
CREATE TABLE `quest_instances` (
	`id` text PRIMARY KEY NOT NULL,
	`guild_id` text NOT NULL,
	`template_id` text NOT NULL,
	`date` text NOT NULL,
	`slot` text NOT NULL,
	`assignee_id` text,
	`status` text DEFAULT 'todo' NOT NULL,
	`xp` integer NOT NULL,
	`gold` integer NOT NULL,
	`require_approval` integer NOT NULL,
	`completed_by_id` text,
	`completed_at` integer,
	`reviewed_by_id` text,
	`reviewed_at` integer,
	`review_note` text,
	`created_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	FOREIGN KEY (`guild_id`) REFERENCES `guilds`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`template_id`) REFERENCES `quest_templates`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`assignee_id`) REFERENCES `members`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`completed_by_id`) REFERENCES `members`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`reviewed_by_id`) REFERENCES `members`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE UNIQUE INDEX `quest_instances_slot_idx` ON `quest_instances` (`template_id`,`date`,`slot`);--> statement-breakpoint
CREATE INDEX `quest_instances_guild_date_idx` ON `quest_instances` (`guild_id`,`date`);--> statement-breakpoint
CREATE INDEX `quest_instances_guild_status_idx` ON `quest_instances` (`guild_id`,`status`);--> statement-breakpoint
CREATE TABLE `quest_templates` (
	`id` text PRIMARY KEY NOT NULL,
	`guild_id` text NOT NULL,
	`title` text NOT NULL,
	`description` text,
	`icon` text NOT NULL,
	`xp` integer NOT NULL,
	`gold` integer NOT NULL,
	`schedule_type` text NOT NULL,
	`weekdays` integer DEFAULT 0 NOT NULL,
	`start_date` text NOT NULL,
	`end_date` text,
	`time_of_day` text NOT NULL,
	`assignment_mode` text NOT NULL,
	`assignee_ids` text DEFAULT '[]' NOT NULL,
	`require_approval` integer,
	`active` integer DEFAULT true NOT NULL,
	`created_by_id` text,
	`created_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	FOREIGN KEY (`guild_id`) REFERENCES `guilds`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`created_by_id`) REFERENCES `members`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `quest_templates_guild_idx` ON `quest_templates` (`guild_id`);--> statement-breakpoint
CREATE TABLE `redemptions` (
	`id` text PRIMARY KEY NOT NULL,
	`guild_id` text NOT NULL,
	`member_id` text NOT NULL,
	`reward_id` text,
	`kind` text NOT NULL,
	`title` text NOT NULL,
	`icon` text NOT NULL,
	`cost` integer NOT NULL,
	`cash_cents` integer,
	`currency` text,
	`status` text DEFAULT 'pending' NOT NULL,
	`resolved_by_id` text,
	`resolved_at` integer,
	`created_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	FOREIGN KEY (`guild_id`) REFERENCES `guilds`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`member_id`) REFERENCES `members`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`reward_id`) REFERENCES `rewards`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`resolved_by_id`) REFERENCES `members`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `redemptions_guild_status_idx` ON `redemptions` (`guild_id`,`status`);--> statement-breakpoint
CREATE INDEX `redemptions_member_idx` ON `redemptions` (`member_id`);--> statement-breakpoint
CREATE TABLE `rewards` (
	`id` text PRIMARY KEY NOT NULL,
	`guild_id` text NOT NULL,
	`title` text NOT NULL,
	`description` text,
	`icon` text NOT NULL,
	`cost` integer NOT NULL,
	`stock` integer,
	`requires_approval` integer DEFAULT true NOT NULL,
	`active` integer DEFAULT true NOT NULL,
	`created_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	FOREIGN KEY (`guild_id`) REFERENCES `guilds`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `rewards_guild_idx` ON `rewards` (`guild_id`);--> statement-breakpoint
CREATE TABLE `sessions` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`active_member_id` text,
	`expires_at` integer NOT NULL,
	`created_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`active_member_id`) REFERENCES `members`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `sessions_user_idx` ON `sessions` (`user_id`);--> statement-breakpoint
CREATE TABLE `users` (
	`id` text PRIMARY KEY NOT NULL,
	`email` text NOT NULL,
	`name` text NOT NULL,
	`password_hash` text NOT NULL,
	`created_at` integer DEFAULT (unixepoch() * 1000) NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `users_email_unique` ON `users` (`email`);