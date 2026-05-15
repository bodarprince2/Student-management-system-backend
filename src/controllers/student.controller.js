const Student = require('../models/Student');
const User = require('../models/User');

const getAllStudents = async (req, res) => {
  const { semester, batch, section, search } = req.query;
  const filter = { isActive: true };
  if (semester) filter.semester = semester;
  if (batch) filter.batch = batch;
  if (section) filter.section = section;
  if (search) filter.fullName = { $regex: search, $options: 'i' };

  const students = await Student.find(filter).populate('userId', 'name email').sort({ rollNumber: 1 });
  res.json({ success: true, count: students.length, data: students });
};

const createStudent = async (req, res) => {
  const {
    name, email, password,
    rollNumber, enrollmentNo, fullName, dateOfBirth, gender,
    phone, address, photo, semester, batch, section,
    guardianName, guardianPhone, admissionDate,
  } = req.body;

  const user = await User.create({ name: name || fullName, email, password: password || 'Student@123', role: 'student' });

  const student = await Student.create({
    userId: user._id,
    rollNumber, enrollmentNo, fullName,
    dateOfBirth, gender, phone, email, address,
    photo, semester, batch, section,
    guardianName, guardianPhone, admissionDate,
  });

  res.status(201).json({ success: true, data: student });
};

const getStudentById = async (req, res) => {
  const { id } = req.params;

  if (req.user.role === 'student') {
    const ownRecord = await Student.findOne({ userId: req.user._id });
    if (!ownRecord || ownRecord._id.toString() !== id) {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }
  }

  const student = await Student.findById(id).populate('userId', 'name email role');
  if (!student) return res.status(404).json({ success: false, message: 'Student not found' });

  res.json({ success: true, data: student });
};

const updateStudent = async (req, res) => {
  const student = await Student.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  });
  if (!student) return res.status(404).json({ success: false, message: 'Student not found' });
  res.json({ success: true, data: student });
};

const deleteStudent = async (req, res) => {
  const student = await Student.findByIdAndUpdate(req.params.id, { isActive: false }, { new: true });
  if (!student) return res.status(404).json({ success: false, message: 'Student not found' });
  res.json({ success: true, message: 'Student deactivated successfully' });
};

const getMyProfile = async (req, res) => {
  const student = await Student.findOne({ userId: req.user._id }).populate('userId', 'name email');
  if (!student) return res.status(404).json({ success: false, message: 'Student profile not found' });
  res.json({ success: true, data: student });
};

module.exports = { getAllStudents, createStudent, getStudentById, updateStudent, deleteStudent, getMyProfile };
