const mongoose = require('mongoose');

const feeSchema = new mongoose.Schema(
  {
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Student', required: true },
    semester: { type: Number, required: [true, 'Semester is required'] },
    feeType: {
      type: String,
      enum: ['tuition', 'exam', 'library', 'hostel', 'miscellaneous'],
      required: [true, 'Fee type is required'],
    },
    totalAmount: { type: Number, required: [true, 'Total amount is required'] },
    paidAmount: { type: Number, default: 0 },
    dueDate: { type: Date },
    paymentDate: { type: Date },
    status: {
      type: String,
      enum: ['paid', 'partial', 'unpaid'],
      default: 'unpaid',
    },
    transactionId: { type: String, trim: true },
    collectedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    remarks: { type: String, trim: true },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

feeSchema.virtual('dueAmount').get(function () {
  return this.totalAmount - this.paidAmount;
});

feeSchema.pre('save', function (next) {
  if (this.paidAmount >= this.totalAmount) {
    this.status = 'paid';
  } else if (this.paidAmount > 0) {
    this.status = 'partial';
  } else {
    this.status = 'unpaid';
  }
  next();
});

module.exports = mongoose.model('Fee', feeSchema);
