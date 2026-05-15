const Mark = require('../models/Mark');
const Student = require('../models/Student');
const Subject = require('../models/Subject');

// Resolves either { subjectId } or { subject (name) } to a Subject doc.
// Returns { subject, error }; error is a {status, message} object on failure.
const resolveSubject = async (payload) => {
  if (payload.subjectId) {
    const subject = await Subject.findById(payload.subjectId);
    if (!subject) return { error: { status: 400, message: 'Subject not found for given subjectId' } };
    return { subject };
  }
  if (payload.subject) {
    const subject = await Subject.findOne({
      name: new RegExp(`^${String(payload.subject).trim()}$`, 'i'),
    });
    if (!subject) {
      return {
        error: {
          status: 400,
          message: `Subject "${payload.subject}" is not registered. Please add it under Subjects first.`,
        },
      };
    }
    return { subject };
  }
  return { error: { status: 400, message: 'subject or subjectId is required' } };
};

const buildMarkPayload = (body, subjectDoc, userId) => ({
  studentId: body.studentId,
  subjectId: subjectDoc._id,
  subject: subjectDoc.name,
  subjectCode: subjectDoc.code,
  semester: Number(body.semester ?? subjectDoc.semester),
  examType: body.examType,
  maxMarks: Number(body.maxMarks),
  obtainedMarks: Number(body.obtainedMarks),
  examDate: body.examDate || undefined,
  enteredBy: userId,
});

const createMark = async (req, res) => {
  const { studentId, examType, maxMarks, obtainedMarks } = req.body;
  if (!studentId || !examType || maxMarks == null || obtainedMarks == null) {
    return res.status(400).json({
      success: false,
      message: 'studentId, examType, maxMarks, obtainedMarks are required',
    });
  }

  const student = await Student.findById(studentId);
  if (!student) return res.status(404).json({ success: false, message: 'Student not found' });

  const { subject, error } = await resolveSubject(req.body);
  if (error) return res.status(error.status).json({ success: false, message: error.message });

  const payload = buildMarkPayload(req.body, subject, req.user._id);

  try {
    const mark = await Mark.create(payload);
    return res.status(201).json({ success: true, data: mark });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'A mark for this student, subject, semester and exam type already exists. Edit it instead.',
      });
    }
    throw err;
  }
};

const bulkCreateMarks = async (req, res) => {
  const { marks } = req.body;
  if (!Array.isArray(marks) || marks.length === 0) {
    return res.status(400).json({ success: false, message: 'marks array is required' });
  }

  const results = { created: [], failed: [] };

  for (let i = 0; i < marks.length; i++) {
    const m = marks[i];
    try {
      const { subject, error } = await resolveSubject(m);
      if (error) {
        results.failed.push({ index: i, reason: error.message, input: m });
        continue;
      }
      const payload = buildMarkPayload(m, subject, req.user._id);
      const doc = await Mark.create(payload);
      results.created.push(doc);
    } catch (err) {
      const reason = err.code === 11000
        ? 'Duplicate (same student/subject/semester/examType already exists)'
        : err.message;
      results.failed.push({ index: i, reason, input: m });
    }
  }

  res.status(results.created.length ? 201 : 400).json({
    success: results.created.length > 0,
    createdCount: results.created.length,
    failedCount: results.failed.length,
    data: results.created,
    failed: results.failed,
  });
};

const getMarks = async (req, res) => {
  const { semester, subject, subjectId, examType, studentId } = req.query;
  const filter = {};
  if (semester) filter.semester = Number(semester);
  if (subjectId) filter.subjectId = subjectId;
  if (subject) filter.subject = { $regex: subject, $options: 'i' };
  if (examType) filter.examType = examType;
  if (studentId) filter.studentId = studentId;

  const marks = await Mark.find(filter)
    .populate('studentId', 'fullName rollNumber semester')
    .populate('subjectId', 'code name credits type')
    .populate('enteredBy', 'name')
    .sort({ createdAt: -1 });

  res.json({ success: true, count: marks.length, data: marks });
};

const assertStudentSelfOrStaff = async (req, studentId) => {
  if (req.user.role === 'student') {
    const own = await Student.findOne({ userId: req.user._id });
    if (!own || own._id.toString() !== studentId) {
      return { ok: false, status: 403, message: 'Access denied' };
    }
  }
  return { ok: true };
};

const getStudentMarks = async (req, res) => {
  const { studentId } = req.params;
  const auth = await assertStudentSelfOrStaff(req, studentId);
  if (!auth.ok) return res.status(auth.status).json({ success: false, message: auth.message });

  const marks = await Mark.find({ studentId })
    .populate('subjectId', 'code name credits type')
    .sort({ semester: 1, subject: 1 });
  res.json({ success: true, count: marks.length, data: marks });
};

const getResultCard = async (req, res) => {
  const { studentId } = req.params;
  const auth = await assertStudentSelfOrStaff(req, studentId);
  if (!auth.ok) return res.status(auth.status).json({ success: false, message: auth.message });

  const student = await Student.findById(studentId).populate('userId', 'name email');
  if (!student) return res.status(404).json({ success: false, message: 'Student not found' });

  const marks = await Mark.find({ studentId })
    .populate('subjectId', 'code name credits type')
    .sort({ semester: 1, subject: 1 });

  // Group by semester with per-semester aggregates
  const bySemester = marks.reduce((acc, m) => {
    const sem = `Semester ${m.semester}`;
    if (!acc[sem]) acc[sem] = [];
    acc[sem].push(m);
    return acc;
  }, {});

  const summary = Object.entries(bySemester).map(([sem, list]) => {
    const totalObtained = list.reduce((s, m) => s + m.obtainedMarks, 0);
    const totalMax = list.reduce((s, m) => s + m.maxMarks, 0);
    const pct = totalMax ? Number(((totalObtained / totalMax) * 100).toFixed(2)) : 0;
    return {
      semester: sem,
      totalObtained,
      totalMax,
      percentage: pct,
      status: pct >= 40 ? 'Pass' : 'Fail',
      count: list.length,
    };
  });

  res.json({ success: true, data: { student, resultCard: bySemester, summary } });
};

const updateMark = async (req, res) => {
  const existing = await Mark.findById(req.params.id);
  if (!existing) return res.status(404).json({ success: false, message: 'Mark record not found' });

  // If subject reference changes, re-resolve it
  if (req.body.subject || req.body.subjectId) {
    const { subject, error } = await resolveSubject(req.body);
    if (error) return res.status(error.status).json({ success: false, message: error.message });
    existing.subjectId = subject._id;
    existing.subject = subject.name;
    existing.subjectCode = subject.code;
  }

  const updatable = ['semester', 'examType', 'maxMarks', 'obtainedMarks', 'examDate'];
  for (const key of updatable) {
    if (req.body[key] !== undefined) {
      existing[key] = ['semester', 'maxMarks', 'obtainedMarks'].includes(key)
        ? Number(req.body[key])
        : req.body[key];
    }
  }

  try {
    await existing.save();
    res.json({ success: true, data: existing });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'Update would create a duplicate (same student/subject/semester/examType).',
      });
    }
    throw err;
  }
};

const deleteMark = async (req, res) => {
  const mark = await Mark.findByIdAndDelete(req.params.id);
  if (!mark) return res.status(404).json({ success: false, message: 'Mark record not found' });
  res.json({ success: true, message: 'Mark deleted' });
};

module.exports = {
  createMark,
  bulkCreateMarks,
  getMarks,
  getStudentMarks,
  getResultCard,
  updateMark,
  deleteMark,
};
