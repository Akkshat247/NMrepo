-- ============================================================
--  Quicker Notes — MySQL schema
--  Run with:  mysql -u root -p < schema.sql
--  (or use `npm run db:init` which executes this file for you)
-- ============================================================

CREATE DATABASE IF NOT EXISTS quicker_notes
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE quicker_notes;

-- ─── Users ──────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS users (
  id            INT UNSIGNED      NOT NULL AUTO_INCREMENT,
  name          VARCHAR(120)      NOT NULL,
  email         VARCHAR(190)      NOT NULL,
  password_hash VARCHAR(255)      NOT NULL,
  -- Set to 1 once the user's default tag set has been seeded (so we don't
  -- recreate defaults after they intentionally delete them).
  tags_seeded   TINYINT(1)        NOT NULL DEFAULT 0,
  created_at    TIMESTAMP         NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_users_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ─── Tags ───────────────────────────────────────────────────
-- Per-user labels. A note may reference at most one tag (notes.tag_id).
CREATE TABLE IF NOT EXISTS tags (
  id         INT UNSIGNED   NOT NULL AUTO_INCREMENT,
  user_id    INT UNSIGNED   NOT NULL,
  name       VARCHAR(40)    NOT NULL,
  color      VARCHAR(9)     NOT NULL DEFAULT '#FCE38A',
  created_at TIMESTAMP      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_tags_user_name (user_id, name),
  CONSTRAINT fk_tags_user
    FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ─── Notes ──────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS notes (
  id         INT UNSIGNED   NOT NULL AUTO_INCREMENT,
  user_id    INT UNSIGNED   NOT NULL,
  title      VARCHAR(255)   NOT NULL DEFAULT 'Untitled',
  content    MEDIUMTEXT     NOT NULL,
  -- Pinned notes float to the top of the dashboard regardless of edit time.
  pinned     TINYINT(1)     NOT NULL DEFAULT 0,
  -- Optional single tag. NULL = untagged. Cleared (SET NULL) if the tag is deleted.
  tag_id     INT UNSIGNED   NULL,
  created_at TIMESTAMP      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  -- updated_at is bumped automatically by MySQL on every UPDATE,
  -- which powers the "sort by last modified" feature on the dashboard.
  updated_at TIMESTAMP      NOT NULL DEFAULT CURRENT_TIMESTAMP
                                     ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_notes_user_updated (user_id, pinned, updated_at),
  KEY idx_notes_tag (tag_id),
  CONSTRAINT fk_notes_user
    FOREIGN KEY (user_id) REFERENCES users (id)
    ON DELETE CASCADE,
  CONSTRAINT fk_notes_tag
    FOREIGN KEY (tag_id) REFERENCES tags (id)
    ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
