const express = require('express');
const router = express.Router();
const {
  getAllStudents, createStudent, getStudentById,
  updateStudent, deleteStudent, getMyProfile,
} = require('../controllers/student.controller');
const { protect } = require('../middleware/auth.middleware');
const { allowRoles } = require('../middleware/role.middleware');

router.use(protect);

router.get('/my-profile', allowRoles('student'), getMyProfile);
router.get('/', allowRoles('admin', 'teacher'), getAllStudents);
router.post('/', allowRoles('admin'), createStudent);
router.get('/:id', allowRoles('admin', 'teacher', 'student'), getStudentById);
router.put('/:id', allowRoles('admin'), updateStudent);
router.delete('/:id', allowRoles('admin'), deleteStudent);

module.exports = router;
