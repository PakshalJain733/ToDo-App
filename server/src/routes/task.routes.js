const express = require('express');
const taskController = require('../controllers/task.controller');
const validate = require('../middleware/validate');
const { requireAuth } = require('../middleware/auth');
const {
  listTasksSchema,
  createTaskSchema,
  updateTaskSchema,
  taskIdSchema,
} = require('../validators/task.validator');

const router = express.Router();

router.use(requireAuth);

router.get('/', validate(listTasksSchema), taskController.listTasks);
router.post('/', validate(createTaskSchema), taskController.createTask);
router.get('/:id', validate(taskIdSchema), taskController.getTask);
router.patch('/:id', validate(updateTaskSchema), taskController.updateTask);
router.patch('/:id/toggle', validate(taskIdSchema), taskController.toggleTask);
router.delete('/:id', validate(taskIdSchema), taskController.deleteTask);

module.exports = router;
