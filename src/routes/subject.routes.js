const express = require('express');
const router = express.Router();
const {
  getSubjects,
  getSubjectById,
  createSubject,
  updateSubject,
  deleteSubject,
  bulkCreateSubjects,
} = require('../controllers/subject.controller');
const { protect } = require('../middleware/auth.middleware');
const { allowRoles } = require('../middleware/role.middleware');

router.use(protect);

router.get('/', allowRoles('admin', 'teacher', 'student'), getSubjects);
router.post('/bulk', allowRoles('admin'), bulkCreateSubjects);
router.post('/', allowRoles('admin'), createSubject);
router.get('/:id', allowRoles('admin', 'teacher', 'student'), getSubjectById);
router.put('/:id', allowRoles('admin'), updateSubject);
router.delete('/:id', allowRoles('admin'), deleteSubject);

module.exports = router;
