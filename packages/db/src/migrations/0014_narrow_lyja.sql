-- No-op baseline migration.
--
-- This snapshot repairs Drizzle's migration metadata after older snapshot files
-- were missing, which caused generate to re-emit already-applied migrations.
SELECT 1;
