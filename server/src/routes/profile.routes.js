const express = require('express');
const profileController = require('../controllers/profile.controller');
const validate = require('../middleware/validate');
const { requireAuth } = require('../middleware/auth');
const { passwordChangeLimiter } = require('../middleware/rateLimit');
const { updateProfileSchema, changePasswordSchema } = require('../validators/profile.validator');

const router = express.Router();

router.use(requireAuth);

router.get('/', profileController.getProfile);
router.patch('/', validate(updateProfileSchema), profileController.updateProfile);
router.patch(
  '/password',
  passwordChangeLimiter,
  validate(changePasswordSchema),
  profileController.changePassword
);

module.exports = router;
