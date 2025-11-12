// const express = require('express');
// const router = express.Router();
// const db = require('../db');
// const { authenticateJWT, authorizeRole } = require('../middlewares/auth');
// const { body, validationResult } = require('express-validator');

// router.use(authenticateJWT, authorizeRole('employer'));

// router.get('/jobs', async (req, res) => {
//   const r = await db.query(
//     `SELECT id, title, description, location, salary, type, status, created_at
//      FROM jobs WHERE employer_id=$1 ORDER BY created_at DESC`,
//     [req.user.id]
//   );
//   res.json(r.rows);
// });

// router.post(
//   '/jobs',
//   body('title').notEmpty(),
//   body('description').notEmpty(),
//   async (req, res) => {
//     const errors = validationResult(req);
//     if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

//     const { title, description, location, salary, type } = req.body;
//     const r = await db.query(
//       `INSERT INTO jobs (employer_id,title,description,location,salary,type,status)
//        VALUES ($1,$2,$3,$4,$5,$6,'pending') RETURNING *`,
//       [req.user.id, title, description, location || null, salary || null, type || null]
//     );
//     res.status(201).json(r.rows[0]);
//   }
// );

// module.exports = router;




// routes/employer.js
const express = require('express');
const router = express.Router();
const db = require('../db');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { body, validationResult } = require('express-validator');
const { authenticateJWT, authorizeRole } = require('../middlewares/auth');

const JWT_SECRET = process.env.JWT_SECRET || 'dev_secret';

// Employer Signup
router.post(
  '/signup',
  body('email').isEmail().withMessage('Invalid email'),
  body('password').isLength({ min: 6 }).withMessage('Password must be >= 6 chars'),
  body('name').notEmpty().withMessage('Name is required'),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const { name, email, password, company_name } = req.body;

    try {
      // 1) Check if email already exists
      const existing = await db.query('SELECT id FROM employers WHERE email = $1', [email]);
      if (existing.rows.length) {
        return res.status(400).json({ error: 'Email already exists' });
      }

      // 2) Hash password and insert
      const hashed = await bcrypt.hash(password, 10);
      const insertSQL = `
        INSERT INTO employers (name, email, password, company_name)
        VALUES ($1, $2, $3, $4)
        RETURNING id, name, email, company_name, created_at
      `;
      const result = await db.query(insertSQL, [name, email, hashed, company_name || null]);

      const employer = result.rows[0];
      const token = jwt.sign({ id: employer.id, role: 'employer', email: employer.email }, JWT_SECRET, { expiresIn: '7d' });
      return res.status(201).json({ token, employer });
    } catch (err) {
      console.error('Employer signup error:', err);
      // handle unique violation (just in case race condition)
      if (err.code === '23505') return res.status(400).json({ error: 'Email already exists' });
      return res.status(500).json({ error: 'Server error' });
    }
  }
);

// Employer Signin
router.post(
  '/signin',
  body('email').isEmail().withMessage('Invalid email'),
  body('password').notEmpty().withMessage('Password required'),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const { email, password } = req.body;
    try {
      const { rows } = await db.query('SELECT id, name, email, password FROM employers WHERE email = $1', [email]);
      if (!rows.length) return res.status(401).json({ error: 'Invalid credentials' });

      const user = rows[0];
      const ok = await bcrypt.compare(password, user.password);
      if (!ok) return res.status(401).json({ error: 'Invalid credentials' });

      const token = jwt.sign({ id: user.id, role: 'employer', email: user.email }, JWT_SECRET, { expiresIn: '7d' });

      // Return token and safe user object
      return res.json({ token, employer: { id: user.id, name: user.name, email: user.email } });
    } catch (err) {
      console.error('Employer signin error:', err);
      return res.status(500).json({ error: 'Server error' });
    }
  }
);

// Protected routes for employer registration/profile
router.use(authenticateJWT, authorizeRole('employer'));

// Create or update employer registration profile (pending approval)
router.post(
  '/registration',
  body('mobile').notEmpty().withMessage('Mobile is required'),
  body('aadhaar').notEmpty().withMessage('Aadhaar is required'),
  body('company_type').notEmpty().withMessage('Company type is required'),
  body('pan').notEmpty().withMessage('PAN is required'),
  body('company_email').isEmail().withMessage('Company email invalid'),
  body('experience_years').isInt({ min: 0 }).withMessage('Experience must be >= 0'),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const employerId = req.user.id;
    const { mobile, aadhaar, company_type, pan, company_email, experience_years, certificate_url } = req.body;

    try {
      const { rowCount } = await db.query('SELECT employer_id FROM employer_profiles WHERE employer_id=$1', [employerId]);
      if (rowCount) {
        const upd = await db.query(
          `UPDATE employer_profiles
           SET mobile=$1, aadhaar=$2, company_type=$3, pan=$4, company_email=$5,
               experience_years=$6, certificate_url=$7, status='pending', reviewed_by=NULL, reviewed_at=NULL
           WHERE employer_id=$8 RETURNING *`,
          [mobile, aadhaar, company_type, pan, company_email, experience_years, certificate_url || null, employerId]
        );
        return res.json({ profile: upd.rows[0] });
      } else {
        const ins = await db.query(
          `INSERT INTO employer_profiles (employer_id, mobile, aadhaar, company_type, pan, company_email, experience_years, certificate_url)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
          [employerId, mobile, aadhaar, company_type, pan, company_email, experience_years, certificate_url || null]
        );
        return res.status(201).json({ profile: ins.rows[0] });
      }
    } catch (err) {
      console.error('Employer registration error:', err);
      return res.status(500).json({ error: 'Server error' });
    }
  }
);

// Get employer registration status
router.get('/registration/status', async (req, res) => {
  try {
    const r = await db.query('SELECT status, reviewed_at FROM employer_profiles WHERE employer_id=$1', [req.user.id]);
    if (!r.rowCount) return res.json({ status: 'none' });
    res.json(r.rows[0]);
  } catch (err) {
    console.error('Employer status error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Employer notifications
router.get('/notifications', async (req, res) => {
  try {
    const r = await db.query(
      `SELECT id, title, message, read, created_at FROM notifications
       WHERE user_id=$1 AND role='employer' ORDER BY created_at DESC`,
      [req.user.id]
    );
    res.json(r.rows);
  } catch (err) {
    console.error('Employer notifications error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
