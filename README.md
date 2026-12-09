# MotionX – Motion Lab, VIT Chennai

Next.js (App Router) public website, Gmail OTP user portal, service booking, Razorpay checkout, PDF registration certificate generator, and protected administrator portal.

## Run locally (Zero-Quota SQLite Database Included)
1. `npm install`
2. Copy `.env.example` to `.env.local` and set `ADMIN_EMAILS=yourname@gmail.com` (plus `SESSION_SECRET`, `OTP_SECRET`, `CAPTCHA_SECRET`).
3. Optional: run `npm run db:init` (automatically creates `data/motionx.db` with WAL mode & seeded services, or initializes PostgreSQL if `DATABASE_URL` is set).
4. `npm run dev` → http://localhost:3000

> **No database credit exhaustion:** Out of the box, MotionX uses Node's built-in persistent SQLite SQL engine (`data/motionx.db`) with zero external quotas or read/write limits. To switch to self-hosted or managed PostgreSQL later, simply set `DATABASE_URL` in `.env.local` and run `npm run db:init`.

## Routes & Modules
- `/` (`app/home`) – Hero with 3 cyan human exercise animations (squat, jump, push-up), interactive cursor telemetry, research areas, hover-to-play clips
- `/staff` (`app/staff`) – Vertical staff list with right-aligned portraits, LinkedIn & email buttons
- `/services` (`app/services`) – Laboratory services catalogue with charges, descriptions, and photos
- `/equipment` (`app/equipment`) – Lab instruments with frosted glass hover labels
- `/activities` (`app/activities`) – Lab activities slideshow
- `/login` (`app/login`) – Gmail OTP sign-up, password login, forgot password OTP reset, user profile & PDF certificate downloads
- `/registration/{new,payment,success,existing}` – Auth-guarded registration with draft auto-redirect, preferred appointment slots, Razorpay checkout, PDF certificate download, and real visual numeric CAPTCHA tracking
- `/admin` (`app/admin`) – Role-protected administrator dashboard for appointment approvals & audit logs
- `/api/*` – Auth (`send-otp`, `verify-otp`, `set-password`, `login`, `logout`, `me`), `services`, `register`, `track`, `captcha`, `payment/*`, `documents/[appNo]`, `admin`
- `lib/security.js` – `scrypt` password hashing, HMAC-SHA256 OTP & signed `HttpOnly` session cookies, rate limiting, CSPRNG registration IDs (`MXL-YYYY-XXXXXXXX`)
- `lib/pdfGenerator.js` – Server-side PDF Registration Confirmation Certificate generator
