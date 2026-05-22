CREATE TABLE `checkout_sessions` (
	`id` text PRIMARY KEY NOT NULL,
	`cart_id` text NOT NULL,
	`user_id` text,
	`status` text DEFAULT 'created' NOT NULL,
	`currency` text NOT NULL,
	`coupon_code` text,
	`shipping_address` text,
	`shipping_method` text,
	`subtotal` integer DEFAULT 0 NOT NULL,
	`discount_total` integer DEFAULT 0 NOT NULL,
	`shipping_total` integer DEFAULT 0 NOT NULL,
	`tax_total` integer DEFAULT 0 NOT NULL,
	`total` integer DEFAULT 0 NOT NULL,
	`payment_provider` text,
	`payment_intent_id` text,
	`payment_idempotency_key` text,
	`expires_at` integer NOT NULL,
	`created_at` integer DEFAULT (cast((julianday('now') - 2440587.5)*86400000 as integer)) NOT NULL,
	`updated_at` integer DEFAULT (cast((julianday('now') - 2440587.5)*86400000 as integer)) NOT NULL,
	FOREIGN KEY (`cart_id`) REFERENCES `carts`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `checkout_sessions_cart_id_idx` ON `checkout_sessions` (`cart_id`);--> statement-breakpoint
CREATE INDEX `checkout_sessions_user_status_idx` ON `checkout_sessions` (`user_id`,`status`);--> statement-breakpoint
CREATE UNIQUE INDEX `checkout_sessions_payment_idempotency_key_idx` ON `checkout_sessions` (`payment_idempotency_key`);--> statement-breakpoint
CREATE TABLE `checkout_session_items` (
	`id` text PRIMARY KEY NOT NULL,
	`checkout_session_id` text NOT NULL,
	`cart_item_id` text,
	`variant_id` text NOT NULL,
	`reservation_id` text,
	`quantity` integer NOT NULL,
	`unit_price` integer NOT NULL,
	`currency` text NOT NULL,
	`product_name` text NOT NULL,
	`product_slug` text NOT NULL,
	`variant_sku` text NOT NULL,
	`variant_title` text NOT NULL,
	`image_url` text,
	`created_at` integer DEFAULT (cast((julianday('now') - 2440587.5)*86400000 as integer)) NOT NULL,
	FOREIGN KEY (`checkout_session_id`) REFERENCES `checkout_sessions`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`cart_item_id`) REFERENCES `cart_items`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`variant_id`) REFERENCES `variants`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`reservation_id`) REFERENCES `inventory_reservations`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `checkout_session_items_checkout_session_id_idx` ON `checkout_session_items` (`checkout_session_id`);--> statement-breakpoint
CREATE INDEX `checkout_session_items_variant_id_idx` ON `checkout_session_items` (`variant_id`);--> statement-breakpoint
CREATE INDEX `checkout_session_items_reservation_id_idx` ON `checkout_session_items` (`reservation_id`);
