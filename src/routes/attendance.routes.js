const express = require('express');
const router = express.Router();
const {
  markAttendance, getAttendance, getStudentAttendance,
  updateAttendance, deleteAttendance, getAttendanceReport,
} = require('../controllers/attendance.controller');
const { protect } = require('../middleware/auth.middleware');
const { allowRoles } = require('../middleware/role.middleware');

router.use(protect);

router.post('/mark', allowRoles('admin', 'teacher'), markAttendance);
router.get('/report/:semester', allowRoles('admin', 'teacher'), getAttendanceReport);
router.get('/', allowRoles('admin', 'teacher'), getAttendance);
router.get('/student/:studentId', allowRoles('admin', 'teacher', 'student'), getStudentAttendance);
router.put('/:id', allowRoles('admin', 'teacher'), updateAttendance);
router.delete('/:id', allowRoles('admin'), deleteAttendance);

module.exports = router;
