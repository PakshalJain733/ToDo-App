const express = require('express');
const authRoutes = require('./auth.routes');
const profileRoutes = require('./profile.routes');
const taskRoutes = require('./task.routes');
const insightsRoutes = require('./insights.routes');
const focusSessionRoutes = require('./focusSession.routes');

const router = express.Router();

router.get('/health', (_req, res) => {
  res.status(200).json({ status: 'ok', service: 'tempo-api' });
});

router.use('/auth', authRoutes);
router.use('/profile', profileRoutes);
router.use('/tasks', taskRoutes);
router.use('/insights', insightsRoutes);
router.use('/focus-sessions', focusSessionRoutes);

module.exports = router;
