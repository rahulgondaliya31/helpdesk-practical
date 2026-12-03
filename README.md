# PulseDesk — Internal Support Ticket Application

An internal IT & operations support ticket portal built with **React + TypeScript + Redux Toolkit + Tailwind CSS** on the frontend, **Node.js + Express 5 + TypeScript + Socket.IO** on the backend, and **MongoDB (Mongoose)** for persistence.

---

## Functionality

### 1. Authentication & Role-Based Access (`employee`, `agent`, `admin`)
- **Sign Up & Log In**: Users can register (`POST /api/auth/signup`, defaulting to the `employee` role) and log in (`POST /api/auth/login`).
- **Hashed Passwords**: Passwords are hashed with `bcryptjs` and excluded from queries (`select: false`).
- **JWT Session & Profile**: Authenticated requests use `Authorization: Bearer <token>`. On startup, the frontend calls `GET /api/auth/me` to fetch the logged-in user's profile without the password.
- **Role Capabilities**:
  - **Employee**: Raise tickets, view/track their own tickets, comment on their own tickets, and delete their own tickets while status is `open`.
  - **Support Agent**: View all tickets, filter by *All Tickets*, *Raised by Me*, *Assigned to Me*, or *Unassigned Queue*, assign/unassign tickets to themselves or other agents, update ticket status/priority, and comment on any ticket.
  - **Admin**: Includes all Support Agent capabilities plus **Manage Roles** (`PATCH /api/users/:id/role`) to promote/change user roles between `employee`, `agent`, and `admin`.

### 2. Ticket Management
- **Raise Support Ticket**: Modal form with Title, Category (`IT & Access`, `Hardware`, `Software`, `Network & VPN`, `HR & Payroll`, `Other`), Priority (`Low`, `Medium`, `High`, `Urgent`), and Description. Auto-generates sequential ticket numbers (`TKT-1001`, `TKT-1002`, ...).
- **Track Status**: Supports `Open`, `In Progress`, `Waiting on User`, `Resolved`, and `Closed`, with live summary cards at the top.
- **Owner-Only Delete**: Ticket creators can delete their own ticket only while its status is `open` (two-step inline confirmation in the UI, enforced on the backend via `DELETE /api/tickets/:id`).

### 3. Comments & Activity
- Chronological comment thread on each ticket showing author name, role badge, relative timestamp, and message body.

### 4. Search, Filter & Sort
- Debounced search across ticket number (`TKT-1001`), title, and description.
- Filter by **Status**, **Priority**, **Category**, and view tabs (**All**, **Raised by Me**, **Assigned to Me**, **Unassigned Queue**).
- Sort by **Newest First**, **Oldest First**, or **Highest Priority**.

### 5. Real-Time Updates & Notifications
- **Socket.IO WebSockets**: Authenticated via JWT (`socket.handshake.auth.token`) and scoped to user/role rooms (`user:<id>`, `role:agent`, `role:admin`). Ticket creation, status/assignment updates, comments, and deletions sync across connected clients in real time.
- **Toast Notifications**: Redux-driven bottom-right success and error toasts with auto-dismiss.

---

## Disclaimer

- This application was built as a **practical interview task** to demonstrate full-stack TypeScript architecture, JWT authentication, role-based access control, Redux Toolkit state management, Tailwind CSS styling, and Socket.IO real-time updates.
- **Seeded Demo Accounts**: The database seed creates sample accounts with the shared password `password123` and quick-fill buttons on the login screen for testing convenience. Change or remove seeded credentials and use a strong `JWT_SECRET` before any production deployment.
- **Production Note**: The backend uses `tsx` in development to resolve TypeScript path aliases (`@/*`). Running the compiled `dist/index.js` directly with `node` requires a path-alias loader or bundler (see the *Known Notes* section below).

---

## Project Structure

