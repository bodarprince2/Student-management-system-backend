const Subject = require('../models/Subject');
const Mark = require('../models/Mark');

const getSubjects = async (req, res) => {
  const { semester, type, search, includeInactive } = req.query;
  const filter = {};
  if (!includeInactive) filter.isActive = true;
  if (semester) filter.semester = Number(semester);
  if (type) filter.type = type;
  if (search) {
    filter.$or = [
      { name: { $regex: search, $options: 'i' } },
      { code: { $regex: search, $options: 'i' } },
    ];
  }

  const subjects = await Subject.find(filter).sort({ semester: 1, name: 1 });
  res.json({ success: true, count: subjects.length, data: subjects });
};

const getSubjectById = async (req, res) => {
  const subject = await Subject.findById(req.params.id);
  if (!subject) return res.status(404).json({ success: false, message: 'Subject not found' });
  res.json({ success: true, data: subject });
};

const createSubject = async (req, res) => {
  const { code, name, semester, credits, type, department } = req.body;

  if (!code || !name || !semester) {
    return res.status(400).json({ success: false, message: 'code, name, and semester are required' });
  }

  const subject = await Subject.create({
    code: String(code).trim().toUpperCase(),
    name: String(name).trim(),
    semester: Number(semester),
    credits: credits ? Number(credits) : undefined,
    type,
    department,
  });

  res.status(201).json({ success: true, data: subject });
};

const updateSubject = async (req, res) => {
  const updates = { ...req.body };
  if (updates.code) updates.code = String(updates.code).trim().toUpperCase();
  if (updates.semester) updates.semester = Number(updates.semester);
  if (updates.credits) updates.credits = Number(updates.credits);

  const subject = await Subject.findByIdAndUpdate(req.params.id, updates, {
    new: true,
    runValidators: true,
  });
  if (!subject) return res.status(404).json({ success: false, message: 'Subject not found' });
  res.json({ success: true, data: subject });
};

const deleteSubject = async (req, res) => {
  const { id } = req.params;
  const subject = await Subject.findById(id);
  if (!subject) return res.status(404).json({ success: false, message: 'Subject not found' });

  const inUse = await Mark.exists({ subject: subject.name });
  if (inUse) {
    subject.isActive = false;
    await subject.save();
    return res.json({
      success: true,
      message: 'Subject is referenced by existing marks — deactivated instead of deleted',
      data: subject,
    });
  }

  await subject.deleteOne();
  res.json({ success: true, message: 'Subject deleted' });
};

const bulkCreateSubjects = async (req, res) => {
  const { subjects } = req.body;
  if (!Array.isArray(subjects) || subjects.length === 0) {
    return res.status(400).json({ success: false, message: 'subjects array is required' });
  }

  const normalized = subjects.map(s => ({
    ...s,
    code: String(s.code || '').trim().toUpperCase(),
    name: String(s.name || '').trim(),
    semester: Number(s.semester),
  }));

  const created = await Subject.insertMany(normalized, { ordered: false }).catch(err => {
    if (err.writeErrors) return err.insertedDocs || [];
    throw err;
  });

  res.status(201).json({ success: true, count: created.length, data: created });
};

module.exports = {
  getSubjects,
  getSubjectById,
  createSubject,
  updateSubject,
  deleteSubject,
  bulkCreateSubjects,
};
