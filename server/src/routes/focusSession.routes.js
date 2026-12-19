const express = require('express');
const controller = require('../controllers/focusSession.controller');
const validate = require('../middleware/validate');
const { requireAuth } = require('../middleware/auth');
const {
  createFocusSessionSchema,
  focusSummarySchema,
  focusSessionIdSchema,
} = require('../validators/focusSession.validator');

const router = express.Router();

router.use(requireAuth);

router.post('/', validate(createFocusSessionSchema), controller.createSession);
router.get('/summary', validate(focusSummarySchema), controller.getSummary);
router.delete('/:id', validate(focusSessionIdSchema), controller.deleteSession);

module.exports = router;
