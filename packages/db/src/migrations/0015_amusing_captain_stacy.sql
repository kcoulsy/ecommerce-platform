CREATE TABLE `marketing_contacts` (
	`id` text PRIMARY KEY NOT NULL,
	`email` text NOT NULL,
	`normalized_email` text NOT NULL,
	`name` text,
	`phone` text,
	`user_id` text,
	`accepts_marketing_email` integer DEFAULT false NOT NULL,
	`accepts_marketing_sms` integer DEFAULT false NOT NULL,
	`marketing_consent_at` integer,
	`marketing_consent_source` text,
	`created_at` integer DEFAULT (cast((julianday('now') - 2440587.5)*86400000 as integer)) NOT NULL,
	`updated_at` integer DEFAULT (cast((julianday('now') - 2440587.5)*86400000 as integer)) NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE UNIQUE INDEX `marketing_contacts_normalized_email_idx` ON `marketing_contacts` (`normalized_email`);--> statement-breakpoint
CREATE INDEX `marketing_contacts_user_id_idx` ON `marketing_contacts` (`user_id`);--> statement-breakpoint
CREATE INDEX `marketing_contacts_created_at_idx` ON `marketing_contacts` (`created_at`);