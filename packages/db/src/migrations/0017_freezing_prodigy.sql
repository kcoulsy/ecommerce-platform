CREATE TABLE `bundle_components` (
	`id` text PRIMARY KEY NOT NULL,
	`bundle_variant_id` text NOT NULL,
	`component_variant_id` text NOT NULL,
	`quantity` integer NOT NULL,
	`sort_order` integer DEFAULT 0 NOT NULL,
	`created_at` integer DEFAULT (cast((julianday('now') - 2440587.5)*86400000 as integer)) NOT NULL,
	FOREIGN KEY (`bundle_variant_id`) REFERENCES `variants`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`component_variant_id`) REFERENCES `variants`(`id`) ON UPDATE no action ON DELETE restrict
);
--> statement-breakpoint
CREATE UNIQUE INDEX `bundle_components_bundle_component_idx` ON `bundle_components` (`bundle_variant_id`,`component_variant_id`);--> statement-breakpoint
CREATE INDEX `bundle_components_bundle_variant_id_idx` ON `bundle_components` (`bundle_variant_id`);--> statement-breakpoint
CREATE INDEX `bundle_components_component_variant_id_idx` ON `bundle_components` (`component_variant_id`);--> statement-breakpoint
CREATE TABLE `digital_assets` (
	`id` text PRIMARY KEY NOT NULL,
	`product_id` text NOT NULL,
	`name` text NOT NULL,
	`url` text NOT NULL,
	`delivery_type` text DEFAULT 'download' NOT NULL,
	`sort_order` integer DEFAULT 0 NOT NULL,
	`max_downloads` integer,
	`created_at` integer DEFAULT (cast((julianday('now') - 2440587.5)*86400000 as integer)) NOT NULL,
	`updated_at` integer DEFAULT (cast((julianday('now') - 2440587.5)*86400000 as integer)) NOT NULL,
	FOREIGN KEY (`product_id`) REFERENCES `products`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `digital_assets_product_id_idx` ON `digital_assets` (`product_id`);--> statement-breakpoint
CREATE TABLE `order_entitlements` (
	`id` text PRIMARY KEY NOT NULL,
	`order_id` text NOT NULL,
	`order_item_id` text NOT NULL,
	`user_id` text,
	`digital_asset_id` text NOT NULL,
	`access_token` text NOT NULL,
	`download_count` integer DEFAULT 0 NOT NULL,
	`max_downloads` integer,
	`expires_at` integer,
	`created_at` integer DEFAULT (cast((julianday('now') - 2440587.5)*86400000 as integer)) NOT NULL,
	FOREIGN KEY (`order_id`) REFERENCES `orders`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`order_item_id`) REFERENCES `order_items`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`digital_asset_id`) REFERENCES `digital_assets`(`id`) ON UPDATE no action ON DELETE restrict
);
--> statement-breakpoint
CREATE UNIQUE INDEX `order_entitlements_access_token_idx` ON `order_entitlements` (`access_token`);--> statement-breakpoint
CREATE INDEX `order_entitlements_order_id_idx` ON `order_entitlements` (`order_id`);--> statement-breakpoint
CREATE INDEX `order_entitlements_user_id_idx` ON `order_entitlements` (`user_id`);--> statement-breakpoint
CREATE INDEX `order_entitlements_order_item_id_idx` ON `order_entitlements` (`order_item_id`);--> statement-breakpoint
CREATE TABLE `variant_prices` (
	`id` text PRIMARY KEY NOT NULL,
	`variant_id` text NOT NULL,
	`currency` text NOT NULL,
	`country_code` text,
	`min_quantity` integer DEFAULT 1 NOT NULL,
	`price` integer NOT NULL,
	`compare_at_price` integer,
	`starts_at` integer,
	`ends_at` integer,
	`priority` integer DEFAULT 0 NOT NULL,
	`created_at` integer DEFAULT (cast((julianday('now') - 2440587.5)*86400000 as integer)) NOT NULL,
	`updated_at` integer DEFAULT (cast((julianday('now') - 2440587.5)*86400000 as integer)) NOT NULL,
	FOREIGN KEY (`variant_id`) REFERENCES `variants`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `variant_prices_variant_id_idx` ON `variant_prices` (`variant_id`);--> statement-breakpoint
CREATE INDEX `variant_prices_variant_currency_country_idx` ON `variant_prices` (`variant_id`,`currency`,`country_code`);