const Attendance = require('../models/Attendance');
const Student = require('../models/Student');

const markAttendance = async (req, res) => {
  const { records, subject, date, semester } = req.body;
  // records: [{ studentId, status }]
  if (!records || !Array.isArray(records) || records.length === 0) {
    return res.status(400).json({ success: false, message: 'records array is required' });
  }

  const ops = records.map(({ studentId, status }) => ({
    updateOne: {
      filter: { studentId, subject, date: new Date(date) },
      update: { $set: { studentId, subject, date: new Date(date), status, semester, markedBy: req.user._id } },
      upsert: true,
    },
  }));

  await Attendance.bulkWrite(ops);
  res.status(201).json({ success: true, message: `Attendance marked for ${records.length} students` });
};

const getAttendance = async (req, res) => {
  const { studentId, subject, from, to, semester } = req.query;
  const filter = {};
  if (studentId) filter.studentId = studentId;
  if (subject) filter.subject = { $regex: subject, $options: 'i' };
  if (semester) filter.semester = semester;
  if (from || to) {
    filter.date = {};
    if (from) filter.date.$gte = new Date(from);
    if (to) filter.date.$lte = new Date(to);
  }

  const records = await Attendance.find(filter)
    .populate('studentId', 'fullName rollNumber')
    .populate('markedBy', 'name')
    .sort({ date: -1 });

  res.json({ success: true, count: records.length, data: records });
};

const getStudentAttendance = async (req, res) => {
  const { studentId } = req.params;
  const { subject } = req.query;

  if (req.user.role === 'student') {
    const own = await Student.findOne({ userId: req.user._id });
    if (!own || own._id.toString() !== studentId) {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }
  }

  const filter = { studentId };
  if (subject) filter.subject = subject;

  const records = await Attendance.find(filter).sort({ date: -1 });

  const total = records.length;
  const present = records.filter(r => r.status === 'present').length;
  const percentage = total > 0 ? ((present / total) * 100).toFixed(2) : 0;

  res.json({ success: true, data: records, summary: { total, present, percentage } });
};

const updateAttendance = async (req, res) => {
  const record = await Attendance.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
  if (!record) return res.status(404).json({ success: false, message: 'Attendance record not found' });
  res.json({ success: true, data: record });
};

const deleteAttendance = async (req, res) => {
  const record = await Attendance.findByIdAndDelete(req.params.id);
  if (!record) return res.status(404).json({ success: false, message: 'Attendance record not found' });
  res.json({ success: true, message: 'Attendance record deleted' });
};

const getAttendanceReport = async (req, res) => {
  const { semester } = req.params;
  const students = await Student.find({ semester, isActive: true }, '_id fullName rollNumber');
  const report = await Promise.all(
    students.map(async (s) => {
      const records = await Attendance.find({ studentId: s._id, semester });
      const total = records.length;
      const present = records.filter(r => r.status === 'present').length;
      return {
        student: { _id: s._id, fullName: s.fullName, rollNumber: s.rollNumber },
        total, present,
        percentage: total > 0 ? ((present / total) * 100).toFixed(2) : 0,
      };
    })
  );
  res.json({ success: true, data: report });
};

module.exports = { markAttendance, getAttendance, getStudentAttendance, updateAttendance, deleteAttendance, getAttendanceReport };
