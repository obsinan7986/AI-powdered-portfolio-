# Obsa Tesfaye Demesa — Personal Portfolio & Admin Dashboard

> Production-ready MERN stack portfolio with real-time database-managed content, AI assistant integration, and a full-featured, security-hardened Administrator Dashboard.

---

## 1. Project Overview

This project combines a responsive public developer portfolio with a private administrative console backed by MongoDB Atlas and Express. Every section on the public portfolio—Profile & About Me, Skills, Projects, Education, Certificates, downloadable CV, Contact Messages, AI Chat toggle, SEO metadata, and Maintenance Mode—is dynamically managed through the Admin Dashboard without editing source code.

---

## 2. Technology Stack

| Layer | Technologies |
|-------|-------------|
| **Frontend** | React 19, Vite 8, React Router DOM 6, Tailwind CSS 3, Framer Motion, Axios, Lucide React, React Helmet Async |
| **Backend** | Node.js (ESM), Express 4, Mongoose 8, express-validator, express-rate-limit, Helmet, CORS, Multer, Nodemailer |
| **Database** | MongoDB Atlas |
| **Authentication** | `bcryptjs` (cost 12) + JWT in HTTP-only cookies + DB-tracked `AdminSession` + CSRF double-submit token |
| **AI Assistant** | Native REST integration with Google Gemini (default `gemini-1.5-flash`) or Anthropic Claude |
| **Deployment** | Vercel (Client SPA) · Render (Express API) · MongoDB Atlas (Database) |

---

## 3. Project Folder Structure

```text
portfolio/
├── .gitignore
├── README.md
├── client/
│   ├── .env.example
│   ├── .env.production.example
│   ├── index.html
│   ├── package.json
│   ├── vercel.json
│   ├── vite.config.js
│   ├── public/
│   │   ├── images/
│   │   ├── Obsa_Tesfaye_CV.pdf
│   │   ├── robots.txt
│   │   └── sitemap.xml
│   └── src/
│       ├── App.jsx
│       ├── main.jsx
│       ├── context/
│       │   ├── AuthContext.jsx
│       │   └── ThemeContext.jsx
│       ├── components/
│       │   ├── admin/          # AdminLayout, AdminUI
│       │   ├── layout/         # Layout, Navbar, Footer
│       │   ├── sections/       # Hero, About, Experience, Skills, Projects,
│       │   │                   # Services, Certifications, Testimonials, Contact
│       │   └── ui/             # ChatWidget, ThemeSwitcher, SkeletonCard, SectionHeader
│       ├── pages/
│       │   ├── Home.jsx
│       │   ├── NotFound.jsx
│       │   └── admin/
│       │       ├── Login.jsx
│       │       ├── Overview.jsx
│       │       ├── ProfileManager.jsx
│       │       ├── SkillsManager.jsx
│       │       ├── ProjectsManager.jsx
│       │       ├── EducationManager.jsx
│       │       ├── CertificatesManager.jsx
│       │       ├── CvManager.jsx
│       │       ├── MessagesManager.jsx
│       │       ├── SettingsManager.jsx
│       │       ├── SecurityManager.jsx
│       │       ├── AuditLogs.jsx
│       │       ├── ActivityLogs.jsx
│       │       ├── SystemLogs.jsx
│       │       └── BackupManager.jsx
│       ├── services/           # api.js, portfolioService.js
│       └── utils/              # animations.js, media.js
└── server/
    ├── .env.example
    ├── render.yaml
    ├── package.json
    ├── index.js
    ├── config/db.js
    ├── controllers/            # auth, profile, skill, project, experience,
    │                           # education, certificate, cv, media, contact,
    │                           # stats, settings, security, logs, backup
    ├── middleware/             # auth, cookies, csrf, errorHandler, upload, validate
    ├── models/                 # Admin, AdminSession, Profile, Skill, Project,
    │                           # Experience, Education, Certificate, CvDocument,
    │                           # MediaFile, Message, SiteSettings, Stats,
    │                           # AuditLog, SystemLog, BackupRecord
    ├── routes/                 # admin, auth, certificates, chat, contact, cv,
    │                           # education, experience, media, profile, projects,
    │                           # settings, skills
    ├── scripts/                # seed.js, createAdmin.js
    └── utils/                  # ai.js, audit.js, email.js, initAdmin.js,
                                # systemLog.js, url.js
```

---

## 4. Installation Instructions

### Prerequisites
- **Node.js 18+** and npm
- A **MongoDB Atlas** cluster (or MongoDB instance)

### Steps
```bash
# 1. Install backend dependencies
cd server
npm install

# 2. Install frontend dependencies
cd ../client
npm install
```

---

## 5. Environment Variable Configuration

### Backend (`server/.env`)
Copy `server/.env.example` to `server/.env` and configure:

