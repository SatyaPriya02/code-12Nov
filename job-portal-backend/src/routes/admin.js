const express = require('express');
const router = express.Router();
const db = require('../db');
const { authenticateJWT, authorizeRole } = require('../middlewares/auth');

router.use(authenticateJWT, authorizeRole('admin'));

router.get('/jobs', async (req, res) => {
  const status = (req.query.status || 'pending').toLowerCase();
  const r = await db.query(
    `SELECT j.*, u.name AS employer_name
     FROM jobs j
     JOIN users u ON u.id = j.employer_id
     WHERE j.status = $1
     ORDER BY j.created_at ASC`,
    [status]
  );
  res.json(r.rows);
});

async function updateStatus(jobId, newStatus, adminId) {
  const jobR = await db.query(`SELECT status FROM jobs WHERE id=$1`, [jobId]);
  if (jobR.rowCount === 0) return null;
  const oldStatus = jobR.rows[0].status;

  const upd = await db.query(
    `UPDATE jobs SET status=$1, updated_at=now() WHERE id=$2 RETURNING *`,
    [newStatus, jobId]
  );
  await db.query(
    `INSERT INTO job_status_history (job_id, changed_by, old_status, new_status, comment)
     VALUES ($1,$2,$3,$4,$5)`,
    [jobId, adminId, oldStatus, newStatus, null]
  );
  return upd.rows[0];
}

router.post('/jobs/:id/approve', async (req, res) => {
  const id = Number(req.params.id);
  const job = await updateStatus(id, 'approved', req.user.id);
  if (!job) return res.status(404).json({ error: 'not found' });
  res.json(job);
});

router.post('/jobs/:id/reject', async (req, res) => {
  const id = Number(req.params.id);
  const job = await updateStatus(id, 'rejected', req.user.id);
  if (!job) return res.status(404).json({ error: 'not found' });
  res.json(job);
});

// ---------------- Employer approvals ----------------
router.get('/employers', async (req, res) => {
  const status = (req.query.status || 'pending').toLowerCase();
  const r = await db.query(
    `SELECT ep.*, e.name as employer_name, e.email as employer_email
     FROM employer_profiles ep
     JOIN employers e ON e.id = ep.employer_id
     WHERE ep.status = $1
     ORDER BY ep.employer_id ASC`,
    [status]
  );
  res.json(r.rows);
});

async function notifyEmployer(employerId, title, message) {
  await db.query(
    `INSERT INTO notifications (user_id, role, title, message) VALUES ($1,'employer',$2,$3)`,
    [employerId, title, message]
  );
}

router.post('/employers/:id/approve', async (req, res) => {
  const employerId = Number(req.params.id);
  const upd = await db.query(
    `UPDATE employer_profiles SET status='approved', reviewed_by=$1, reviewed_at=now() WHERE employer_id=$2 RETURNING *`,
    [req.user.id, employerId]
  );
  if (!upd.rowCount) return res.status(404).json({ error: 'not found' });
  await notifyEmployer(employerId, 'Registration Approved', 'Your employer registration has been approved.');
  res.json(upd.rows[0]);
});

router.post('/employers/:id/reject', async (req, res) => {
  const employerId = Number(req.params.id);
  const upd = await db.query(
    `UPDATE employer_profiles SET status='rejected', reviewed_by=$1, reviewed_at=now() WHERE employer_id=$2 RETURNING *`,
    [req.user.id, employerId]
  );
  if (!upd.rowCount) return res.status(404).json({ error: 'not found' });
  await notifyEmployer(employerId, 'Registration Rejected', 'Your employer registration has been rejected.');
  res.json(upd.rows[0]);
});

module.exports = router;
