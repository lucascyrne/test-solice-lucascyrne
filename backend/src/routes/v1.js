const express = require('express');
const router = express.Router();

const {
  authenticateToken,
  handle404Error,
  csrfProtection,
  checkApiAccess
} = require('@src/middlewares');
const { studentsRoutes } = require('@src/modules/students/students-router.js');
const { authRoutes } = require('@src/modules/auth/auth-router.js');
const { rpRoutes } = require('@src/modules/roles-and-permissions/rp-router.js');
const { leaveRoutes } = require('@src/modules/leave/leave-router.js');
const { classesRoutes } = require('@src/modules/classes/classes-router.js');
const { classTeacherRoutes } = require('@src/modules/class-teacher/class-teacher-router.js');
const { noticesRoutes } = require('@src/modules/notices/notices-router.js');
const { handleGetAllTeachers } = require('@src/modules/class-teacher/class-teacher-controller.js');
const { staffsRoutes } = require('@src/modules/staffs/staffs-router.js');
const { accountRoutes } = require('@src/modules/account/account-router.js');
const { sectionRoutes } = require('@src/modules/sections/section-router.js');
const { departmentRoutes } = require('@src/modules/departments/department-router.js');
const { handleGetDashboardData } = require('@src/modules/dashboard/dashboard-controller.js');
const { accessControlRoutes } = require('@src/modules/access-control/access-control-router.js');

router.get('/teachers', authenticateToken, csrfProtection, checkApiAccess, handleGetAllTeachers);
router.get('/dashboard', authenticateToken, csrfProtection, checkApiAccess, handleGetDashboardData);
router.use('/access-controls', authenticateToken, csrfProtection, accessControlRoutes);
router.use('/auth', authRoutes);
router.use('/account', authenticateToken, csrfProtection, accountRoutes);
router.use('/leave', authenticateToken, csrfProtection, leaveRoutes);
router.use('/classes', authenticateToken, csrfProtection, classesRoutes);
router.use('/class-teachers', authenticateToken, csrfProtection, classTeacherRoutes);
router.use('/sections', authenticateToken, csrfProtection, sectionRoutes);
router.use('/students', authenticateToken, csrfProtection, studentsRoutes);
router.use('/notices', authenticateToken, csrfProtection, noticesRoutes);
router.use('/staffs', authenticateToken, csrfProtection, staffsRoutes);
router.use('/departments', authenticateToken, csrfProtection, departmentRoutes);
router.use('/roles', authenticateToken, csrfProtection, rpRoutes);
router.use(handle404Error);

module.exports = { v1Routes: router };
