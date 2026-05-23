CREATE TABLE `payment_attempts` (
	`id` text PRIMARY KEY NOT NULL,
	`checkout_session_id` text NOT NULL,
	`order_id` text,
	`provider` text NOT NULL,
	`provider_payment_intent_id` text NOT NULL,
	`provider_client_secret` text,
	`amount` integer NOT NULL,
	`currency` text NOT NULL,
	`status` text DEFAULT 'requires_payment_method' NOT NULL,
	`idempotency_key` text NOT NULL,
	`failure_code` text,
	`failure_message` text,
	`fraud_status` text,
	`metadata` text,
	`created_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	FOREIGN KEY (`checkout_session_id`) REFERENCES `checkout_sessions`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`order_id`) REFERENCES `orders`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `payment_attempts_checkout_session_id_idx` ON `payment_attempts` (`checkout_session_id`);
--> statement-breakpoint
CREATE INDEX `payment_attempts_order_id_idx` ON `payment_attempts` (`order_id`);
--> statement-breakpoint
CREATE UNIQUE INDEX `payment_attempts_provider_intent_idx` ON `payment_attempts` (`provider`,`provider_payment_intent_id`);
--> statement-breakpoint
CREATE UNIQUE INDEX `payment_attempts_idempotency_key_idx` ON `payment_attempts` (`idempotency_key`);
--> statement-breakpoint
CREATE INDEX `payment_attempts_status_created_at_idx` ON `payment_attempts` (`status`,`created_at`);
--> statement-breakpoint
CREATE TABLE `payment_events` (
	`id` text PRIMARY KEY NOT NULL,
	`provider` text NOT NULL,
	`provider_event_id` text NOT NULL,
	`event_type` text NOT NULL,
	`payment_attempt_id` text,
	`order_id` text,
	`payload` text,
	`processing_status` text DEFAULT 'processed' NOT NULL,
	`error_message` text,
	`processed_at` integer,
	`created_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	FOREIGN KEY (`payment_attempt_id`) REFERENCES `payment_attempts`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`order_id`) REFERENCES `orders`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE UNIQUE INDEX `payment_events_provider_event_idx` ON `payment_events` (`provider`,`provider_event_id`);
--> statement-breakpoint
CREATE INDEX `payment_events_payment_attempt_id_idx` ON `payment_events` (`payment_attempt_id`);
--> statement-breakpoint
CREATE INDEX `payment_events_order_id_idx` ON `payment_events` (`order_id`);
--> statement-breakpoint
CREATE INDEX `payment_events_status_created_at_idx` ON `payment_events` (`processing_status`,`created_at`);
--> statement-breakpoint
CREATE TABLE `promotions` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`status` text DEFAULT 'active' NOT NULL,
	`discount_type` text NOT NULL,
	`discount_value` integer NOT NULL,
	`currency` text,
	`minimum_subtotal` integer DEFAULT 0 NOT NULL,
	`starts_at` integer,
	`ends_at` integer,
	`usage_limit` integer,
	`usage_count` integer DEFAULT 0 NOT NULL,
	`created_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch() * 1000) NOT NULL
);
--> statement-breakpoint
CREATE INDEX `promotions_status_idx` ON `promotions` (`status`);
--> statement-breakpoint
CREATE INDEX `promotions_schedule_idx` ON `promotions` (`starts_at`,`ends_at`);
--> statement-breakpoint
CREATE TABLE `promotion_coupons` (
	`id` text PRIMARY KEY NOT NULL,
	`promotion_id` text NOT NULL,
	`code` text NOT NULL,
	`status` text DEFAULT 'active' NOT NULL,
	`usage_limit` integer,
	`usage_count` integer DEFAULT 0 NOT NULL,
	`created_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	FOREIGN KEY (`promotion_id`) REFERENCES `promotions`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `promotion_coupons_code_idx` ON `promotion_coupons` (`code`);
--> statement-breakpoint
CREATE INDEX `promotion_coupons_promotion_id_idx` ON `promotion_coupons` (`promotion_id`);
--> statement-breakpoint
CREATE INDEX `promotion_coupons_status_idx` ON `promotion_coupons` (`status`);
--> statement-breakpoint
CREATE TABLE `refunds` (
	`id` text PRIMARY KEY NOT NULL,
	`order_id` text NOT NULL,
	`provider` text NOT NULL,
	`provider_refund_id` text,
	`amount` integer NOT NULL,
	`currency` text NOT NULL,
	`status` text DEFAULT 'succeeded' NOT NULL,
	`reason` text,
	`restock` integer DEFAULT false NOT NULL,
	`idempotency_key` text NOT NULL,
	`metadata` text,
	`created_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	FOREIGN KEY (`order_id`) REFERENCES `orders`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `refunds_order_id_idx` ON `refunds` (`order_id`);
--> statement-breakpoint
CREATE UNIQUE INDEX `refunds_idempotency_key_idx` ON `refunds` (`idempotency_key`);
--> statement-breakpoint
CREATE UNIQUE INDEX `refunds_provider_refund_idx` ON `refunds` (`provider`,`provider_refund_id`);
--> statement-breakpoint
CREATE INDEX `refunds_status_created_at_idx` ON `refunds` (`status`,`created_at`);
--> statement-breakpoint
CREATE TABLE `refund_items` (
	`id` text PRIMARY KEY NOT NULL,
	`refund_id` text NOT NULL,
	`order_item_id` text NOT NULL,
	`quantity` integer NOT NULL,
	`amount` integer NOT NULL,
	`restock` integer DEFAULT false NOT NULL,
	`created_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	FOREIGN KEY (`refund_id`) REFERENCES `refunds`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`order_item_id`) REFERENCES `order_items`(`id`) ON UPDATE no action ON DELETE restrict
);
--> statement-breakpoint
CREATE INDEX `refund_items_refund_id_idx` ON `refund_items` (`refund_id`);
--> statement-breakpoint
CREATE INDEX `refund_items_order_item_id_idx` ON `refund_items` (`order_item_id`);
--> statement-breakpoint
CREATE TABLE `worker_runs` (
	`id` text PRIMARY KEY NOT NULL,
	`job_name` text NOT NULL,
	`status` text DEFAULT 'running' NOT NULL,
	`processed_count` integer DEFAULT 0 NOT NULL,
	`failed_count` integer DEFAULT 0 NOT NULL,
	`error_message` text,
	`started_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	`finished_at` integer,
	`created_at` integer DEFAULT (unixepoch() * 1000) NOT NULL
);
--> statement-breakpoint
CREATE INDEX `worker_runs_job_status_idx` ON `worker_runs` (`job_name`,`status`);
--> statement-breakpoint
CREATE INDEX `worker_runs_started_at_idx` ON `worker_runs` (`started_at`);
