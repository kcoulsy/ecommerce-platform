CREATE TABLE `wishlists` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`customer_id` text,
	`name` text DEFAULT 'Wishlist' NOT NULL,
	`is_default` integer DEFAULT false NOT NULL,
	`visibility` text DEFAULT 'private' NOT NULL,
	`share_token` text,
	`created_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`customer_id`) REFERENCES `customers`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `wishlists_user_id_idx` ON `wishlists` (`user_id`);
--> statement-breakpoint
CREATE INDEX `wishlists_customer_id_idx` ON `wishlists` (`customer_id`);
--> statement-breakpoint
CREATE UNIQUE INDEX `wishlists_share_token_idx` ON `wishlists` (`share_token`);
--> statement-breakpoint
CREATE TABLE `wishlist_items` (
	`id` text PRIMARY KEY NOT NULL,
	`wishlist_id` text NOT NULL,
	`product_id` text NOT NULL,
	`variant_id` text,
	`note` text,
	`created_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	FOREIGN KEY (`wishlist_id`) REFERENCES `wishlists`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`product_id`) REFERENCES `products`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`variant_id`) REFERENCES `variants`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `wishlist_items_wishlist_id_idx` ON `wishlist_items` (`wishlist_id`);
--> statement-breakpoint
CREATE INDEX `wishlist_items_product_id_idx` ON `wishlist_items` (`product_id`);
--> statement-breakpoint
CREATE INDEX `wishlist_items_variant_id_idx` ON `wishlist_items` (`variant_id`);
--> statement-breakpoint
CREATE UNIQUE INDEX `wishlist_items_wishlist_product_variant_idx` ON `wishlist_items` (`wishlist_id`,`product_id`,`variant_id`);
