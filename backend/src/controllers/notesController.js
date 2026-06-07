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
  const [rows] = await pool.query(
    'SELECT * FROM notes WHERE user_id = ? ORDER BY pinned DESC, updated_at DESC, id DESC',
    [req.userId]
  );
  return res.json({ notes: rows.map(publicNote) });
}

/**
 * GET /api/notes/:id
 */
async function getNote(req, res) {
  const [rows] = await pool.query(
    'SELECT * FROM notes WHERE id = ? AND user_id = ?',
    [req.params.id, req.userId]
  );
  if (rows.length === 0) {
    return res.status(404).json({ error: 'Note not found.' });
  }
  return res.json({ note: publicNote(rows[0]) });
}

/**
 * POST /api/notes
 * Body: { title?, content? }  — both optional so the UI can create a blank
 * note instantly and let the user start typing.
 */
async function createNote(req, res) {
  const title = (req.body?.title ?? '').toString().slice(0, 255) || 'Untitled';
  const content = (req.body?.content ?? '').toString();

  const [result] = await pool.query(
    'INSERT INTO notes (user_id, title, content) VALUES (?, ?, ?)',
    [req.userId, title, content]
  );
  const [rows] = await pool.query('SELECT * FROM notes WHERE id = ?', [result.insertId]);
  return res.status(201).json({ note: publicNote(rows[0]) });
}

/**
 * PUT /api/notes/:id
 * Body: { title?, content? } — partial updates are fine. Touching the row
 * bumps `updated_at` automatically (ON UPDATE CURRENT_TIMESTAMP), which is
 * what drives auto-save + re-sorting on the dashboard.
 */
async function updateNote(req, res) {
  const { id } = req.params;

  const [existingRows] = await pool.query(
    'SELECT * FROM notes WHERE id = ? AND user_id = ?',
    [id, req.userId]
  );
  if (existingRows.length === 0) {
    return res.status(404).json({ error: 'Note not found.' });
  }
  const existing = existingRows[0];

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

  await pool.query('UPDATE notes SET title = ?, content = ? WHERE id = ?', [title, content, id]);
  const [rows] = await pool.query('SELECT * FROM notes WHERE id = ?', [id]);
  return res.json({ note: publicNote(rows[0]) });
}

/**
 * PATCH /api/notes/:id/pin
 * Body: { pinned: boolean } — toggles the pin flag. We explicitly keep
 * `updated_at` unchanged so pinning doesn't reshuffle the time-sorted order.
 */
async function setPin(req, res) {
  const { id } = req.params;
  const pinned = req.body?.pinned ? 1 : 0;

  const [result] = await pool.query(
    'UPDATE notes SET pinned = ?, updated_at = updated_at WHERE id = ? AND user_id = ?',
    [pinned, id, req.userId]
  );
  if (result.affectedRows === 0) {
    return res.status(404).json({ error: 'Note not found.' });
  }
  const [rows] = await pool.query('SELECT * FROM notes WHERE id = ?', [id]);
  return res.json({ note: publicNote(rows[0]) });
}

/**
 * PATCH /api/notes/:id/tag
 * Body: { tagId: number | null } — assign one tag or clear it (null). We keep
 * `updated_at` unchanged so tagging doesn't reshuffle the time-sorted order.
 */
async function setTag(req, res) {
  const { id } = req.params;
  const raw = req.body?.tagId;
  const tagId = raw === null || raw === undefined || raw === '' ? null : Number(raw);

  if (tagId !== null) {
    if (!Number.isInteger(tagId)) return res.status(400).json({ error: 'Invalid tag.' });
    const [t] = await pool.query('SELECT id FROM tags WHERE id = ? AND user_id = ?', [tagId, req.userId]);
    if (t.length === 0) return res.status(400).json({ error: 'Unknown tag.' });
  }

  const [result] = await pool.query(
    'UPDATE notes SET tag_id = ?, updated_at = updated_at WHERE id = ? AND user_id = ?',
    [tagId, id, req.userId]
  );
  if (result.affectedRows === 0) return res.status(404).json({ error: 'Note not found.' });

  const [rows] = await pool.query('SELECT * FROM notes WHERE id = ?', [id]);
  return res.json({ note: publicNote(rows[0]) });
}

/**
 * DELETE /api/notes/:id
 */
async function deleteNote(req, res) {
  const [result] = await pool.query(
    'DELETE FROM notes WHERE id = ? AND user_id = ?',
    [req.params.id, req.userId]
  );
  if (result.affectedRows === 0) {
    return res.status(404).json({ error: 'Note not found.' });
  }
  return res.json({ ok: true, id: Number(req.params.id) });
}

module.exports = { listNotes, getNote, createNote, updateNote, setPin, setTag, deleteNote };
