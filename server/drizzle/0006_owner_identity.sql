ALTER TABLE "businesses"
  ADD COLUMN IF NOT EXISTS "owner_face_doc" text,
  ADD COLUMN IF NOT EXISTS "owner_nik" text,
  ADD COLUMN IF NOT EXISTS "owner_birth_date" text,
  ADD COLUMN IF NOT EXISTS "owner_address" text;
