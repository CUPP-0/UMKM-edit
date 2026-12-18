ALTER TABLE "reviews" ALTER COLUMN "user_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "reviews" ADD COLUMN IF NOT EXISTS "author_name" varchar(100);--> statement-breakpoint
ALTER TABLE "reviews" ADD COLUMN IF NOT EXISTS "author_email" varchar(254);