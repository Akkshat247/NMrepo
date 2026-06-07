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
  const [rows] = await pool.query('SELECT * FROM tags WHERE user_id = ? ORDER BY id ASC', [req.userId]);
  return res.json({ tags: rows.map(publicTag) });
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
    const [result] = await pool.query('INSERT INTO tags (user_id, name, color) VALUES (?, ?, ?)', [
      req.userId,
      name,
      color,
    ]);
    const [rows] = await pool.query('SELECT * FROM tags WHERE id = ?', [result.insertId]);
    return res.status(201).json({ tag: publicTag(rows[0]) });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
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
  const [rows] = await pool.query('SELECT * FROM tags WHERE id = ? AND user_id = ?', [id, req.userId]);
  if (rows.length === 0) return res.status(404).json({ error: 'Tag not found.' });
  const existing = rows[0];

  let name = existing.name;
  if (req.body?.name !== undefined) {
    const c = cleanName(req.body.name);
    if (c.error) return res.status(400).json({ error: c.error });
    name = c.name;
  }
  const color = HEX_RE.test(req.body?.color) ? req.body.color : existing.color;

  try {
    await pool.query('UPDATE tags SET name = ?, color = ? WHERE id = ?', [name, color, id]);
    const [updated] = await pool.query('SELECT * FROM tags WHERE id = ?', [id]);
    return res.json({ tag: publicTag(updated[0]) });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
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
  const [result] = await pool.query('DELETE FROM tags WHERE id = ? AND user_id = ?', [
    req.params.id,
    req.userId,
  ]);
  if (result.affectedRows === 0) return res.status(404).json({ error: 'Tag not found.' });
  return res.json({ ok: true, id: Number(req.params.id) });
}

module.exports = { listTags, createTag, updateTag, deleteTag };
