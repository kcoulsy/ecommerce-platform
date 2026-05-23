CREATE TABLE `banners` (
	`id` text PRIMARY KEY NOT NULL,
	`block_key` text NOT NULL,
	`title` text NOT NULL,
	`message` text NOT NULL,
	`cta_label` text,
	`cta_href` text,
	`active` integer DEFAULT true NOT NULL,
	`starts_at` integer,
	`ends_at` integer,
	`created_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch() * 1000) NOT NULL
);
--> statement-breakpoint
CREATE INDEX `banners_block_key_idx` ON `banners` (`block_key`);
--> statement-breakpoint
CREATE INDEX `banners_active_idx` ON `banners` (`active`);
--> statement-breakpoint
CREATE INDEX `banners_schedule_idx` ON `banners` (`starts_at`,`ends_at`);