```text
.
├── backend/back/
│   ├── .env.example
│   ├── package.json
│   └── src/
│       ├── app.ts                 # Express app & middleware
│       ├── index.ts               # Server bootstrap, DB connect, seed, Socket.IO
│       ├── routes.ts              # API route definitions
│       ├── config/index.ts        # Environment configuration
│       ├── di/container.ts        # Awilix dependency injection
│       ├── lib/
│       │   ├── db.ts              # Mongoose connection
│       │   ├── logger.ts          # Winston logger
│       │   ├── seed.ts            # Idempotent sample users & tickets seed
│       │   └── socket.ts          # Socket.IO auth & room-scoped emitters
│       ├── middleware/
│       │   ├── auth-middleware.ts # JWT verification & role guards
│       │   └── error-middleware.ts# AppError & Zod body validation
│       └── modules/
│           ├── auth/              # Signup, login, /me profile
│           ├── tickets/           # Ticket CRUD, comments, stats, filters
│           └── users/             # User model, list, admin role updates
└── frontend/
    ├── .env
    ├── package.json
    ├── vite.config.ts             # Vite + Tailwind CSS + /api & /socket.io proxy
    └── src/
        ├── api/client.ts          # Fetch wrapper with Bearer JWT header
        ├── lib/useTicketSocket.ts # Socket.IO client hook
        ├── store/                 # Redux Toolkit (authSlice, ticketsSlice, toastSlice)
        ├── types/ticket.ts        # Shared TypeScript interfaces & label maps
        └── components/            # AuthScreen, TicketDetail, CreateTicketModal, Badges, ToastContainer
```

---

## Prerequisites

- **Node.js v22+** (uses `--env-file` and Vite 8)
- **npm**
- **MongoDB** (local `mongod` or MongoDB Atlas connection string)

---

## Full Steps to Start the Project

### 1. Configure Environment Variables

**Backend** (`backend/back/.env`):
Copy `backend/back/.env.example` to `backend/back/.env` and set your MongoDB URI and JWT secret:

```env
PORT=8000
NODE_ENV=development
JSON_BODY_LIMIT=10mb
CORS_ORIGIN=*
MONGO_URI=mongodb://localhost:27017/pulsedesk
LOG_LEVEL=info
LOG_MAX_FILES=10d
JWT_SECRET=your-secret-key
JWT_EXPIRES_IN=7d
```

> **Note**: If your MongoDB password contains special characters like `@`, URL-encode them (e.g., `@` → `%40`).

**Frontend** (`frontend/.env`):
```env
VITE_API_BASE_URL=http://localhost:8000/api
```

### 2. Install Dependencies

From the project root:

```bash
npm --prefix backend/back install
npm --prefix frontend install
```

### 3. Seed Sample Data (Optional)

The backend automatically seeds sample users and tickets on startup if the `users` collection is empty. You can also run the seed script manually:

```bash
cd backend/back
npm run seed
```

**Seeded Demo Accounts** (password for all: `password123`):
- **Employee**: `alice.johnson@company.internal`
- **Employee**: `bob.patel@company.internal`
- **Support Agent**: `priya.nair@company.internal`
- **Support Agent**: `marcus.chen@company.internal`
- **Admin**: `elena.admin@company.internal`

### 4. Start the Backend Server

```bash
cd backend/back
npm run dev
```

The API and Socket.IO server will start on `http://localhost:8000`.

### 5. Start the Frontend Dev Server

In a separate terminal:

```bash
cd frontend
npm run dev
```

Open the URL printed by Vite (typically `http://localhost:5173`) in your browser.

---

## API Reference

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Health check |
| `POST` | `/api/auth/signup` | Public | Register user (default role: `employee`) |
| `POST` | `/api/auth/login` | Public | Authenticate and receive JWT |
| `GET` | `/api/auth/me` | Authenticated | Fetch logged-in user profile (no password) |
| `GET` | `/api/users` | Authenticated | List users |
| `PATCH` | `/api/users/:id/role` | `admin` | Update a user's role |
| `GET` | `/api/tickets/stats` | Authenticated | Ticket counts by status & unassigned |
| `GET` | `/api/tickets` | Authenticated | Search, filter, and sort tickets |
| `GET` | `/api/tickets/:id` | Authenticated | Get ticket details |
| `POST` | `/api/tickets` | Authenticated | Raise a new ticket |
| `PATCH` | `/api/tickets/:id` | `agent`, `admin` | Assign agent, update status/priority |
| `POST` | `/api/tickets/:id/comments` | Authenticated | Add comment to ticket |
| `DELETE` | `/api/tickets/:id` | Ticket owner | Delete ticket (only when `open`) |
