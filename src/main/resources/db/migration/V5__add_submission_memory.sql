-- Stores the observed peak resident memory of the Java process in KiB.
-- NULL means no measurement is available, including older submissions.
ALTER TABLE submissions
    ADD COLUMN memory_kb BIGINT
    CHECK (memory_kb > 0);
