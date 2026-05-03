# 🗓️ Odoo Appointment Booking System

A full-stack MERN web application for the Odoo Hackathon. Supports real-time appointment booking with Customer, Organiser, and Admin roles.

---

## 🚀 Tech Stack

| Layer      | Technology                            |
|------------|---------------------------------------|
| Frontend   | React.js (Vite) + Tailwind CSS        |
| Charts     | Chart.js + react-chartjs-2            |
| Routing    | React Router DOM v6                   |
| Backend    | Node.js + Express.js                  |
| Database   | MongoDB Atlas + Mongoose              |
| Auth       | JWT + OTP via Nodemailer (Gmail)      |
| Security   | bcryptjs, Role-based middleware       |

---

## 📁 Project Structure

```
appointment-system/
├── server/               # Express backend
│   ├── src/
│   │   ├── config/       # DB connection
│   │   ├── models/       # Mongoose models
│   │   ├── controllers/  # Business logic
│   │   ├── routes/       # API routes
│   │   ├── middleware/   # Auth, role, error
│   │   └── utils/        # Email, slots, seed
│   └── .env.example
│
└── client/               # React frontend (Vite)
    └── src/
        ├── pages/        # All pages by role
        ├── components/   # Shared components
        ├── context/      # Auth + Theme
        ├── api/          # Axios instance
        └── routes/       # Protected routing
```

---

## ⚙️ Setup Instructions

### 1. Clone & Install

```bash
# Install backend dependencies
cd server
npm install

# Install frontend dependencies
cd ../client
npm install
```

### 2. Configure Environment Variables

```bash
# In /server directory
cp .env.example .env
```

Edit `.env` with your actual values:

```env
PORT=5000
MONGODB_URI=mongodb+srv://<user>:<pass>@cluster0.mongodb.net/appointment-system
JWT_SECRET=your_secret_key_here
JWT_EXPIRES_IN=7d

EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your_gmail@gmail.com
EMAIL_PASS=your_gmail_app_password

ADMIN_NAME=Super Admin
ADMIN_EMAIL=admin@odoo.com
ADMIN_PASSWORD=Admin@123456

CLIENT_URL=http://localhost:5173
```

> **Gmail App Password:** Go to Google Account → Security → 2-Step Verification → App Passwords

### 3. Seed the Admin Account

```bash
cd server
npm run seed
```

This creates the admin account using the values from your `.env`.

### 4. Start the Application

```bash
# Terminal 1 — Backend
cd server
npm run dev

# Terminal 2 — Frontend
cd client
npm run dev
```

Visit: **http://localhost:5173**

---

## 👤 Default Accounts

| Role      | Email             | Password      |
|-----------|-------------------|---------------|
| Admin     | admin@odoo.com    | Admin@123456  |
| Customer  | Register via UI   | —             |
| Organiser | Register via UI   | —             |

---

## 🗂️ API Endpoints

### Auth
| Method | Endpoint                   | Description           |
|--------|----------------------------|-----------------------|
| POST   | /api/auth/register         | Register customer/org |
| POST   | /api/auth/verify-otp       | Verify OTP            |
| POST   | /api/auth/login            | Customer/Org login    |
| POST   | /api/auth/admin-login      | Admin login           |
| POST   | /api/auth/forgot-password  | Send reset OTP        |
| POST   | /api/auth/reset-password   | Reset password        |
| GET    | /api/auth/me               | Get current user      |

### Services
| Method | Endpoint                       | Description            |
|--------|--------------------------------|------------------------|
| POST   | /api/services                  | Create service (Org)   |
| GET    | /api/services                  | Get my services (Org)  |
| GET    | /api/services/published        | All public services    |
| GET    | /api/services/:id              | Get single service     |
| PUT    | /api/services/:id              | Update service         |
| PATCH  | /api/services/:id/publish      | Toggle publish         |
| DELETE | /api/services/:id              | Delete service         |

### Bookings
| Method | Endpoint                          | Description              |
|--------|-----------------------------------|--------------------------|
| GET    | /api/bookings/availability        | Get available slots      |
| POST   | /api/bookings                     | Create booking           |
| GET    | /api/bookings/my                  | Customer's bookings      |
| GET    | /api/bookings/organiser           | Organiser's bookings     |
| PATCH  | /api/bookings/:id/cancel          | Cancel booking           |
| PATCH  | /api/bookings/:id/reschedule      | Reschedule booking       |
| PATCH  | /api/bookings/:id/confirm         | Confirm (Org)            |
| PATCH  | /api/bookings/:id/reject          | Reject (Org)             |

### Admin
| Method | Endpoint                          | Description         |
|--------|-----------------------------------|---------------------|
| GET    | /api/admin/dashboard              | Dashboard stats     |
| GET    | /api/admin/users                  | All users           |
| PATCH  | /api/admin/users/:id/status       | Toggle active       |
| PATCH  | /api/admin/users/:id/role         | Change role         |
| GET    | /api/admin/bookings               | All bookings        |

### Reports
| Method | Endpoint                          | Description           |
|--------|-----------------------------------|-----------------------|
| GET    | /api/reports/overview             | Summary stats         |
| GET    | /api/reports/peak-hours           | Booking hour analysis |
| GET    | /api/reports/provider-utilization | Provider stats        |
| GET    | /api/reports/monthly-trends       | Monthly trend         |

---

## 🎯 Key Features

- ✅ **OTP Email Verification** — Signup & password reset
- ✅ **Real-time Slot Availability** — No double bookings
- ✅ **Capacity Control** — Max bookings per slot
- ✅ **Manual / Auto Confirmation** — Organiser control
- ✅ **Reschedule & Cancel** — Full lifecycle management
- ✅ **Chart.js Analytics** — Admin + Organiser dashboards
- ✅ **Dark / Light Theme** — Toggle from any page
- ✅ **Role-based Access Control** — Customer / Organiser / Admin
- ✅ **Weekly & Flexible Schedules** — Custom working hours
- ✅ **Custom Booking Questions** — Per-service forms
- ✅ **Share Unpublished Services** — Private links
- ✅ **Visual Calendar** — Organiser booking calendar

---

## 🌐 Deployment

### Frontend (Vite Build)
```bash
cd client
npm run build
# Deploy /dist to Netlify, Vercel, or serve statically
```

### Backend (Node.js)
```bash
# Using PM2 on a server
npm install -g pm2
cd server
pm2 start src/server.js --name appointment-api
```

Or deploy to **Render** / **Railway** / **AWS EC2**.

---

## 🔐 Security Notes

- Passwords hashed with **bcryptjs** (salt rounds: 12)
- JWT tokens expire in **7 days**
- Admin cannot be registered publicly (seed-only)
- All private routes protected by middleware
- CORS configured for frontend URL only
- Sensitive fields (password) excluded from all responses

---

Built for **Odoo Hackathon** 🚀
