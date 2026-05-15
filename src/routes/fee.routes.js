const express = require('express');
const router = express.Router();
const {
  createFee, getAllFees, getStudentFees, getDues,
  recordPayment, updateFee, deleteFee, getFeeReceipt,
} = require('../controllers/fee.controller');
const { protect } = require('../middleware/auth.middleware');
const { allowRoles } = require('../middleware/role.middleware');

router.use(protect);

router.post('/', allowRoles('admin'), createFee);
router.get('/dues', allowRoles('admin'), getDues);
router.get('/', allowRoles('admin'), getAllFees);
router.get('/student/:studentId', allowRoles('admin', 'student'), getStudentFees);
router.put('/:id/pay', allowRoles('admin'), recordPayment);
router.get('/:id/receipt', allowRoles('admin', 'student'), getFeeReceipt);
router.put('/:id', allowRoles('admin'), updateFee);
router.delete('/:id', allowRoles('admin'), deleteFee);

module.exports = router;
