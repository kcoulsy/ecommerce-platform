CREATE TABLE `media_assets` (
	`id` text PRIMARY KEY NOT NULL,
	`title` text NOT NULL,
	`alt` text,
	`status` text DEFAULT 'active' NOT NULL,
	`created_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch() * 1000) NOT NULL
);
--> statement-breakpoint
CREATE INDEX `media_assets_status_created_at_idx` ON `media_assets` (`status`,`created_at`);
--> statement-breakpoint
CREATE INDEX `media_assets_title_idx` ON `media_assets` (`title`);
--> statement-breakpoint
CREATE TABLE `media_asset_files` (
	`id` text PRIMARY KEY NOT NULL,
	`media_asset_id` text NOT NULL,
	`role` text NOT NULL,
	`kind` text NOT NULL,
	`url` text NOT NULL,
	`storage_key` text NOT NULL,
	`mime_type` text NOT NULL,
	`byte_size` integer NOT NULL,
	`width` integer,
	`height` integer,
	`created_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	FOREIGN KEY (`media_asset_id`) REFERENCES `media_assets`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `media_asset_files_asset_role_idx` ON `media_asset_files` (`media_asset_id`,`role`);
--> statement-breakpoint
CREATE INDEX `media_asset_files_media_asset_id_idx` ON `media_asset_files` (`media_asset_id`);
--> statement-breakpoint
CREATE INDEX `media_asset_files_kind_idx` ON `media_asset_files` (`kind`);
--> statement-breakpoint
CREATE TABLE `content_pages` (
	`id` text PRIMARY KEY NOT NULL,
	`title` text NOT NULL,
	`slug` text NOT NULL,
	`status` text DEFAULT 'draft' NOT NULL,
	`seo_title` text,
	`seo_description` text,
	`created_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch() * 1000) NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `content_pages_slug_idx` ON `content_pages` (`slug`);
--> statement-breakpoint
CREATE INDEX `content_pages_status_updated_at_idx` ON `content_pages` (`status`,`updated_at`);
--> statement-breakpoint
CREATE TABLE `content_blocks` (
	`id` text PRIMARY KEY NOT NULL,
	`page_id` text NOT NULL,
	`type` text NOT NULL,
	`sort_order` integer DEFAULT 0 NOT NULL,
	`config` text NOT NULL,
	`created_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	FOREIGN KEY (`page_id`) REFERENCES `content_pages`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `content_blocks_page_sort_idx` ON `content_blocks` (`page_id`,`sort_order`);
--> statement-breakpoint
CREATE INDEX `content_blocks_type_idx` ON `content_blocks` (`type`);