| Variable | Purpose | Required |
|----------|---------|----------|
| `PORT` | Server port (default `5000`) | No |
| `NODE_ENV` | `development` or `production` | Yes |
| `MONGODB_URI` | MongoDB Atlas connection string | **Yes** |
| `JWT_SECRET` | Random 64+ byte hex secret for signing JWTs | **Yes** |
| `JWT_EXPIRES_IN` | JWT TTL reference (sessions use `12h` / `7d`) | No |
| `ADMIN_NAME` | Initial administrator display name | No |
| `ADMIN_EMAIL` | Initial administrator email | **Yes** |
| `ADMIN_PASSWORD` | Initial administrator password (min 8 chars) | **Yes** |
| `BACKUP_DIR` | Private backup directory (default `./backups`) | No |
| `EMAIL_HOST` | SMTP host (e.g., `smtp.gmail.com`) | Contact email |
| `EMAIL_PORT` | SMTP port (`587`) | Contact email |
| `EMAIL_USER` | SMTP username / Gmail address | Contact email |
| `EMAIL_PASS` | Gmail App Password | Contact email |
| `EMAIL_TO` | Recipient email for contact messages | Contact email |
| `AI_PROVIDER` | `gemini` or `claude` | AI widget |
| `AI_API_KEY` | Provider API key (kept strictly server-side) | AI widget |
| `AI_MODEL` | Model name (e.g., `gemini-1.5-flash`) | No |
| `CLIENT_URL` | Allowed CORS frontend origin(s), comma-separated | **Yes** (Prod) |

### Frontend (`client/.env` / `client/.env.production`)
Only public Vite variables (`VITE_*`) belong in the frontend environment:

| Variable | Purpose |
|----------|---------|
| `VITE_API_URL` | Backend API base URL (e.g., `http://localhost:5000/api` or `https://your-api.onrender.com/api`) |
| `VITE_SITE_URL` | Canonical public URL of the frontend |

Never place `MONGODB_URI`, `JWT_SECRET`, `ADMIN_PASSWORD`, `AI_API_KEY`, or SMTP passwords in `client/.env*`.

---

## 6. Database Setup

1. Create a MongoDB Atlas cluster and database user with read/write privileges on your `portfolio` database.
2. Add network access (`0.0.0.0/0` or your hosting provider IP allowlist).
3. Put the URI in `server/.env` as `MONGODB_URI`.
4. To populate initial portfolio records safely on a fresh database:
   ```bash
   cd server
   npm run seed
   ```
   *(Warning: only run `npm run seed` on initial setup, as seeding resets sample content.)*

---

## 7. Initial Admin Account Creation

Two safe methods exist—neither resets portfolio content:

1. **Automatic First-Boot Bootstrap (`utils/initAdmin.js`)**:
   On server startup, if zero admin accounts exist in MongoDB, `ensureInitialAdmin()` reads `ADMIN_EMAIL`, `ADMIN_PASSWORD`, and `ADMIN_NAME` from `server/.env`, hashes the password with `bcryptjs` (salt rounds = 12), and inserts the single admin user. Duplicate admins are prevented.
2. **CLI Script (`scripts/createAdmin.js`)**:
   ```bash
   cd server
   npm run create-admin
   ```
   This non-destructive script creates or updates the admin record defined in `server/.env` without touching Projects, Skills, Education, Certificates, Messages, or CVs.

---

## 8. How to Run the Application

Run backend and frontend in separate terminals:

```bash
# Terminal 1 — Express API (http://localhost:5000)
cd server
npm run dev

# Terminal 2 — React Vite Client (http://localhost:5173)
cd client
npm run dev
```

- Public Portfolio: `http://localhost:5173/`
- Admin Login: `http://localhost:5173/admin/login`
- Admin Dashboard: `http://localhost:5173/admin/dashboard`

---

## 9. Admin Dashboard User Guide

