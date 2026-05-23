ALTER TABLE `attributes` ADD `value_type` text DEFAULT 'text' NOT NULL;
--> statement-breakpoint
ALTER TABLE `attributes` ADD `unit` text;
--> statement-breakpoint
CREATE TABLE `product_attribute_values` (
	`product_id` text NOT NULL,
	`attribute_id` text NOT NULL,
	`text_value` text,
	`number_value` real,
	`boolean_value` integer,
	`option_id` text,
	`created_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	FOREIGN KEY (`product_id`) REFERENCES `products`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`attribute_id`) REFERENCES `attributes`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`option_id`) REFERENCES `attribute_options`(`id`) ON UPDATE no action ON DELETE restrict
);
--> statement-breakpoint
CREATE UNIQUE INDEX `product_attribute_values_product_attribute_idx` ON `product_attribute_values` (`product_id`,`attribute_id`);
--> statement-breakpoint
CREATE INDEX `product_attribute_values_attribute_id_idx` ON `product_attribute_values` (`attribute_id`);
--> statement-breakpoint
CREATE INDEX `product_attribute_values_option_id_idx` ON `product_attribute_values` (`option_id`);
--> statement-breakpoint
CREATE TABLE `variant_attribute_overrides` (
	`variant_id` text NOT NULL,
	`attribute_id` text NOT NULL,
	`text_value` text,
	`number_value` real,
	`boolean_value` integer,
	`option_id` text,
	`created_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	FOREIGN KEY (`variant_id`) REFERENCES `variants`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`attribute_id`) REFERENCES `attributes`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`option_id`) REFERENCES `attribute_options`(`id`) ON UPDATE no action ON DELETE restrict
);
--> statement-breakpoint
CREATE UNIQUE INDEX `variant_attribute_overrides_variant_attribute_idx` ON `variant_attribute_overrides` (`variant_id`,`attribute_id`);
--> statement-breakpoint
CREATE INDEX `variant_attribute_overrides_attribute_id_idx` ON `variant_attribute_overrides` (`attribute_id`);
--> statement-breakpoint
CREATE INDEX `variant_attribute_overrides_option_id_idx` ON `variant_attribute_overrides` (`option_id`);
