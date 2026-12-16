-- Test links (QA links that open a page with a fixed experiment variant).
-- The table was only declared in postgres-ddl.ts, which no deployment runs,
-- so databases built from the migrations never had it and every test-link
-- request failed. Same definition as postgres-ddl.ts; IF NOT EXISTS keeps it
-- harmless where the table was created by hand.
CREATE TABLE IF NOT EXISTS test_links (
    id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id   UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    code         TEXT NOT NULL UNIQUE,
    label        TEXT NOT NULL,
    variant      TEXT NOT NULL,
    language     TEXT NOT NULL DEFAULT 'de',
    target_url   TEXT NOT NULL,
    auto_consent BOOLEAN NOT NULL DEFAULT true,
    active       BOOLEAN NOT NULL DEFAULT true,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_test_links_project ON test_links(project_id);
