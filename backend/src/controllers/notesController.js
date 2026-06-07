const { pool } = require('../config/db');

/** Shape a DB note row into client JSON. */
function publicNote(row) {
  return {
    id: row.id,
    title: row.title,
    content: row.content,
    pinned: !!row.pinned,
    tagId: row.tag_id ?? null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/**
 * GET /api/notes
 * Returns the current user's notes: pinned first, then by last modified
 * DESCENDING (most-recently-edited first), as shown on the dashboard.
 */
async function listNotes(req, res) {
  const result = await pool.query(
    'SELECT * FROM notes WHERE user_id = $1 ORDER BY pinned DESC, updated_at DESC, id DESC',
    [req.userId]
  );
  return res.json({ notes: result.rows.map(publicNote) });
}

/**
 * GET /api/notes/:id
 */
async function getNote(req, res) {
  const result = await pool.query(
    'SELECT * FROM notes WHERE id = $1 AND user_id = $2',
    [req.params.id, req.userId]
  );
  if (result.rows.length === 0) {
    return res.status(404).json({ error: 'Note not found.' });
  }
  return res.json({ note: publicNote(result.rows[0]) });
}

/**
 * POST /api/notes
 * Body: { title?, content? }  — both optional so the UI can create a blank
 * note instantly and let the user start typing.
 */
async function createNote(req, res) {
  const title = (req.body?.title ?? '').toString().slice(0, 255) || 'Untitled';
  const content = (req.body?.content ?? '').toString();

  const result = await pool.query(
    'INSERT INTO notes (user_id, title, content) VALUES ($1, $2, $3) RETURNING *',
    [req.userId, title, content]
  );
  return res.status(201).json({ note: publicNote(result.rows[0]) });
}

/**
 * PUT /api/notes/:id
 * Body: { title?, content? } — partial updates are fine. Changing the title or
 * content bumps `updated_at` automatically (via the notes_bump_updated_at
 * trigger), which is what drives auto-save + re-sorting on the dashboard.
 */
async function updateNote(req, res) {
  const { id } = req.params;

  const existingResult = await pool.query(
    'SELECT * FROM notes WHERE id = $1 AND user_id = $2',
    [id, req.userId]
  );
  if (existingResult.rows.length === 0) {
    return res.status(404).json({ error: 'Note not found.' });
  }
  const existing = existingResult.rows[0];

  const title = req.body?.title !== undefined
    ? (req.body.title || '').toString().slice(0, 255) || 'Untitled'
    : existing.title;
  const content = req.body?.content !== undefined
    ? (req.body.content || '').toString()
    : existing.content;

  // Avoid a no-op write (which would needlessly bump updated_at and reshuffle
  // the dashboard) when nothing actually changed.
  if (title === existing.title && content === existing.content) {
    return res.json({ note: publicNote(existing) });
  }

  const result = await pool.query(
    'UPDATE notes SET title = $1, content = $2 WHERE id = $3 RETURNING *',
    [title, content, id]
  );
  return res.json({ note: publicNote(result.rows[0]) });
}

/**
 * PATCH /api/notes/:id/pin
 * Body: { pinned: boolean } — toggles the pin flag. `updated_at` stays
 * unchanged (the trigger only bumps it on title/content edits) so pinning
 * doesn't reshuffle the time-sorted order.
 */
async function setPin(req, res) {
  const { id } = req.params;
  const pinned = !!req.body?.pinned;

  const result = await pool.query(
    'UPDATE notes SET pinned = $1 WHERE id = $2 AND user_id = $3 RETURNING *',
    [pinned, id, req.userId]
  );
  if (result.rowCount === 0) {
    return res.status(404).json({ error: 'Note not found.' });
  }
  return res.json({ note: publicNote(result.rows[0]) });
}

/**
 * PATCH /api/notes/:id/tag
 * Body: { tagId: number | null } — assign one tag or clear it (null).
 * `updated_at` stays unchanged (the trigger only bumps it on title/content
 * edits) so tagging doesn't reshuffle the time-sorted order.
 */
async function setTag(req, res) {
  const { id } = req.params;
  const raw = req.body?.tagId;
  const tagId = raw === null || raw === undefined || raw === '' ? null : Number(raw);

  if (tagId !== null) {
    if (!Number.isInteger(tagId)) return res.status(400).json({ error: 'Invalid tag.' });
    const t = await pool.query('SELECT id FROM tags WHERE id = $1 AND user_id = $2', [tagId, req.userId]);
    if (t.rows.length === 0) return res.status(400).json({ error: 'Unknown tag.' });
  }

  const result = await pool.query(
    'UPDATE notes SET tag_id = $1 WHERE id = $2 AND user_id = $3 RETURNING *',
    [tagId, id, req.userId]
  );
  if (result.rowCount === 0) return res.status(404).json({ error: 'Note not found.' });

  return res.json({ note: publicNote(result.rows[0]) });
}

/**
 * DELETE /api/notes/:id
 */
async function deleteNote(req, res) {
  const result = await pool.query(
    'DELETE FROM notes WHERE id = $1 AND user_id = $2',
    [req.params.id, req.userId]
  );
  if (result.rowCount === 0) {
    return res.status(404).json({ error: 'Note not found.' });
  }
  return res.json({ ok: true, id: Number(req.params.id) });
}

module.exports = { listNotes, getNote, createNote, updateNote, setPin, setTag, deleteNote };