1. **Overview (`/admin/dashboard`)**: Real-time counts (Projects, Skills, Certificates, Messages, CV downloads), quick-action shortcuts, and recent administrative activity.
2. **Profile Management (`/admin/profile`)**: Update name, professional title, About Me text, availability, contact details, social URLs, and upload a profile photo (JPEG/PNG/WebP).
3. **Skills Management (`/admin/skills`)**: Add, edit, delete, reorder, enable/disable skills by category, with optional proficiency level (`0–100`).
4. **Projects Management (`/admin/projects`)**: Full CRUD with short/full descriptions, categories, tech stack tags, thumbnail upload, live/GitHub URLs, featured & published toggles, and ordering.
5. **Education (`/admin/education`)**: Manage academic records, degree/department, start/graduation timeline, current/completed status, visibility, and ordering.
6. **Certificates (`/admin/certificates`)**: Manage credentials with PDF/PNG/JPG upload, preview, verification URLs, and publish toggles.
7. **CV Management (`/admin/cv`)**: Upload/replace PDF resumes, preview/download, manage public button label and visibility, and control legacy CV access.
8. **Messages (`/admin/messages`)**: Search, filter, inspect, mark read/unread, transition status (`new`, `read`, `replied`, `archived`), add notes, and delete messages.
9. **General Settings (`/admin/settings`)**: Update admin display name/email (requires current password when changing email), portfolio contact info, public section toggles, maintenance mode, default theme/accent, and SEO metadata.
10. **Security (`/admin/security`)**: Enforce strong password updates, inspect active sessions, revoke individual or all other sessions, and monitor login attempts & protections.
11. **Audit Logs (`/admin/audit-logs`)**: Searchable, filterable, paginated immutable security/admin trail with detail inspection and CSV export.
12. **Activity Logs (`/admin/activity-logs`)**: Chronological admin activity feed powered directly by `AuditLog`.
13. **System Logs (`/admin/system-logs`)**: Technical error/warning feed (API errors, DB issues, upload rejections, backup failures) with automatic 30-day TTL rotation.
14. **Backup & Maintenance (`/admin/backup`)**: View DB collection metrics, trigger verified JSON snapshots, download backups securely, run session/log cleanup, and follow restore instructions.

---

## 10. API Documentation

### Public Endpoints
| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/health` | API health check |
| `GET` | `/api/profile` | Public profile information |
| `GET` | `/api/skills` | Enabled skills grouped by category |
| `GET` | `/api/projects` & `/api/projects/:slug` | Published projects (`?category=...&featured=true`) |
| `GET` | `/api/experience` | Experience records |
| `GET` | `/api/education` | Published education records |
| `GET` | `/api/certificates` | Published certificates |
| `GET` | `/api/cv/active` & `/api/cv/download` | Active CV metadata and PDF download |
| `GET` | `/api/media/:id` | Public uploaded images & inline certificate PDFs |
| `GET` | `/api/settings/public` | Public visibility flags, SEO, theme, maintenance status |
| `POST` | `/api/contact` | Rate-limited contact form submission (honeypot + duplicate guard) |
| `POST` | `/api/chat` | Rate-limited AI assistant endpoint |

### Auth Endpoints
| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/auth/login` | Authenticates admin, creates `AdminSession`, sets HTTP-only JWT + CSRF cookies |
| `POST` | `/api/auth/logout` | Revokes `AdminSession`, clears cookies, records audit log |
| `GET` | `/api/auth/session` | Non-error session probe for initial UI load |
| `GET` | `/api/auth/me` | Protected current admin profile |

### Admin Endpoints (`/api/admin/*` — requires `requireAuth` + `verifyCsrf` on mutations)
- `GET /overview`, `GET /stats`
- `GET/PUT /profile`, `POST /profile/photo`, `POST /media`
- `GET/POST /skills`, `PUT/DELETE /skills/:id`, `PATCH /skills/reorder`
- `GET/POST /projects`, `PUT/DELETE /projects/:id`, `PATCH /projects/reorder`
- `GET/POST /education`, `PUT/DELETE /education/:id`, `PATCH /education/reorder`
- `GET/POST /certificates`, `POST /certificates/upload`, `PUT/DELETE /certificates/:id`, `PATCH /certificates/reorder`
- `GET /cv`, `POST /cv/upload`, `PATCH /cv/settings`, `PATCH /cv/:id/activate`, `GET /cv/:id/file`, `DELETE /cv/:id`
- `GET /messages`, `PATCH /messages/:id/mark-read`, `PATCH /messages/:id/status`, `DELETE /messages/:id`
- `GET/PUT /settings`
- `GET /security/overview`, `POST /security/change-password`, `DELETE /security/sessions/:id`, `POST /security/sessions/revoke-others`
- `GET /audit-logs`, `GET /audit-logs/export`, (`PUT/PATCH/DELETE /audit-logs*` → `403`)
- `GET /activity-logs`, `GET /system-logs`
- `GET /backup`, `POST /backup/create`, `GET /backup/:id/download`, `POST /backup/maintenance/prune`

---

## 11. Security Implementation

