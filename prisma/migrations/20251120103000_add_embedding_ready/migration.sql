ALTER TABLE "Course"
  ALTER COLUMN "embedding" TYPE vector(768),
  ADD COLUMN "embeddingReady" BOOLEAN NOT NULL DEFAULT false;
