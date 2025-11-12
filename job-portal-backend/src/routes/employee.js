const express = require('express');
const router = express.Router();
const db = require('../db');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { body, validationResult } = require('express-validator');
const { authenticateJWT, authorizeRole } = require('../middlewares/auth');

const JWT_SECRET = process.env.JWT_SECRET || 'dev_secret';

// Signup employee
router.post(
  '/signup',
  body('email').isEmail(),
  // password optional; if missing, we will generate a secure random one
  body('name').notEmpty(),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    let { name, email, password, resume_url, mobile, description } = req.body;
    try {
      if (!password || String(password).length < 6) {
        // generate a random password
        password = Math.random().toString(36).slice(-10) + Date.now().toString(36).slice(-4);
      }
      const hashed = await bcrypt.hash(password, 10);
      const result = await db.query(
        `INSERT INTO employees (name, email, password, resume_url, mobile, description)
         VALUES ($1, $2, $3, $4, $5, $6) RETURNING id, name, email, resume_url, mobile, description, created_at`,
        [name, email, hashed, resume_url || null, mobile || null, description || null]
      );
      res.status(201).json({ employee: result.rows[0] });
    } catch (err) {
      if (err.code === '23505') return res.status(400).json({ error: 'Email already exists' });
      console.error(err);
      res.status(500).json({ error: 'Server error' });
    }
  }
);

// Check if employee has profile details completed
router.get('/profile/status', authenticateJWT, authorizeRole('employee'), async (req, res) => {
  const id = req.user.id;
  try {
    const r = await db.query(
      `SELECT mobile, description, resume_url FROM employees WHERE id=$1`,
      [id]
    );
    if (!r.rowCount) return res.status(404).json({ error: 'not found' });
    const row = r.rows[0];
    const hasProfile = Boolean(row.mobile || row.description || row.resume_url);
    res.json({ hasProfile });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Signin employee
router.post(
  '/signin',
  body('email').isEmail(),
  body('password').notEmpty(),
  async (req, res) => {
    const { email, password } = req.body;
    try {
      const { rows } = await db.query('SELECT id, name, email, password FROM employees WHERE email = $1', [email]);
      if (!rows.length) return res.status(401).json({ error: 'Invalid credentials' });

      const user = rows[0];
      const ok = await bcrypt.compare(password, user.password);
      if (!ok) return res.status(401).json({ error: 'Invalid credentials' });

      const token = jwt.sign({ id: user.id, role: 'employee', email: user.email }, JWT_SECRET, { expiresIn: '7d' });
      res.json({ token, employee: { id: user.id, name: user.name, email: user.email } });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Server error' });
    }
  }
);

module.exports = router;

// Protected employee profile routes
router.use(authenticateJWT, authorizeRole('employee'));

// Update employee profile details after sign-in
router.post(
  '/profile',
  body('mobile').optional({ checkFalsy: true }).isString(),
  body('description').optional({ checkFalsy: true }).isString(),
  body('resume_url').optional({ checkFalsy: true }).isString(),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const { mobile, description, resume_url, name } = req.body;
    const id = req.user.id;
    try {
      const upd = await db.query(
        `UPDATE employees
         SET mobile=COALESCE($1,mobile),
             description=COALESCE($2,description),
             resume_url=COALESCE($3,resume_url),
             name=COALESCE($4,name)
         WHERE id=$5
         RETURNING id, name, email, mobile, description, resume_url, created_at`,
        [mobile || null, description || null, resume_url || null, name || null, id]
      );
      if (!upd.rowCount) return res.status(404).json({ error: 'not found' });
      res.json({ employee: upd.rows[0] });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Server error' });
    }
  }
);
