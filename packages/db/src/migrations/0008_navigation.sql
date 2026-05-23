CREATE TABLE `navigation_menus` (
	`id` text PRIMARY KEY NOT NULL,
	`handle` text NOT NULL,
	`location` text NOT NULL,
	`title` text NOT NULL,
	`active` integer DEFAULT true NOT NULL,
	`created_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch() * 1000) NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `navigation_menus_handle_idx` ON `navigation_menus` (`handle`);
--> statement-breakpoint
CREATE INDEX `navigation_menus_location_active_idx` ON `navigation_menus` (`location`,`active`);
--> statement-breakpoint
CREATE TABLE `navigation_links` (
	`id` text PRIMARY KEY NOT NULL,
	`menu_id` text NOT NULL,
	`group_id` text,
	`label` text NOT NULL,
	`url` text,
	`target_type` text DEFAULT 'url' NOT NULL,
	`target_id` text,
	`sort_order` integer DEFAULT 0 NOT NULL,
	`active` integer DEFAULT true NOT NULL,
	`created_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	FOREIGN KEY (`menu_id`) REFERENCES `navigation_menus`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`group_id`) REFERENCES `navigation_groups`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `navigation_links_menu_id_idx` ON `navigation_links` (`menu_id`);
--> statement-breakpoint
CREATE INDEX `navigation_links_group_id_idx` ON `navigation_links` (`group_id`);
--> statement-breakpoint
CREATE INDEX `navigation_links_sort_order_idx` ON `navigation_links` (`sort_order`);
--> statement-breakpoint
CREATE TABLE `navigation_groups` (
	`id` text PRIMARY KEY NOT NULL,
	`menu_id` text NOT NULL,
	`parent_link_id` text,
	`title` text NOT NULL,
	`sort_order` integer DEFAULT 0 NOT NULL,
	`active` integer DEFAULT true NOT NULL,
	`created_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	FOREIGN KEY (`menu_id`) REFERENCES `navigation_menus`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`parent_link_id`) REFERENCES `navigation_links`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `navigation_groups_menu_id_idx` ON `navigation_groups` (`menu_id`);
--> statement-breakpoint
CREATE INDEX `navigation_groups_parent_link_id_idx` ON `navigation_groups` (`parent_link_id`);
--> statement-breakpoint
CREATE INDEX `navigation_groups_sort_order_idx` ON `navigation_groups` (`sort_order`);
