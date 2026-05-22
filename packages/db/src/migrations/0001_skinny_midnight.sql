CREATE TABLE `inventory_adjustments` (
	`id` text PRIMARY KEY NOT NULL,
	`variant_id` text NOT NULL,
	`delta` integer NOT NULL,
	`reason` text NOT NULL,
	`note` text,
	`actor_id` text,
	`quantity_on_hand_before` integer NOT NULL,
	`quantity_on_hand_after` integer NOT NULL,
	`created_at` integer DEFAULT (cast((julianday('now') - 2440587.5)*86400000 as integer)) NOT NULL,
	FOREIGN KEY (`variant_id`) REFERENCES `variants`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `inventory_adjustments_variant_id_idx` ON `inventory_adjustments` (`variant_id`);--> statement-breakpoint
CREATE INDEX `inventory_adjustments_created_at_idx` ON `inventory_adjustments` (`created_at`);--> statement-breakpoint
CREATE TABLE `inventory_reservations` (
	`id` text PRIMARY KEY NOT NULL,
	`variant_id` text NOT NULL,
	`quantity` integer NOT NULL,
	`status` text DEFAULT 'reserved' NOT NULL,
	`checkout_session_id` text,
	`order_id` text,
	`idempotency_key` text,
	`expires_at` integer NOT NULL,
	`created_at` integer DEFAULT (cast((julianday('now') - 2440587.5)*86400000 as integer)) NOT NULL,
	`updated_at` integer DEFAULT (cast((julianday('now') - 2440587.5)*86400000 as integer)) NOT NULL,
	FOREIGN KEY (`variant_id`) REFERENCES `variants`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `inventory_reservations_variant_id_idx` ON `inventory_reservations` (`variant_id`);--> statement-breakpoint
CREATE INDEX `inventory_reservations_status_expires_at_idx` ON `inventory_reservations` (`status`,`expires_at`);--> statement-breakpoint
CREATE UNIQUE INDEX `inventory_reservations_idempotency_key_idx` ON `inventory_reservations` (`idempotency_key`);