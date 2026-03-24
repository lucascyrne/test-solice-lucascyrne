const { processDBRequest } = require('@src/utils');
const { db } = require('@src/config');

const getRoleId = async (roleName) => {
  const query = 'SELECT id FROM roles WHERE name ILIKE $1';
  const queryParams = [roleName];
  const { rows } = await processDBRequest({ query, queryParams });
  return rows[0].id;
};

const findAllStudents = async (payload) => {
  const { name, className, section, roll } = payload;
  let query = `
        SELECT
            t1.id,
            t1.name,
            t1.email,
            t1.last_login AS "lastLogin",
            t1.is_active AS "systemAccess"
        FROM users t1
        LEFT JOIN user_profiles t3 ON t1.id = t3.user_id
        WHERE t1.role_id = 3`;
  let queryParams = [];
  if (name) {
    query += ` AND t1.name = $${queryParams.length + 1}`;
    queryParams.push(name);
  }
  if (className) {
    query += ` AND t3.class_name = $${queryParams.length + 1}`;
    queryParams.push(className);
  }
  if (section) {
    query += ` AND t3.section_name = $${queryParams.length + 1}`;
    queryParams.push(section);
  }
  if (roll) {
    query += ` AND t3.roll = $${queryParams.length + 1}`;
    queryParams.push(roll);
  }

  query += ' ORDER BY t1.id';

  const { rows } = await processDBRequest({ query, queryParams });
  return rows;
};

const normalizeProcedureRow = (row) => {
  if (!row) return null;
  const statusVal = row.status;
  const ok = statusVal === true || statusVal === 't';
  return {
    userId: row.userId ?? row.userid,
    status: ok,
    message: row.message ?? null,
    description: row.description ?? null
  };
};

const addOrUpdateStudent = async (payload) => {
  const query = 'SELECT * FROM student_add_update($1::jsonb)';
  const queryParams = [JSON.stringify(payload)];
  const { rows } = await processDBRequest({ query, queryParams });
  return normalizeProcedureRow(rows[0]);
};

const findStudentDetail = async (id) => {
  const query = `
        SELECT
            u.id,
            u.name,
            u.email,
            u.is_active AS "systemAccess",
            p.phone,
            p.gender,
            p.dob,
            p.class_name AS "class",
            p.section_name AS "section",
            p.roll,
            p.father_name AS "fatherName",
            p.father_phone AS "fatherPhone",
            p.mother_name AS "motherName",
            p.mother_phone AS "motherPhone",
            p.guardian_name AS "guardianName",
            p.guardian_phone AS "guardianPhone",
            p.relation_of_guardian as "relationOfGuardian",
            p.current_address AS "currentAddress",
            p.permanent_address AS "permanentAddress",
            p.admission_dt AS "admissionDate",
            r.name as "reporterName"
        FROM users u
        LEFT JOIN user_profiles p ON u.id = p.user_id
        LEFT JOIN users r ON u.reporter_id = r.id
        WHERE u.id = $1`;
  const queryParams = [id];
  const { rows } = await processDBRequest({ query, queryParams });
  return rows[0];
};

const findStudentToSetStatus = async ({ userId, reviewerId, status }) => {
  const now = new Date();
  const query = `
        UPDATE users
        SET
            is_active = $1,
            status_last_reviewed_dt = $2,
            status_last_reviewer_id = $3
        WHERE id = $4
    `;
  const queryParams = [status, now, reviewerId, userId];
  const { rowCount } = await processDBRequest({ query, queryParams });
  return rowCount;
};

const deleteStudentById = async (id) => {
  const client = await db.connect();
  try {
    await client.query('BEGIN');

    await client.query('DELETE FROM user_leave_policy WHERE user_id = $1', [id]);
    await client.query('DELETE FROM user_leaves WHERE user_id = $1', [id]);
    await client.query('UPDATE user_leaves SET approver_id = NULL WHERE approver_id = $1', [id]);

    const adminRes = await client.query(
      'SELECT id FROM users WHERE role_id = 1 ORDER BY id ASC LIMIT 1'
    );
    const fallbackAuthorId = adminRes.rows[0]?.id;
    if (fallbackAuthorId) {
      await client.query('UPDATE notices SET author_id = $1 WHERE author_id = $2', [
        fallbackAuthorId,
        id
      ]);
    } else {
      await client.query('UPDATE notices SET author_id = NULL WHERE author_id = $1', [id]);
    }
    await client.query('UPDATE notices SET reviewer_id = NULL WHERE reviewer_id = $1', [id]);

    await client.query('UPDATE users SET reporter_id = NULL WHERE reporter_id = $1', [id]);
    await client.query(
      'UPDATE users SET status_last_reviewer_id = NULL WHERE status_last_reviewer_id = $1',
      [id]
    );

    await client.query('DELETE FROM class_teachers WHERE teacher_id = $1', [id]);
    await client.query('DELETE FROM user_profiles WHERE user_id = $1', [id]);

    const del = await client.query('DELETE FROM users WHERE id = $1 AND role_id = 3', [id]);

    await client.query('COMMIT');
    return del.rowCount;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
};

module.exports = {
  getRoleId,
  findAllStudents,
  addOrUpdateStudent,
  findStudentDetail,
  findStudentToSetStatus,
  deleteStudentById
};
