CREATE TABLE IF NOT EXISTS "consumer_business_visits" (
  "user_id" integer NOT NULL,
  "business_id" integer NOT NULL,
  "last_visited" timestamptz NOT NULL DEFAULT now(),
  "visit_count" integer NOT NULL DEFAULT 1,
  CONSTRAINT "consumer_business_visits_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE,
  CONSTRAINT "consumer_business_visits_business_id_fkey" FOREIGN KEY ("business_id") REFERENCES "businesses"("id") ON DELETE CASCADE,
  CONSTRAINT "consumer_business_visits_pkey" PRIMARY KEY ("user_id", "business_id"),
  CONSTRAINT "consumer_business_visits_count_check" CHECK ("visit_count" > 0)
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_consumer_business_visits_recent" ON "consumer_business_visits" USING btree ("user_id", "last_visited");