- **Authentication & Sessions**: JWTs carry `id`, `jti`, and `tokenVersion`, validated on every request against `AdminSession` (`revokedAt: null`, unexpired) and `Admin.tokenVersion`. Cookies use `HttpOnly`, `SameSite=Lax` (dev) / `SameSite=None; Secure` (production HTTPS).
- **CSRF Protection**: State-changing requests (`POST`, `PUT`, `PATCH`, `DELETE`) verify allowed `Origin` headers and perform a constant-time (`crypto.timingSafeEqual`) comparison between the `portfolio_csrf_token` cookie and `X-CSRF-Token` header.
- **Brute-Force & Rate Limiting**: Express global rate limit (200 req/15m), login failure limiter (10 failures/15m per IP), contact limiter (3/15m), chat limiter (20/15m), and per-account lockout (5 failed logins → 15-minute lock).
- **Input & Query Sanitization**: `express-validator` schemas, `10kb` JSON body limit, `isSafeUrlOrPath` (rejects `javascript:` / `data:`), type/ObjectId validation preventing MongoDB `$` query-operator injection, and CSV formula-injection prefix escaping.
- **Upload Security**: Multer memory storage with strict MIME filters, file size caps (5 MB images, 10 MB PDFs/certificates), and magic-byte verification (JPEG, PNG, WebP, `%PDF-`). Media responses send `X-Content-Type-Options: nosniff`.
- **Log Redaction**: Sensitive URIs and bearer tokens are scrubbed by `utils/systemLog.js`; production `500` responses withhold stack traces.

---

## 12. Audit Log Explanation

`AuditLog` provides an append-only administrative and security record covering logins (success & failure), logouts, content CRUD, CV uploads/activations, message status changes/deletions, email/password updates, session revocations, settings changes, and backups.

- Each document records `_id`, `adminId`, `actorName`, `actorEmail`, `category`, `action`, `result`, `entity`, `entityId`, `ip`, `summary`, and `createdAt`.
- Requests to `PUT`, `PATCH`, or `DELETE /api/admin/audit-logs*` are blocked with HTTP `403` and trigger a `warn` record in `SystemLog`.

---

## 13. Backup & Restoration Instructions

### Creating & Verifying Backups
1. Open **Admin → Backup & Maintenance** (`/admin/backup`) and click **Create Backup Now** (or `POST /api/admin/backup/create`).
2. Backups are written as `portfolio-mongodb-backup-v1` JSON snapshots inside `server/backups/` (or `BACKUP_DIR`), which is gitignored and never exposed publicly.
3. Before marking a backup `verified`, `backupController.js` reads the file back from disk, parses JSON, validates every collection count, and stores a `SHA-256` checksum.

### Restoration Procedure
- Always stop incoming writes or enable Maintenance Mode in **General Settings** first.
- Verify the backup file's SHA-256 hash matches the checksum recorded in the dashboard (`sha256sum <backup-file>.json` or PowerShell `Get-FileHash -Algorithm SHA256 <file>`).
- To restore individual collections from a verified JSON snapshot into MongoDB Atlas, extract the desired `collections.<name>` array (re-decoding `base64` `data` fields for `cvs` and `mediaFiles`) or import BSON dumps taken via `mongodump` / `mongorestore --uri="$MONGODB_URI" --drop <dump_dir>`.

---

## 14. Production Deployment Instructions

### 1. MongoDB Atlas
- Create a dedicated production cluster, database user, and restrict Network Access as appropriate.

### 2. Backend on Render (`server/render.yaml`)
- Create a Render Web Service with **Root Directory**: `server`, **Build Command**: `npm install`, **Start Command**: `npm start`.
- Set all required environment variables (`NODE_ENV=production`, `MONGODB_URI`, 64-byte `JWT_SECRET`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `CLIENT_URL`, SMTP, and AI credentials).
- Optionally mount a persistent disk at `/var/data` and set `BACKUP_DIR=/var/data/portfolio-backups` so file-system JSON backups survive container restarts.

### 3. Frontend on Vercel (`client/vercel.json`)
- Create a Vercel project with **Root Directory**: `client`, **Build Command**: `npm run build`, **Output Directory**: `dist`.
- Set `VITE_API_URL=https://<your-render-service>.onrender.com/api` and `VITE_SITE_URL=https://<your-vercel-domain>`.
- Ensure `CLIENT_URL` on Render matches `https://<your-vercel-domain>` exactly (no trailing slash) so cross-origin `withCredentials` cookies and CORS work cleanly over HTTPS.

---

## 15. Troubleshooting Guide

- **`401 Unauthorized` right after login in production**: Verify `CLIENT_URL` on the backend matches the exact `https://...` frontend origin, `NODE_ENV=production` is set (enabling `SameSite=None; Secure`), and both frontend and backend use HTTPS.
- **Blocked CORS error**: Ensure `CLIENT_URL` contains all deployed frontend origins (comma-separated, without trailing slashes).
- **`Invalid email or password.` on first setup**: Confirm `ADMIN_EMAIL` and `ADMIN_PASSWORD` in `server/.env` are valid (not example defaults) and run `cd server && npm run create-admin`.
- **Contact form emails not sending**: Verify Gmail 2FA + 16-character App Password in `EMAIL_PASS`, `EMAIL_PORT=587`, and check **System Logs** (`/admin/system-logs`) for SMTP messages.
- **Backup failure (`500`)**: Check disk permissions and free space at `BACKUP_DIR` (or `server/backups/`), and inspect **System Logs** (`source=backup`).
