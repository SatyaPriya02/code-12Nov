// // require('dotenv').config();
// // const express = require('express');
// // const cors = require('cors');

// index.js
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const db = require('./db'); // Database connection
const path = require('path');
const fs = require('fs');
const multer = require('multer');

// Route imports
const authRoutes = require('./routes/auth');
const employerRoutes = require('./routes/employer');
const employeeRoutes = require('./routes/employee'); // ✅ newly added
const adminRoutes = require('./routes/admin');
const jobsRoutes = require('./routes/jobs');

const app = express();
app.use(cors());
app.use(express.json());

// ✅ Health check
app.get('/health', (req, res) => res.json({ ok: true }));

// ✅ Database test route
app.get('/test-db', async (req, res) => {
  try {
    const { rows } = await db.query('SELECT NOW()');
    res.json({ connected: true, time: rows[0].now });
  } catch (err) {
    console.error('DB connection error:', err);
    res.status(500).json({ connected: false, error: err.message });
  }
});

// ✅ Ensure required tables exist (minimal bootstrapping)
async function ensureSchema() {
  try {
    // Only create the table the app expects in employer registration flow
    await db.query(`
      CREATE TABLE IF NOT EXISTS employer_profiles (
        employer_id INTEGER PRIMARY KEY REFERENCES employers(id) ON DELETE CASCADE,
        mobile TEXT NOT NULL,
        aadhaar TEXT NOT NULL,
        company_type TEXT NOT NULL,
        pan TEXT NOT NULL,
        company_email TEXT NOT NULL,
        experience_years INTEGER NOT NULL DEFAULT 0,
        certificate_url TEXT,
        status TEXT NOT NULL DEFAULT 'pending',
        reviewed_by INTEGER,
        reviewed_at TIMESTAMP,
        created_at TIMESTAMP NOT NULL DEFAULT NOW()
      );
    `);
    console.log('✅ Schema ensured');
  } catch (e) {
    console.error('Failed ensuring schema:', e);
    throw e;
  }
}

// Static serving for uploaded files
const uploadsDir = path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });
app.use('/uploads', express.static(uploadsDir));

// Multer storage
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadsDir),
  filename: (req, file, cb) => {
    const unique = Date.now() + '-' + Math.round(Math.random() * 1e9);
    const ext = path.extname(file.originalname || '');
    cb(null, unique + ext);
  },
});
const upload = multer({ storage });

// File upload endpoint
app.post('/uploads', upload.single('file'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
  const url = `${req.protocol}://${req.get('host')}/uploads/${req.file.filename}`;
  res.status(201).json({ url });
});

// ✅ API routes
app.use('/auth', authRoutes);
app.use('/employer', employerRoutes);
app.use('/employee', employeeRoutes); // ✅ added route
app.use('/admin', adminRoutes);
app.use('/jobs', jobsRoutes);

// ✅ 404 Handler
app.use((req, res) => res.status(404).json({ error: 'not found' }));

// ✅ Global Error Handler
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'server error' });
});

// ✅ Start server
const port = process.env.PORT || 4000;
ensureSchema()
  .then(() => {
    app.listen(port, () => console.log(`🚀 API running on http://localhost:${port}`));
  })
  .catch(() => {
    // If schema ensuring fails, still start to allow health checks and debugging
    app.listen(port, () => console.log(`🚀 API running (schema init failed) on http://localhost:${port}`));
  });
