const axios = require('axios');
const { env } = require('@src/config');
const { ApiError, sendAccountVerificationEmail } = require('@src/utils');
const {
  findAllStudents,
  findStudentDetail,
  findStudentToSetStatus,
  addOrUpdateStudent,
  deleteStudentById
} = require('./students-repository');
const { findUserById } = require('@src/shared/repository');

const STUDENT_ROLE_ID = 3;

const checkStudentId = async (id) => {
  const user = await findUserById(id);
  if (!user || Number(user.role_id) !== STUDENT_ROLE_ID) {
    throw new ApiError(404, 'Student not found');
  }
};

const getAllStudents = async (payload) => {
  return findAllStudents(payload);
};

const getStudentDetail = async (id) => {
  await checkStudentId(id);

  const student = await findStudentDetail(id);
  if (!student) {
    throw new ApiError(404, 'Student not found');
  }

  return student;
};

const addNewStudent = async (payload) => {
  const ADD_STUDENT_AND_EMAIL_SEND_SUCCESS =
    'Student added and verification email sent successfully.';
  const ADD_STUDENT_AND_BUT_EMAIL_SEND_FAIL =
    'Student added, but failed to send verification email.';
  try {
    const result = await addOrUpdateStudent(payload);
    if (result.status !== true) {
      const detail =
        result.message ||
        result.description ||
        'Unable to add student. Check class, section, dates, and roll number.';
      throw new ApiError(500, detail);
    }

    try {
      await sendAccountVerificationEmail({ userId: result.userId, userEmail: payload.email });
      return { message: ADD_STUDENT_AND_EMAIL_SEND_SUCCESS };
    } catch (error) {
      return { message: ADD_STUDENT_AND_BUT_EMAIL_SEND_FAIL };
    }
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }
    throw new ApiError(500, 'Unable to add student');
  }
};

const updateStudent = async (payload) => {
  await checkStudentId(payload.userId);

  const result = await addOrUpdateStudent(payload);
  if (result.status !== true) {
    const detail =
      result.message ||
      result.description ||
      'Unable to update student. Check class, section, dates, and roll number.';
    throw new ApiError(500, detail);
  }

  return { message: result.message };
};

const removeStudent = async (id) => {
  await checkStudentId(id);

  const rowCount = await deleteStudentById(id);
  if (rowCount <= 0) {
    throw new ApiError(500, 'Unable to delete student');
  }

  return { message: 'Student deleted successfully' };
};

const setStudentStatus = async ({ userId, reviewerId, status }) => {
  await checkStudentId(userId);

  const affectedRow = await findStudentToSetStatus({ userId, reviewerId, status });
  if (affectedRow <= 0) {
    throw new ApiError(500, 'Unable to disable student');
  }

  return { message: 'Student status changed successfully' };
};

const streamStudentPdfReport = async (studentId, authorizationHeader) => {
  await checkStudentId(studentId);
  const base = env.PDF_REPORT_SERVICE_URL;
  if (!base || !String(base).trim()) {
    throw new ApiError(
      503,
      'PDF report service is not configured. Set PDF_REPORT_SERVICE_URL in the environment.'
    );
  }
  const root = String(base).replace(/\/$/, '');
  const url = `${root}/students/${studentId}/report`;
  const headers = {};
  if (authorizationHeader) {
    headers.Authorization = authorizationHeader;
  }
  try {
    const response = await axios.get(url, {
      responseType: 'stream',
      timeout: 120000,
      headers,
      validateStatus: (status) => status < 500
    });
    if (response.status >= 400) {
      throw new ApiError(response.status, 'PDF report service returned an error');
    }
    return {
      stream: response.data,
      contentType: response.headers['content-type']
    };
  } catch (err) {
    if (err instanceof ApiError) {
      throw err;
    }
    if (err.response && err.response.status) {
      throw new ApiError(err.response.status, 'PDF report service returned an error');
    }
    throw new ApiError(502, 'PDF report service is unreachable');
  }
};

module.exports = {
  getAllStudents,
  getStudentDetail,
  addNewStudent,
  setStudentStatus,
  updateStudent,
  removeStudent,
  streamStudentPdfReport
};
