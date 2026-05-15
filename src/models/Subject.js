const mongoose = require('mongoose');

const subjectSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: [true, 'Subject code is required'],
      unique: true,
      uppercase: true,
      trim: true,
    },
    name: { type: String, required: [true, 'Subject name is required'], trim: true },
    semester: {
      type: Number,
      required: [true, 'Semester is required'],
      min: 1,
      max: 6,
    },
    credits: { type: Number, default: 4, min: 1, max: 10 },
    type: {
      type: String,
      enum: ['theory', 'practical', 'project'],
      default: 'theory',
    },
    department: { type: String, default: 'BCA', trim: true, uppercase: true },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

subjectSchema.index({ semester: 1, name: 1 });

module.exports = mongoose.model('Subject', subjectSchema);
