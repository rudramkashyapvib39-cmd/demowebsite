-- MotionX Lab SQLite Schema (Zero-quota, persistent ACID SQL database via Node built-in node:sqlite)

PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT '',
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'staff', 'admin', 'super_admin')),
  email_verified INTEGER NOT NULL DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS otp_codes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT NOT NULL,
  purpose TEXT NOT NULL CHECK (purpose IN ('signup', 'reset', 'track')),
  otp_hash TEXT NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  verified INTEGER NOT NULL DEFAULT 0,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS services (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  duration TEXT NOT NULL DEFAULT '45 mins',
  photo TEXT NOT NULL DEFAULT '',
  preparation TEXT NOT NULL DEFAULT '',
  fee_paise INTEGER NOT NULL DEFAULT 0 CHECK (fee_paise >= 0),
  active INTEGER NOT NULL DEFAULT 1,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS registrations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id),
  application_no TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT NOT NULL,
  address TEXT NOT NULL,
  service_id INTEGER NOT NULL REFERENCES services(id),
  service_name TEXT NOT NULL,
  amount_paise INTEGER NOT NULL DEFAULT 0 CHECK (amount_paise >= 0),
  status TEXT NOT NULL DEFAULT 'awaiting_payment',
  preferred_slot_1 TEXT NOT NULL,
  preferred_slot_2 TEXT NOT NULL DEFAULT '',
  appointment_status TEXT NOT NULL DEFAULT 'awaiting_review',
  visit_date TEXT NOT NULL DEFAULT '',
  admin_note TEXT NOT NULL DEFAULT '',
  approved_by TEXT NOT NULL DEFAULT '',
  approved_at TEXT DEFAULT NULL,
  terms_version TEXT NOT NULL DEFAULT 'v1.0',
  terms_accepted_at TEXT NOT NULL DEFAULT (datetime('now')),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS payments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  registration_id INTEGER NOT NULL REFERENCES registrations(id),
  razorpay_order_id TEXT UNIQUE NOT NULL,
  razorpay_payment_id TEXT DEFAULT '',
  amount_paise INTEGER NOT NULL CHECK (amount_paise >= 0),
  currency TEXT NOT NULL DEFAULT 'INR',
  status TEXT NOT NULL DEFAULT 'created',
  paid_at TEXT DEFAULT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS payment_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  event_id TEXT UNIQUE NOT NULL,
  order_id TEXT NOT NULL,
  payment_id TEXT DEFAULT '',
  event_type TEXT NOT NULL,
  received_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS documents (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  registration_id INTEGER NOT NULL REFERENCES registrations(id),
  application_no TEXT UNIQUE NOT NULL,
  doc_type TEXT NOT NULL DEFAULT 'registration_certificate',
  generated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  actor_email TEXT NOT NULL DEFAULT 'system',
  action TEXT NOT NULL,
  target TEXT NOT NULL DEFAULT '',
  details TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_sqlite_reg_appno ON registrations(application_no);
CREATE INDEX IF NOT EXISTS idx_sqlite_reg_userid ON registrations(user_id);
CREATE INDEX IF NOT EXISTS idx_sqlite_otp_email ON otp_codes(email, purpose);

INSERT OR IGNORE INTO services (id, slug, name, description, duration, photo, preparation, fee_paise, active) VALUES
  (1, 'gait-motion-analysis', '3D Gait & Motion Analysis', 'Full-body optical motion capture session evaluating walking/running kinematics, joint angles, stride symmetry, and spatiotemporal gait parameters with an instrumented biomechanics report.', '60 mins', '/images/services/gait-analysis.jpg', 'Wear fitted athletic clothing; reflective markers are placed on anatomical landmarks.', 150000, 1),
  (2, 'sports-biomechanics', 'Sports Biomechanics Assessment', 'Comprehensive athletic movement profiling for jump power, squat mechanics, agility, and injury-risk screening using synchronized high-speed cameras and wearable IMU sensors.', '90 mins', '/images/services/sports-biomechanics.jpg', 'Bring sport-specific footwear and medical clearance if recovering from injury.', 250000, 1),
  (3, 'force-plate-balance', 'Force Plate & Balance Testing', 'High-frequency ground reaction force (GRF), center-of-pressure sway, postural stability, and bilateral weight-distribution assessment on precision triaxial force plates.', '45 mins', '/images/services/force-plate.jpg', 'No special gear required; testing is performed barefoot and/or in trainers.', 100000, 1),
  (4, 'ergonomic-consultation', 'Posture & Ergonomic Consultation', 'Targeted spinal posture, lifting mechanics, and workstation ergonomics evaluation designed for students, researchers, and industry professionals.', '30 mins', '/images/services/ergonomics.jpg', 'Optional: bring photos or measurements of your daily workstation setup.', 50000, 1),
  (5, 'academic-collaboration', 'Academic Research & Lab Visit', 'Guided laboratory demonstration and faculty consultation for approved academic collaborations, student project reviews, and institutional visits at VIT Chennai.', '45 mins', '/images/services/gait-analysis.jpg', 'Requires prior approval and valid institutional ID card at check-in.', 0, 1);

-- Phone/email OTPs (member login by phone, email verification)
CREATE TABLE IF NOT EXISTS auth_otps (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  channel TEXT NOT NULL,
  target TEXT NOT NULL,
  purpose TEXT NOT NULL,
  otp_hash TEXT NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_auth_otps_target ON auth_otps(channel, target, purpose);

-- Visit slots managed by the admin
CREATE TABLE IF NOT EXISTS slots (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  service_id INTEGER,
  slot_date TEXT NOT NULL,
  start_time TEXT NOT NULL,
  end_time TEXT NOT NULL,
  capacity INTEGER NOT NULL DEFAULT 4 CHECK (capacity >= 0),
  active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
