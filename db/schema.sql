-- MotionX Lab PostgreSQL Schema (PRD Section 12)
-- Run once on your PostgreSQL database (Neon / Supabase / self-hosted PostgreSQL).

CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL DEFAULT '',
  phone TEXT DEFAULT '',
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'staff', 'admin', 'super_admin')),
  email_verified BOOLEAN NOT NULL DEFAULT false,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS otp_codes (
  id SERIAL PRIMARY KEY,
  email TEXT NOT NULL,
  purpose TEXT NOT NULL CHECK (purpose IN ('signup', 'reset', 'track')),
  otp_hash TEXT NOT NULL,
  attempts INT NOT NULL DEFAULT 0,
  verified BOOLEAN NOT NULL DEFAULT false,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS services (
  id SERIAL PRIMARY KEY,
  slug TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  duration TEXT NOT NULL DEFAULT '45 mins',
  photo TEXT NOT NULL DEFAULT '',
  preparation TEXT NOT NULL DEFAULT '',
  fee_paise INT NOT NULL DEFAULT 0 CHECK (fee_paise >= 0),
  active BOOLEAN NOT NULL DEFAULT true,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS registrations (
  id SERIAL PRIMARY KEY,
  user_id INT NOT NULL REFERENCES users(id),
  application_no TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT NOT NULL,
  address TEXT NOT NULL,
  service_id INT NOT NULL REFERENCES services(id),
  service_name TEXT NOT NULL,
  amount_paise INT NOT NULL DEFAULT 0 CHECK (amount_paise >= 0),
  status TEXT NOT NULL DEFAULT 'awaiting_payment',
  preferred_slot_1 TEXT NOT NULL,
  preferred_slot_2 TEXT DEFAULT '',
  appointment_status TEXT NOT NULL DEFAULT 'awaiting_review',
  visit_date TEXT DEFAULT '',
  admin_note TEXT DEFAULT '',
  approved_by TEXT DEFAULT '',
  approved_at TIMESTAMPTZ,
  terms_version TEXT NOT NULL DEFAULT 'v1.0',
  terms_accepted_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE registrations ADD COLUMN IF NOT EXISTS approved_by TEXT DEFAULT '';
ALTER TABLE registrations ADD COLUMN IF NOT EXISTS approved_at TIMESTAMPTZ;

CREATE TABLE IF NOT EXISTS payments (
  id SERIAL PRIMARY KEY,
  registration_id INT NOT NULL REFERENCES registrations(id),
  razorpay_order_id TEXT UNIQUE NOT NULL,
  razorpay_payment_id TEXT,
  amount_paise INT NOT NULL CHECK (amount_paise >= 0),
  currency TEXT NOT NULL DEFAULT 'INR',
  status TEXT NOT NULL DEFAULT 'created',
  paid_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS payment_events (
  id SERIAL PRIMARY KEY,
  event_id TEXT UNIQUE NOT NULL,
  order_id TEXT NOT NULL,
  payment_id TEXT,
  event_type TEXT NOT NULL,
  received_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS documents (
  id SERIAL PRIMARY KEY,
  registration_id INT NOT NULL REFERENCES registrations(id),
  application_no TEXT UNIQUE NOT NULL,
  doc_type TEXT NOT NULL DEFAULT 'registration_certificate',
  generated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id SERIAL PRIMARY KEY,
  actor_email TEXT NOT NULL DEFAULT 'system',
  action TEXT NOT NULL,
  target TEXT NOT NULL DEFAULT '',
  details TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_reg_appno ON registrations(application_no);
CREATE INDEX IF NOT EXISTS idx_reg_userid ON registrations(user_id);
CREATE INDEX IF NOT EXISTS idx_otp_email ON otp_codes(email, purpose);

-- Seed default services (matches lib/servicesData.js)
INSERT INTO services (slug, name, description, duration, photo, preparation, fee_paise) VALUES
  ('gait-motion-analysis', '3D Gait & Motion Analysis', 'Full-body optical motion capture session evaluating walking/running kinematics, joint angles, stride symmetry, and spatiotemporal gait parameters with an instrumented biomechanics report.', '60 mins', '/images/services/gait-analysis.jpg', 'Wear fitted athletic clothing; reflective markers are placed on anatomical landmarks.', 150000),
  ('sports-biomechanics', 'Sports Biomechanics Assessment', 'Comprehensive athletic movement profiling for jump power, squat mechanics, agility, and injury-risk screening using synchronized high-speed cameras and wearable IMU sensors.', '90 mins', '/images/services/sports-biomechanics.jpg', 'Bring sport-specific footwear and medical clearance if recovering from injury.', 250000),
  ('force-plate-balance', 'Force Plate & Balance Testing', 'High-frequency ground reaction force (GRF), center-of-pressure sway, postural stability, and bilateral weight-distribution assessment on precision triaxial force plates.', '45 mins', '/images/services/force-plate.jpg', 'No special gear required; testing is performed barefoot and/or in trainers.', 100000),
  ('ergonomic-consultation', 'Posture & Ergonomic Consultation', 'Targeted spinal posture, lifting mechanics, and workstation ergonomics evaluation designed for students, researchers, and industry professionals.', '30 mins', '/images/services/ergonomics.jpg', 'Optional: bring photos or measurements of your daily workstation setup.', 50000),
  ('academic-collaboration', 'Academic Research & Lab Visit', 'Guided laboratory demonstration and faculty consultation for approved academic collaborations, student project reviews, and institutional visits at VIT Chennai.', '45 mins', '/images/services/gait-analysis.jpg', 'Requires prior approval and valid institutional ID card at check-in.', 0)
ON CONFLICT (slug) DO NOTHING;

-- Phone/email OTPs (member login by phone, email verification)
CREATE TABLE IF NOT EXISTS auth_otps (
  id SERIAL PRIMARY KEY,
  channel TEXT NOT NULL,
  target TEXT NOT NULL,
  purpose TEXT NOT NULL,
  otp_hash TEXT NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  expires_at TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_auth_otps_target ON auth_otps(channel, target, purpose);

-- Visit slots managed by the admin
CREATE TABLE IF NOT EXISTS slots (
  id SERIAL PRIMARY KEY,
  service_id INTEGER,
  slot_date TEXT NOT NULL,
  start_time TEXT NOT NULL,
  end_time TEXT NOT NULL,
  capacity INTEGER NOT NULL DEFAULT 4 CHECK (capacity >= 0),
  active INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
