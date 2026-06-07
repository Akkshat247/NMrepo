const express = require('express');
const {
  listNotes,
  getNote,
  createNote,
  updateNote,
  setPin,
  setTag,
  deleteNote,
} = require('../controllers/notesController');
const { requireAuth } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');

const router = express.Router();

// Every notes route is scoped to the authenticated user.
router.use(requireAuth);

router.get('/', asyncHandler(listNotes));
router.post('/', asyncHandler(createNote));
router.get('/:id', asyncHandler(getNote));
router.put('/:id', asyncHandler(updateNote));
router.patch('/:id/pin', asyncHandler(setPin));
router.patch('/:id/tag', asyncHandler(setTag));
router.delete('/:id', asyncHandler(deleteNote));

module.exports = router;
