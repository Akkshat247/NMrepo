const { pool } = require('../config/db');

const HEX_RE = /^#([0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/;

function publicTag(row) {
  return { id: row.id, name: row.name, color: row.color };
}

/** Normalize + validate a tag name. Returns the trimmed name or throws a 400. */
function cleanName(raw) {
  const name = (raw ?? '').toString().trim();
  if (!name) return { error: 'Tag name is required.' };
  if (name.length > 40) return { error: 'Tag name must be 40 characters or fewer.' };
  return { name };
}

/**
 * GET /api/tags
 * Returns the user's tags. New users start with none — tags are created
 * explicitly via the tag manager.
 */
async function listTags(req, res) {
  const result = await pool.query('SELECT * FROM tags WHERE user_id = $1 ORDER BY id ASC', [req.userId]);
  return res.json({ tags: result.rows.map(publicTag) });
}

/**
 * POST /api/tags
 * Body: { name, color? }
 */
async function createTag(req, res) {
  const { name, error } = cleanName(req.body?.name);
  if (error) return res.status(400).json({ error });
  const color = HEX_RE.test(req.body?.color) ? req.body.color : '#FCE38A';

  try {
    const result = await pool.query(
      'INSERT INTO tags (user_id, name, color) VALUES ($1, $2, $3) RETURNING *',
      [req.userId, name, color]
    );
    return res.status(201).json({ tag: publicTag(result.rows[0]) });
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({ error: 'You already have a tag with that name.' });
    }
    throw err;
  }
}

/**
 * PUT /api/tags/:id
 * Body: { name?, color? }  — rename and/or recolor.
 */
async function updateTag(req, res) {
  const { id } = req.params;
  const found = await pool.query('SELECT * FROM tags WHERE id = $1 AND user_id = $2', [id, req.userId]);
  if (found.rows.length === 0) return res.status(404).json({ error: 'Tag not found.' });
  const existing = found.rows[0];

  let name = existing.name;
  if (req.body?.name !== undefined) {
    const c = cleanName(req.body.name);
    if (c.error) return res.status(400).json({ error: c.error });
    name = c.name;
  }
  const color = HEX_RE.test(req.body?.color) ? req.body.color : existing.color;

  try {
    const updated = await pool.query(
      'UPDATE tags SET name = $1, color = $2 WHERE id = $3 RETURNING *',
      [name, color, id]
    );
    return res.json({ tag: publicTag(updated.rows[0]) });
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({ error: 'You already have a tag with that name.' });
    }
    throw err;
  }
}

/**
 * DELETE /api/tags/:id
 * Notes that referenced it become untagged (FK ON DELETE SET NULL).
 */
async function deleteTag(req, res) {
  const result = await pool.query('DELETE FROM tags WHERE id = $1 AND user_id = $2', [
    req.params.id,
    req.userId,
  ]);
  if (result.rowCount === 0) return res.status(404).json({ error: 'Tag not found.' });
  return res.json({ ok: true, id: Number(req.params.id) });
}

module.exports = { listTags, createTag, updateTag, deleteTag };
