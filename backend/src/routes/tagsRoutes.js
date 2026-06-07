const express = require('express');
const { listTags, createTag, updateTag, deleteTag } = require('../controllers/tagsController');
const { requireAuth } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');

const router = express.Router();

// Every tags route is scoped to the authenticated user.
router.use(requireAuth);

router.get('/', asyncHandler(listTags));
router.post('/', asyncHandler(createTag));
router.put('/:id', asyncHandler(updateTag));
router.delete('/:id', asyncHandler(deleteTag));

module.exports = router;
