const asyncHandler = require('express-async-handler');
const { ApiError } = require('@src/utils');
const {
  getAllStudents,
  addNewStudent,
  getStudentDetail,
  setStudentStatus,
  updateStudent,
  removeStudent,
  streamStudentPdfReport
} = require('./students-service');

const handleGetAllStudents = asyncHandler(async (req, res) => {
  const { name, class: className, section, roll } = req.query;
  const students = await getAllStudents({
    name,
    className,
    section,
    roll
  });
  res.json({ students });
});

const handleAddStudent = asyncHandler(async (req, res) => {
  const message = await addNewStudent(req.body);
  res.json(message);
});

const handleUpdateStudent = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const message = await updateStudent({ ...req.body, userId: Number(id) });
  res.json(message);
});

const handleGetStudentDetail = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const student = await getStudentDetail(Number(id));
  res.json(student);
});

const handleStudentStatus = asyncHandler(async (req, res) => {
  const { id: userId } = req.params;
  const { id: reviewerId } = req.user;
  const { status } = req.body;
  const message = await setStudentStatus({
    userId: Number(userId),
    reviewerId,
    status
  });
  res.json(message);
});

const handleDeleteStudent = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const message = await removeStudent(Number(id));
  res.json(message);
});

const handleStudentReportPdf = asyncHandler(async (req, res, next) => {
  const { id } = req.params;
  const { stream, contentType } = await streamStudentPdfReport(
    Number(id),
    req.get('Authorization')
  );
  res.setHeader('Content-Type', contentType || 'application/pdf');
  stream.on('error', () => {
    if (!res.headersSent) {
      next(new ApiError(502, 'PDF stream failed'));
    }
  });
  stream.pipe(res);
});

module.exports = {
  handleGetAllStudents,
  handleGetStudentDetail,
  handleAddStudent,
  handleStudentStatus,
  handleUpdateStudent,
  handleDeleteStudent,
  handleStudentReportPdf
};
