# ☁ AlumniCloud — Cloud-Based Alumni Networking Platform

A full-stack alumni networking web application with a **Node.js + Express** REST API backend, **Firebase Firestore** as the cloud database, and a multi-file vanilla JS/HTML frontend.

---

## 🗂 Project Structure

```
alumnicloud/
├── backend/                        # Node.js + Express REST API
│   ├── server.js                   # Entry point
│   ├── package.json
│   ├── .env.example                # Copy to .env and fill in secrets
│   ├── config/
│   │   └── firebase.js             # Firebase Admin SDK initialisation
│   ├── middleware/
│   │   └── authMiddleware.js       # Firebase ID token verification
│   ├── routes/
│   │   ├── alumni.js
│   │   ├── events.js
│   │   ├── jobs.js
│   │   └── dashboard.js
│   └── controllers/
│       ├── alumniController.js     # Profile CRUD + connect/disconnect
│       ├── eventsController.js     # Event CRUD + RSVP
│       ├── jobsController.js       # Job CRUD + apply
│       └── dashboardController.js  # Aggregated stats
│
├── frontend/                       # Vanilla HTML / CSS / JS
│   ├── index.html                  # Login / Register page
│   ├── css/
│   │   └── main.css                # Full stylesheet
│   ├── js/
│   │   ├── config.js               # Firebase client SDK + API base URL
│   │   ├── api.js                  # Authenticated fetch wrapper
│   │   ├── auth.js                 # Sign in / register / Google OAuth
│   │   └── app.js                  # Dashboard, network, events, jobs logic
│   └── pages/
│       └── dashboard.html          # Main authenticated app shell
│
├── firestore.rules                 # Firestore security rules
├── firestore.indexes.json          # Composite indexes for queries
├── firebase.json                   # Firebase project config (hosting + rules)
├── .gitignore
└── README.md
```

---

## ⚙️ Tech Stack

| Layer       | Technology                          |
|-------------|-------------------------------------|
| Frontend    | HTML5, CSS3, Vanilla JS (ES Modules)|
| Backend     | Node.js 18+, Express 4              |
| Cloud DB    | Firebase Firestore                  |
| Auth        | Firebase Authentication             |
| Storage     | Firebase Storage (profile photos)   |
| Deployment  | Firebase Hosting (frontend) + any Node host (backend) |

---

## 🚀 Setup Guide

### Step 1 — Create a Firebase Project

