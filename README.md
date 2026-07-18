# Smart Portable Cabin

A full-stack single-page website for **Sameeruddun Khan's Smart Portable Cabin** business — a lead-generation and booking platform for portable/modular cabin units.

---

## 🗂 Folder Structure

```
Smart_portable_cabin/
├── client/                     # React + Vite frontend
│   ├── public/                 # Static assets
│   ├── src/
│   │   ├── components/         # React components (Navbar, Hero, Features, etc.)
│   │   ├── context/            # Auth context provider
│   │   ├── hooks/              # Custom hooks (scroll reveal)
│   │   ├── styles/             # Global CSS & design tokens
│   │   ├── utils/              # API helper functions
│   │   ├── App.jsx             # Root component
│   │   └── main.jsx            # Entry point
│   ├── index.html              # HTML template
│   ├── vite.config.js          # Vite config with API proxy
│   └── package.json
│
├── server/                     # Python Flask backend
│   ├── app.py                  # Flask app + all API routes
│   ├── models.py               # SQLAlchemy database models
│   ├── auth.py                 # JWT authentication helpers
│   ├── email_service.py        # Email notifications (Flask-Mail)
│   ├── utils.py                # Booking reference ID generator
│   ├── config.py               # Configuration (env vars)
│   ├── seed.py                 # Admin account seeder
│   ├── migrate_db.py           # Database migration script
│   └── requirements.txt        # Python dependencies
│
├── .env.example                # Environment variable template
└── README.md                   # This file
```

---

## 🚀 Quick Start

### Prerequisites

- **Node.js** 18+ (with npm)
- **Python** 3.10+

### 1. Backend Setup

```bash
cd server

# Create a virtual environment (recommended)
python -m venv venv
venv\Scripts\activate          # Windows
# source venv/bin/activate     # macOS/Linux

# Install dependencies
pip install -r requirements.txt

# Create a .env file from the template
copy ..\.env.example .env
# Edit .env with your settings (SECRET_KEY, MAIL_*, etc.)

# Seed the admin account
python seed.py

# Start the server
python app.py
```

The API server runs on `http://localhost:5000`.

### 2. Frontend Setup

```bash
cd client

# Install dependencies
npm install

# Start the dev server (proxies /api to Flask backend)
npm run dev
```

The frontend runs on `http://localhost:3000`.

---

## 🔑 Default Credentials

| Role  | Email                       | Password      |
|-------|-----------------------------|---------------|
| Admin | aymaanbalbale06@gmail.com   | changeme123   |

> ⚠️ **Change the default admin password immediately** in production via the `.env` file.

---

## 🔌 API Endpoints

### Public
| Method | Route              | Description          |
|--------|--------------------|----------------------|
| POST   | `/api/auth/signup`  | Register a new user  |
| POST   | `/api/auth/login`   | Login (returns JWT)  |
| POST   | `/api/queries`      | Submit contact form  |
| GET    | `/api/availability` | Check cabin availability |
| GET    | `/api/health`       | Health check         |

### Authenticated (User)
| Method | Route                | Description            |
|--------|----------------------|------------------------|
| GET    | `/api/user/profile`  | Get user profile       |
| GET    | `/api/user/bookings` | List user's bookings   |
| POST   | `/api/user/bookings` | Create new booking     |

### Admin Only
| Method | Route                       | Description           |
|--------|-----------------------------|-----------------------|
| GET    | `/api/admin/bookings`       | List all bookings     |
| PATCH  | `/api/admin/bookings/:id`   | Update booking status |
| GET    | `/api/admin/queries`        | List all queries      |
| PATCH  | `/api/admin/queries/:id`    | Update query status   |
| GET    | `/api/admin/stats/summary`  | Get KPI summary       |
| GET    | `/api/admin/stats/bookings-by-month` | Monthly trend |
| GET    | `/api/admin/stats/bookings-by-cabin-type` | Cabin breakdown |
| GET    | `/api/admin/stats/recent-activity` | Activity feed |

---

## 📧 Email Notifications

Configured via `.env`:

```
MAIL_SERVER=smtp.gmail.com
MAIL_PORT=587
MAIL_USE_TLS=true
MAIL_USERNAME=your-email@gmail.com
MAIL_PASSWORD=your-app-password
```

For Gmail, use an [App Password](https://support.google.com/accounts/answer/185833).

Emails are sent for:
- New query submission → admin + customer confirmation
- New booking → admin + customer with reference ID
- Booking status change → customer notification

---

## 🖼 Replacing Placeholder Content

### Images
All gallery and section images currently use **gradient placeholders**. To swap in real photos:

1. Place images in `client/public/images/`
2. In `Gallery.jsx`, update the `GALLERY_IMAGES` array — set each item's `src` to `/images/your-photo.jpg`
3. In `About.jsx`, update `.about-image-main` and `.about-image-accent` CSS with real `background-image` URLs

### Text Content
Search for `[TO BE PROVIDED BY CLIENT]` across the codebase to find all placeholder text that needs replacement:
- Business description in `About.jsx`
- Contact info (phone, email, address) in `QueryForm.jsx` and `Footer.jsx`
- WhatsApp number in `QueryForm.jsx` and `Footer.jsx`
- Stats in `About.jsx` and `Hero.jsx`

---

## 🏗 Deployment

### Production Build (Frontend)
```bash
cd client
npm run build
```
The build output goes to `client/dist/`. Serve this with any static file server or configure Flask to serve it.

### Production (Backend)
Use a WSGI server like **Gunicorn** (Linux) or **Waitress** (Windows):
```bash
pip install waitress
waitress-serve --port=5000 app:create_app
```

---

## 📋 Key Features

- ✅ Responsive single-page design (mobile-first)
- ✅ Smooth scroll navigation with active section highlighting
- ✅ Scroll-reveal animations
- ✅ Gallery with category filter + lightbox
- ✅ Query form with validation + duplicate submission guard
- ✅ JWT authentication (login/signup)
- ✅ Booking system with reference IDs (SPC-XXXXX) and conflict checking
- ✅ Booking status workflow (Pending → Confirmed → Completed/Cancelled)
- ✅ Query status lifecycle (New → Contacted → Closed)
- ✅ Admin panel with search/filter, pagination, and status management
- ✅ Admin dashboard with charts and KPIs
- ✅ Calendar booking view with date-range selection
- ✅ Email notifications for bookings and queries
- ✅ Rate limiting on public endpoints
- ✅ Password hashing with bcrypt

---

## License

Private project — all rights reserved.
