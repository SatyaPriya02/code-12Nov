-- PostgreSQL schema for Job Portal
CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('seeker','employer','admin')),
  created_at TIMESTAMP DEFAULT now()
);

CREATE TABLE IF NOT EXISTS jobs (
  id SERIAL PRIMARY KEY,
  employer_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  location TEXT,
  salary TEXT,
  type TEXT,
  status TEXT NOT NULL DEFAULT 'pending', -- pending, approved, rejected
  created_at TIMESTAMP DEFAULT now(),
  updated_at TIMESTAMP DEFAULT now()
);

CREATE TABLE IF NOT EXISTS job_status_history (
  id SERIAL PRIMARY KEY,
  job_id INTEGER REFERENCES jobs(id) ON DELETE CASCADE,
  changed_by INTEGER REFERENCES users(id),
  old_status TEXT,
  new_status TEXT,
  comment TEXT,
  changed_at TIMESTAMP DEFAULT now()
);

-- Employers table (for dedicated employer auth used by /employer routes)
CREATE TABLE IF NOT EXISTS employers (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  password TEXT NOT NULL,
  company_name TEXT,
  created_at TIMESTAMP DEFAULT now()
);

-- Employees table (for dedicated employee auth used by /employee routes)
CREATE TABLE IF NOT EXISTS employees (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  password TEXT NOT NULL,
  mobile TEXT,
  description TEXT,
  resume_url TEXT,
  created_at TIMESTAMP DEFAULT now()
);

-- Employer registration profiles (pending approval by admin)
CREATE TABLE IF NOT EXISTS employer_profiles (
  employer_id INTEGER PRIMARY KEY REFERENCES employers(id) ON DELETE CASCADE,
  mobile TEXT,
  aadhaar TEXT,
  company_type TEXT,
  pan TEXT,
  company_email TEXT,
  experience_years INTEGER,
  certificate_url TEXT,
  status TEXT NOT NULL DEFAULT 'pending', -- pending, approved, rejected
  reviewed_by INTEGER REFERENCES users(id),
  reviewed_at TIMESTAMP
);

-- Notifications
CREATE TABLE IF NOT EXISTS notifications (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('employer','employee')),
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  read BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT now()
);
