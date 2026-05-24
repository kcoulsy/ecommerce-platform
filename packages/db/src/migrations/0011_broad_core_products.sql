CREATE TABLE `product_types` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`slug` text NOT NULL,
	`description` text,
	`kind` text DEFAULT 'physical' NOT NULL,
	`active` integer DEFAULT true NOT NULL,
	`sort_order` integer DEFAULT 0 NOT NULL,
	`created_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch() * 1000) NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `product_types_slug_idx` ON `product_types` (`slug`);
--> statement-breakpoint
CREATE INDEX `product_types_active_sort_idx` ON `product_types` (`active`,`sort_order`);
--> statement-breakpoint
CREATE TABLE `product_type_attributes` (
	`product_type_id` text NOT NULL,
	`attribute_id` text NOT NULL,
	`required` integer DEFAULT false NOT NULL,
	`sort_order` integer DEFAULT 0 NOT NULL,
	FOREIGN KEY (`product_type_id`) REFERENCES `product_types`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`attribute_id`) REFERENCES `attributes`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `product_type_attributes_type_attribute_idx` ON `product_type_attributes` (`product_type_id`,`attribute_id`);
--> statement-breakpoint
CREATE INDEX `product_type_attributes_attribute_id_idx` ON `product_type_attributes` (`attribute_id`);
--> statement-breakpoint
ALTER TABLE `products` ADD `product_type_id` text REFERENCES product_types(id) ON DELETE set null;
--> statement-breakpoint
ALTER TABLE `products` ADD `kind` text DEFAULT 'physical' NOT NULL;
--> statement-breakpoint
ALTER TABLE `products` ADD `requires_shipping` integer DEFAULT true NOT NULL;
--> statement-breakpoint
ALTER TABLE `products` ADD `track_inventory` integer DEFAULT true NOT NULL;
--> statement-breakpoint
CREATE INDEX `products_product_type_id_idx` ON `products` (`product_type_id`);
--> statement-breakpoint
CREATE INDEX `products_kind_status_idx` ON `products` (`kind`,`status`);
--> statement-breakpoint
ALTER TABLE `attributes` ADD `scope` text DEFAULT 'product' NOT NULL;
--> statement-breakpoint
ALTER TABLE `attributes` ADD `required` integer DEFAULT false NOT NULL;
--> statement-breakpoint
ALTER TABLE `attributes` ADD `filterable` integer DEFAULT false NOT NULL;
--> statement-breakpoint
ALTER TABLE `attributes` ADD `searchable` integer DEFAULT false NOT NULL;
--> statement-breakpoint
ALTER TABLE `attributes` ADD `multi_value` integer DEFAULT false NOT NULL;
--> statement-breakpoint
ALTER TABLE `attributes` ADD `sort_order` integer DEFAULT 0 NOT NULL;
--> statement-breakpoint
ALTER TABLE `variants` ADD `is_default` integer DEFAULT false NOT NULL;
--> statement-breakpoint
CREATE INDEX `variants_product_default_idx` ON `variants` (`product_id`,`is_default`);
--> statement-breakpoint
DROP INDEX `product_attribute_values_product_attribute_idx`;
--> statement-breakpoint
ALTER TABLE `product_attribute_values` RENAME TO `product_attribute_values_old`;
--> statement-breakpoint
CREATE TABLE `product_attribute_values` (
	`id` text PRIMARY KEY NOT NULL,
	`product_id` text NOT NULL,
	`attribute_id` text NOT NULL,
	`text_value` text,
	`number_value` real,
	`boolean_value` integer,
	`option_id` text,
	`sort_order` integer DEFAULT 0 NOT NULL,
	`created_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	FOREIGN KEY (`product_id`) REFERENCES `products`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`attribute_id`) REFERENCES `attributes`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`option_id`) REFERENCES `attribute_options`(`id`) ON UPDATE no action ON DELETE restrict
);
--> statement-breakpoint
INSERT INTO `product_attribute_values` (
	`id`,
	`product_id`,
	`attribute_id`,
	`text_value`,
	`number_value`,
	`boolean_value`,
	`option_id`,
	`sort_order`,
	`created_at`,
	`updated_at`
)
SELECT
	'pav_' || rowid,
	`product_id`,
	`attribute_id`,
	`text_value`,
	`number_value`,
	`boolean_value`,
	`option_id`,
	0,
	`created_at`,
	`updated_at`
FROM `product_attribute_values_old`;
--> statement-breakpoint
DROP TABLE `product_attribute_values_old`;
--> statement-breakpoint
CREATE INDEX `product_attribute_values_product_attribute_idx` ON `product_attribute_values` (`product_id`,`attribute_id`);
--> statement-breakpoint
CREATE INDEX `product_attribute_values_attribute_id_idx` ON `product_attribute_values` (`attribute_id`);
--> statement-breakpoint
CREATE INDEX `product_attribute_values_option_id_idx` ON `product_attribute_values` (`option_id`);
--> statement-breakpoint
DROP INDEX `variant_attribute_overrides_variant_attribute_idx`;
--> statement-breakpoint
ALTER TABLE `variant_attribute_overrides` RENAME TO `variant_attribute_overrides_old`;
--> statement-breakpoint
CREATE TABLE `variant_attribute_overrides` (
	`id` text PRIMARY KEY NOT NULL,
	`variant_id` text NOT NULL,
	`attribute_id` text NOT NULL,
	`text_value` text,
	`number_value` real,
	`boolean_value` integer,
	`option_id` text,
	`sort_order` integer DEFAULT 0 NOT NULL,
	`created_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	FOREIGN KEY (`variant_id`) REFERENCES `variants`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`attribute_id`) REFERENCES `attributes`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`option_id`) REFERENCES `attribute_options`(`id`) ON UPDATE no action ON DELETE restrict
);
--> statement-breakpoint
INSERT INTO `variant_attribute_overrides` (
	`id`,
	`variant_id`,
	`attribute_id`,
	`text_value`,
	`number_value`,
	`boolean_value`,
	`option_id`,
	`sort_order`,
	`created_at`,
	`updated_at`
)
SELECT
	'vao_' || rowid,
	`variant_id`,
	`attribute_id`,
	`text_value`,
	`number_value`,
	`boolean_value`,
	`option_id`,
	0,
	`created_at`,
	`updated_at`
FROM `variant_attribute_overrides_old`;
--> statement-breakpoint
DROP TABLE `variant_attribute_overrides_old`;
--> statement-breakpoint
CREATE INDEX `variant_attribute_overrides_variant_attribute_idx` ON `variant_attribute_overrides` (`variant_id`,`attribute_id`);
--> statement-breakpoint
CREATE INDEX `variant_attribute_overrides_attribute_id_idx` ON `variant_attribute_overrides` (`attribute_id`);
--> statement-breakpoint
CREATE INDEX `variant_attribute_overrides_option_id_idx` ON `variant_attribute_overrides` (`option_id`);