1. Go to [Firebase Console](https://console.firebase.google.com/) → **Add project**
2. Enable **Firestore Database** (start in production mode)
3. Enable **Authentication** → Sign-in methods: **Email/Password** and **Google**
4. Enable **Storage** (for profile photos)

### Step 2 — Get Firebase Credentials

**For the backend (Admin SDK):**
1. Firebase Console → Project Settings → **Service accounts**
2. Click **Generate new private key** → download the JSON
3. Copy the values into your `.env` file (see below)

**For the frontend (Client SDK):**
1. Firebase Console → Project Settings → **Your apps** → Add web app
2. Copy the `firebaseConfig` object into `frontend/js/config.js`

### Step 3 — Configure the Backend

```bash
cd backend
cp .env.example .env
```

Edit `.env`:
```env
PORT=5000
NODE_ENV=development

FIREBASE_PROJECT_ID=your-project-id
FIREBASE_CLIENT_EMAIL=firebase-adminsdk-xxxxx@your-project.iam.gserviceaccount.com
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"
FIREBASE_STORAGE_BUCKET=your-project.appspot.com

CLIENT_ORIGIN=http://localhost:3000
JWT_SECRET=replace-with-a-long-random-string
```

### Step 4 — Install & Run the Backend

```bash
cd backend
npm install
npm run dev       # development (nodemon auto-reload)
# or
npm start         # production
```

API will be available at `http://localhost:5000`.

### Step 5 — Configure the Frontend

Open `frontend/js/config.js` and replace the placeholder `firebaseConfig` with your actual values:

```js
const firebaseConfig = {
  apiKey: "AIzaSy...",
  authDomain: "your-project.firebaseapp.com",
  projectId: "your-project-id",
  storageBucket: "your-project.appspot.com",
  messagingSenderId: "123456789",
  appId: "1:123456789:web:abcdef"
};

const API_BASE = "http://localhost:5000/api";   // point to your backend
```

### Step 6 — Serve the Frontend

Since the frontend uses ES Modules (`type="module"`), you need a local HTTP server — browsers block `file://` imports.

```bash
# Option A — Node http-server (recommended)
npx http-server frontend -p 3000

# Option B — Python
cd frontend && python3 -m http.server 3000

# Option C — VS Code Live Server extension
# Right-click frontend/index.html → Open with Live Server
```

Open `http://localhost:3000` in your browser.

### Step 7 — Deploy Firestore Security Rules & Indexes

```bash
# Install Firebase CLI (once)
npm install -g firebase-tools
firebase login

# In the project root
firebase use your-project-id
firebase deploy --only firestore
```

---

## 📡 API Reference

All endpoints require a `Authorization: Bearer <Firebase_ID_Token>` header.

### Alumni

| Method | Endpoint                  | Description                      |
|--------|---------------------------|----------------------------------|
| GET    | `/api/alumni`             | List all alumni (supports `?search=`, `?batch=`, `?industry=`) |
| GET    | `/api/alumni/:id`         | Get single profile               |
| POST   | `/api/alumni`             | Create / upsert own profile      |
| PUT    | `/api/alumni/:id`         | Update own profile               |
| POST   | `/api/alumni/:id/connect` | Toggle connection with alumni    |

### Events

| Method | Endpoint                  | Description                      |
|--------|---------------------------|----------------------------------|
| GET    | `/api/events`             | List all events (`?type=virtual\|inperson`) |
| GET    | `/api/events/:id`         | Get single event                 |
| POST   | `/api/events`             | Create event                     |
| POST   | `/api/events/:id/rsvp`    | Toggle RSVP                      |
| DELETE | `/api/events/:id`         | Delete own event                 |

### Jobs

| Method | Endpoint                  | Description                      |
|--------|---------------------------|----------------------------------|
| GET    | `/api/jobs`               | List all jobs (`?search=`, `?type=`, `?industry=`) |
| GET    | `/api/jobs/:id`           | Get single job                   |
| POST   | `/api/jobs`               | Post a job                       |
| POST   | `/api/jobs/:id/apply`     | Apply to a job                   |
| DELETE | `/api/jobs/:id`           | Delete own job posting           |

### Dashboard

| Method | Endpoint          | Description                              |
|--------|-------------------|------------------------------------------|
| GET    | `/api/dashboard`  | Aggregated stats, suggestions, upcoming events |

---

## 🔒 Security Notes

- Firebase ID tokens are verified server-side on every request via `authMiddleware.js`
- Firestore security rules are enforced at the database level as a second layer
- Sensitive credentials live only in `.env` (never committed — see `.gitignore`)
- All connections/applications use Firestore transactions to prevent race conditions

---

## 🌐 Deployment

**Backend** — Deploy to any Node.js host:
- [Railway](https://railway.app) · [Render](https://render.com) · [Fly.io](https://fly.io) · AWS EC2 / App Runner

**Frontend** — Deploy via Firebase Hosting:
```bash
firebase deploy --only hosting
```

Update `API_BASE` in `frontend/js/config.js` to your production backend URL before deploying.

---

## 📋 Firestore Collections

| Collection | Key Fields                                         |
|------------|----------------------------------------------------|
| `alumni`   | uid, name, role, company, batch, industry, skills, connections[] |
| `events`   | title, date, type, location, attendees[], createdBy |
| `jobs`     | title, company, type, tags[], applicants[], postedBy |
