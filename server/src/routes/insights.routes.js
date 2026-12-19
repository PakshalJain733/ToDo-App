const express = require('express');
const insightsController = require('../controllers/insights.controller');
const validate = require('../middleware/validate');
const { requireAuth } = require('../middleware/auth');
const { insightsQuerySchema } = require('../validators/task.validator');

const router = express.Router();

router.use(requireAuth);

router.get('/', validate(insightsQuerySchema), insightsController.getInsights);

module.exports = router;
