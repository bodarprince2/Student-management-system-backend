const express = require('express');
const router = express.Router();
const {
  createMark, bulkCreateMarks, getMarks, getStudentMarks,
  getResultCard, updateMark, deleteMark,
} = require('../controllers/mark.controller');
const { protect } = require('../middleware/auth.middleware');
const { allowRoles } = require('../middleware/role.middleware');

router.use(protect);

router.post('/bulk', allowRoles('admin', 'teacher'), bulkCreateMarks);
router.post('/', allowRoles('admin', 'teacher'), createMark);
router.get('/', allowRoles('admin', 'teacher'), getMarks);
router.get('/student/:studentId/result-card', allowRoles('admin', 'teacher', 'student'), getResultCard);
router.get('/student/:studentId', allowRoles('admin', 'teacher', 'student'), getStudentMarks);
router.put('/:id', allowRoles('admin', 'teacher'), updateMark);
router.delete('/:id', allowRoles('admin'), deleteMark);

module.exports = router;
