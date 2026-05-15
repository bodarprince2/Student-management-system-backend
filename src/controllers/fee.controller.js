const Fee = require('../models/Fee');
const Student = require('../models/Student');

const createFee = async (req, res) => {
  const fee = await Fee.create({ ...req.body, collectedBy: req.user._id });
  res.status(201).json({ success: true, data: fee });
};

const getAllFees = async (req, res) => {
  const { status, semester, feeType } = req.query;
  const filter = {};
  if (status) filter.status = status;
  if (semester) filter.semester = semester;
  if (feeType) filter.feeType = feeType;

  const fees = await Fee.find(filter)
    .populate('studentId', 'fullName rollNumber')
    .populate('collectedBy', 'name')
    .sort({ createdAt: -1 });

  res.json({ success: true, count: fees.length, data: fees });
};

const getStudentFees = async (req, res) => {
  const { studentId } = req.params;

  if (req.user.role === 'student') {
    const own = await Student.findOne({ userId: req.user._id });
    if (!own || own._id.toString() !== studentId) {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }
  }

  const fees = await Fee.find({ studentId }).sort({ createdAt: -1 });
  const totalDue = fees.filter(f => f.status !== 'paid').reduce((s, f) => s + (f.totalAmount - f.paidAmount), 0);

  res.json({ success: true, count: fees.length, totalDue, data: fees });
};

const getDues = async (req, res) => {
  const fees = await Fee.find({ status: { $in: ['unpaid', 'partial'] } })
    .populate('studentId', 'fullName rollNumber semester')
    .sort({ dueDate: 1 });
  res.json({ success: true, count: fees.length, data: fees });
};

const recordPayment = async (req, res) => {
  const { amount, transactionId, paymentDate } = req.body;
  if (!amount) return res.status(400).json({ success: false, message: 'Amount is required' });

  const fee = await Fee.findById(req.params.id);
  if (!fee) return res.status(404).json({ success: false, message: 'Fee record not found' });

  fee.paidAmount = Math.min(fee.paidAmount + Number(amount), fee.totalAmount);
  if (transactionId) fee.transactionId = transactionId;
  fee.paymentDate = paymentDate ? new Date(paymentDate) : new Date();
  fee.collectedBy = req.user._id;

  await fee.save();
  res.json({ success: true, data: fee });
};

const updateFee = async (req, res) => {
  const fee = await Fee.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
  if (!fee) return res.status(404).json({ success: false, message: 'Fee record not found' });
  res.json({ success: true, data: fee });
};

const deleteFee = async (req, res) => {
  const fee = await Fee.findByIdAndDelete(req.params.id);
  if (!fee) return res.status(404).json({ success: false, message: 'Fee record not found' });
  res.json({ success: true, message: 'Fee record deleted' });
};

const getFeeReceipt = async (req, res) => {
  const fee = await Fee.findById(req.params.id)
    .populate({ path: 'studentId', populate: { path: 'userId', select: 'name email' } })
    .populate('collectedBy', 'name');
  if (!fee) return res.status(404).json({ success: false, message: 'Fee record not found' });

  if (req.user.role === 'student') {
    const own = await Student.findOne({ userId: req.user._id });
    if (!own || own._id.toString() !== fee.studentId._id.toString()) {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }
  }

  res.json({ success: true, data: fee });
};

module.exports = { createFee, getAllFees, getStudentFees, getDues, recordPayment, updateFee, deleteFee, getFeeReceipt };
