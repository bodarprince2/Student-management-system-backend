const mongoose = require('mongoose');

const computeGrade = (obtained, max) => {
  const pct = (obtained / max) * 100;
  if (pct >= 90) return 'A+';
  if (pct >= 80) return 'A';
  if (pct >= 70) return 'B';
  if (pct >= 60) return 'C';
  if (pct >= 50) return 'D';
  return 'F';
};

const markSchema = new mongoose.Schema(
  {
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Student', required: true },
    subjectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Subject' },
    subject: { type: String, required: [true, 'Subject is required'], trim: true },
    subjectCode: { type: String, trim: true, uppercase: true },
    semester: { type: Number, required: [true, 'Semester is required'], min: 1, max: 6 },
    examType: {
      type: String,
      enum: ['internal', 'midterm', 'final', 'practical'],
      required: [true, 'Exam type is required'],
    },
    maxMarks: { type: Number, required: [true, 'Max marks is required'], min: 1 },
    obtainedMarks: {
      type: Number,
      required: [true, 'Obtained marks is required'],
      min: 0,
      validate: {
        validator: function (v) { return v <= this.maxMarks; },
        message: 'Obtained marks cannot exceed max marks',
      },
    },
    percentage: { type: Number },
    grade: { type: String },
    remarks: { type: String, trim: true },
    enteredBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    examDate: { type: Date },
  },
  { timestamps: true }
);

// One record per (student, subject, semester, examType) — prevents duplicates
markSchema.index(
  { studentId: 1, subject: 1, semester: 1, examType: 1 },
  { unique: true }
);

markSchema.pre('save', function (next) {
  this.percentage = Number(((this.obtainedMarks / this.maxMarks) * 100).toFixed(2));
  this.grade = computeGrade(this.obtainedMarks, this.maxMarks);
  this.remarks = this.obtainedMarks >= this.maxMarks * 0.4 ? 'Pass' : 'Fail';
  next();
});

module.exports = mongoose.model('Mark', markSchema);
