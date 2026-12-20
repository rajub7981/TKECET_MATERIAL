# CampusNotes

College notes management & learning platform: **React + Vite + Tailwind** frontend, **Django REST Framework + SimpleJWT** backend, **MySQL** database.
One college · all branches · four years · two semesters per year · unit-wise PDF notes.

```
Student login → Branch → Year → Semester → Subjects → Subject → Units → View / Download PDF
```

Roles: **Student** (browse, read, download, bookmark, AI assistant) · **Lecturer** (read-only access to assigned subjects) · **Admin** (everything, the only role that can upload, replace or delete PDFs).

## UI source

The UI follows the supplied Google Stitch design. The ZIP contained one screen (*Academic Year & Semester Selection*); it is recreated in `frontend/src/pages/student/YearSemesterPage.jsx`. Its tokens (colours, Alata / Instrument Sans / Red Hat Mono fonts, radii, spacing, sidebar, breadcrumb bar, cards) are in `frontend/tailwind.config.js` and `frontend/src/styles/tokens.css` (dark mode swaps the same variables). Every other page is built from that same design system.

## Requirements

Python 3.11+, Node.js 18+, MySQL 8 (or MariaDB 10.6+).

## 1. MySQL

```sql
CREATE DATABASE campusnotes CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'campusnotes_user'@'localhost' IDENTIFIED BY 'choose-a-strong-password';
GRANT ALL PRIVILEGES ON campusnotes.* TO 'campusnotes_user'@'localhost';
FLUSH PRIVILEGES;
```

## 2. Configure

Copy `.env.example` to `.env` in the project root and fill in `DJANGO_SECRET_KEY`, `DB_USER`, `DB_PASSWORD`.

Windows CMD:
```bat
copy .env.example .env
```
PowerShell:
```powershell
Copy-Item .env.example .env
```

## 3. Backend

Windows **CMD**
```bat
cd backend
python -m venv .venv
.venv\Scripts\activate.bat
pip install -r requirements.txt
python manage.py migrate
python manage.py seed_curriculum
python manage.py create_demo_users --password "ChooseAStrongDemoPassw0rd!"
python manage.py seed_curriculum --with-sample-pdfs
python manage.py runserver 8000
```

Windows **PowerShell**
```powershell
cd backend
python -m venv .venv
.venv\Scripts\Activate.ps1      # if blocked: Set-ExecutionPolicy -Scope Process Bypass
pip install -r requirements.txt
python manage.py migrate
python manage.py seed_curriculum
python manage.py create_demo_users --password "ChooseAStrongDemoPassw0rd!"
python manage.py seed_curriculum --with-sample-pdfs
python manage.py runserver 8000
```

macOS / Linux: `source .venv/bin/activate` instead of the activate script.

* `seed_curriculum` creates the 8 branches, 4 years × 2 semesters and a **sample** CSE curriculum. The real curriculum is managed in the Admin panel; run it once or skip it and add everything by hand.
* `create_demo_users` creates `admin`, lecturer `FAC001` and student `STU2024001`. Passwords are never hardcoded: pass `--password`, set `DEMO_PASSWORD`, or omit both and a random one is printed. **Do not run it in production.**
* Real admin accounts: `python manage.py createsuperuser`, then set the user's *role* to `admin` in `/django-admin/` (or use the demo command).
* `--with-sample-pdfs` uploads small demo PDFs (needs the admin user to exist).

## 4. Frontend

CMD / PowerShell (same commands):
```
cd frontend
npm install
npm run dev
```
Open http://localhost:5173. The API URL defaults to `http://localhost:8000/api`; override it with `VITE_API_URL` (see `frontend/.env.example`).

| Portal | URL | Sign in with |
|---|---|---|
| Student / Lecturer | `/login` | Student ID / Hall Ticket / Employee ID / email + password |
| Admin | `/admin/login` | admin username / email + password |

Production build: `npm run build` (output in `frontend/dist`).

## 5. Tests

```
cd backend
python manage.py test apps          # set DB_ENGINE=sqlite to run without MySQL
```
Covers login variants and portal restrictions, admin upload + PDF validation (non-PDF, fake PDF, duplicate), student browse/view/download/bookmark/recent, unpublished-note hiding, lecturer/student write blocking and dynamic subject listing.

## Features & where they live

| Area | Notes |
|---|---|
| Dynamic hierarchy | Branch → Academic Year → Semester → Subject → Unit → PDF are all DB rows managed in the Admin panel; nothing is hardcoded in the student UI. Semesters are stored as 1/2 per year and displayed as SEM 1–8 like the design. |
| PDFs | Stored under `backend/media/` (not served statically). Every view/download goes through `GET /api/notes/<id>/file/` with JWT + permission checks. `?download=1` is logged for analytics. Uploads are validated for extension, `%PDF-` header, size (`MAX_UPLOAD_MB`) and exact-duplicate content. |
| Note submissions | Students can submit PDFs to any active branch/year/semester; lecturers can submit for assigned subjects. Type subject and unit names; new curriculum entries are inactive until approved. Notes remain unpublished until an admin activates any new subject/unit and publishes the PDF in **Notes → Draft**. Both portals have an **Upload Notes** page. |
| PDF reader | PDF.js: page navigation, zoom, full screen, print, download, bookmark. |
| Student | Dashboard, search, bookmarks, recent notes, notifications, question papers, AI assistant, profile. |
| Lecturer | Read-only dashboard, assigned subjects and their notes (enforced on the backend). |
| Admin | Students, lecturers (+ subject assignment), branches, years, semesters, subjects, units, notes (edit / replace / publish / delete / history), multi-file upload with progress, question papers, announcements, analytics, settings. Uploading a published PDF automatically notifies students of that branch. |
| AI assistant | RAG over PDF text (BM25 retrieval, no extra services). Set `AI_PROVIDER`/`AI_API_KEY`/`AI_MODEL` in `.env`; without them it returns the most relevant passages instead. Replies say when the notes lack the answer. Rebuild the index with `python manage.py index_notes`. Scanned (image-only) PDFs have no text to index. |

## Security notes

JWT (30 min access, rotating + blacklisted refresh), PBKDF2 hashing, password validators, role checks on every endpoint (frontend guards are only for UX), throttled login/registration/AI endpoints, CORS allow-list, secrets only in `.env`, no public media URLs, deactivation instead of deletion for accounts. For production set `DJANGO_DEBUG=False`, a strong `DJANGO_SECRET_KEY`, your real `DJANGO_ALLOWED_HOSTS`/`CORS_ALLOWED_ORIGINS`, serve over HTTPS, and run Django behind gunicorn/waitress + a reverse proxy.

## Project layout

```
backend/config            settings, urls
backend/apps/accounts     users, student/lecturer profiles, assignments, auth APIs
backend/apps/academics    branches, years, semesters, subjects, units
backend/apps/notes        PDFs, upload history, secure file streaming, dashboards, search
backend/apps/question_papers  bookmarks  notifications  analytics  ai_assistant
frontend/src/{components,pages,layouts,services,hooks,context,routes}
```
