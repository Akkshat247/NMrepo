-- ============================================================
--  Quicker Notes — PostgreSQL schema
--  Applied for you by `npm run db:init` (which also creates the
--  database). To run by hand:  psql -d quicker_notes -f schema.sql
-- ============================================================

-- ─── Users ──────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS users (
  id            SERIAL        PRIMARY KEY,
  name          VARCHAR(120)  NOT NULL,
  email         VARCHAR(190)  NOT NULL,
  password_hash VARCHAR(255)  NOT NULL,
  -- Set TRUE once the user's default tag set has been seeded (so we don't
  -- recreate defaults after they intentionally delete them).
  tags_seeded   BOOLEAN       NOT NULL DEFAULT FALSE,
  created_at    TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_users_email UNIQUE (email)
);

-- ─── Tags ───────────────────────────────────────────────────
-- Per-user labels. A note may reference at most one tag (notes.tag_id).
CREATE TABLE IF NOT EXISTS tags (
  id         SERIAL       PRIMARY KEY,
  user_id    INTEGER      NOT NULL,
  name       VARCHAR(40)  NOT NULL,
  color      VARCHAR(9)   NOT NULL DEFAULT '#FCE38A',
  created_at TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_tags_user_name UNIQUE (user_id, name),
  CONSTRAINT fk_tags_user
    FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
);

-- ─── Notes ──────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS notes (
  id         SERIAL        PRIMARY KEY,
  user_id    INTEGER       NOT NULL,
  title      VARCHAR(255)  NOT NULL DEFAULT 'Untitled',
  content    TEXT          NOT NULL,
  -- Pinned notes float to the top of the dashboard regardless of edit time.
  pinned     BOOLEAN       NOT NULL DEFAULT FALSE,
  -- Optional single tag. NULL = untagged. Cleared (SET NULL) if the tag is deleted.
  tag_id     INTEGER       NULL,
  created_at TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  -- updated_at is bumped by the trigger below on every content edit, which
  -- powers the "sort by last modified" feature on the dashboard.
  updated_at TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_notes_user
    FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
  CONSTRAINT fk_notes_tag
    FOREIGN KEY (tag_id) REFERENCES tags (id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_notes_user_updated ON notes (user_id, pinned, updated_at);
CREATE INDEX IF NOT EXISTS idx_notes_tag ON notes (tag_id);

-- ─── updated_at auto-bump ───────────────────────────────────
-- PostgreSQL has no MySQL-style `ON UPDATE CURRENT_TIMESTAMP`, so this trigger
-- stamps updated_at whenever a note's title or content changes. We key it on
-- those two columns specifically so pin/tag changes (setPin/setTag) DON'T
-- reshuffle the dashboard's time sort — matching the previous MySQL behaviour.
CREATE OR REPLACE FUNCTION notes_bump_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  IF (NEW.title, NEW.content) IS DISTINCT FROM (OLD.title, OLD.content) THEN
    NEW.updated_at := CURRENT_TIMESTAMP;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_notes_bump_updated_at ON notes;
CREATE TRIGGER trg_notes_bump_updated_at
  BEFORE UPDATE ON notes
  FOR EACH ROW
  EXECUTE FUNCTION notes_bump_updated_at();
