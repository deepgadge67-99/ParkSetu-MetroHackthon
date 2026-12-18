<<<<<<< HEAD
# ParkSetu-MetroHackthon
=======
# ParkSmart Nagpur

> **"Don't Park on the Main Road. Discover Parking Around the Corner."**

ParkSmart Nagpur is a full-stack smart urban parking discovery, reservation, QR gate check-in/out, and municipal traffic analytics platform designed for Nagpur's busiest commercial and transit corridors (Sitabuldi, Dharampeth, Sadar, Civil Lines, Ramdaspeth, Shankar Nagar, and Wardha Road).

---

## Key Features

- **4 Role-Isolated Portals:** `DRIVER`, `PARKING_PROVIDER`, `ADMIN`, and `TRAFFIC_AUTHORITY` with `bcryptjs` password hashing, server-enforced RBAC, and HttpOnly JWT cookie authentication.
- **Smart OpenStreetMap Discovery (`/map`):** Leaflet + React Leaflet map with browser geolocation, **Haversine straight-line distance** (explicitly distinguished from road navigation), green/yellow/red availability markers, vehicle filtering (Car/Bike), and Google Maps / OSRM road route links.
- **Optional Advance Booking & Session Management:** Serializable PostgreSQL transactions preventing double booking and over-capacity reservations, booking confirmation codes, 30-minute arrival grace expiry, and full check-in/check-out lifecycle with duration and INR fee calculation. Advance reservations are optional per location (`supportsBooking`).
- **Signed QR Gate System & Real-Time Socket.IO:** Per-location HS256 signed QR codes with rotation, duplicate-scan prevention, `AvailabilityHistory` tracking, freshness/source indicators, and live Socket.IO updates across Driver cards, Leaflet maps, and Provider dashboards.
- **Traffic Authority & Analytics Dashboard:** Recharts visualizations (occupancy bar, utilization line, area comparison, Car/Bike demand), Leaflet pressure heatmap, measured Before/After pilot comparison (strictly separated from simulated targets), field observation logging, and downloadable CSV/JSON reports.
- **Notifications & Multilingual Accessibility:** PostgreSQL-persisted notifications and reports (submit, track, Admin resolve), **English / मराठी (Marathi) / हिंदी (Hindi)** language switcher, browser **Voice Search**, skip-to-content link, and touch-friendly keyboard-accessible controls.

---

## Project Structure

```text
ParkSetu/
├── render.yaml                       # Render Blueprint (Backend Web Service + Managed PostgreSQL)
├── docs/
│   └── HACKATHON_PRESENTATION.md     # 8-section hackathon pitch & architecture deck
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma             # PostgreSQL + Prisma schema
│   │   └── seed.js                   # 4 role accounts, 8 Nagpur hubs, sessions, observations, complaints
│   ├── src/
│   │   ├── app.js                    # Express app, Helmet, CORS, rate limiter, error handlers
│   │   ├── server.js                 # HTTP + authenticated Socket.IO server
│   │   ├── config/                   # env.js, cors.js, prisma.js
│   │   ├── constants/                # roles.js
│   │   ├── controllers/              # auth, admin, authority, booking, health, notification, parking, portal, provider, qr, report
│   │   ├── middlewares/              # auth, authorize, rateLimiter, notFound, errorHandler
│   │   ├── models/                   # Prisma data-access layer
│   │   ├── realtime/                 # socketServer.js (Socket.IO auth & room broadcasts)
│   │   ├── routes/                   # REST API v1 routers
│   │   ├── services/                 # Business logic & Serializable PostgreSQL transactions
│   │   └── utils/                    # ApiError, asyncHandler, geo (Haversine), jwt, qrToken, validators
│   └── tests/                        # Node.js test suites (9 files)
└── frontend/
    ├── vercel.json                   # Vercel SPA rewrites & security headers
    ├── vite.config.js                # Vite + Tailwind + manual chunk splitting
    └── src/
        ├── components/               # ui, layout, common, auth, landing, map, driver, provider, authority, dashboard
        ├── context/                  # AppContext, AuthContext, LanguageContext
        ├── hooks/                    # useGeolocation, useHealthCheck, useRealtimeAvailability, useVoiceSearch
        ├── i18n/                     # English, Marathi, Hindi translations
        ├── pages/                    # HomePage, SmartMapPage, LoginPage, RegisterPage, SystemStatusPage & 4 Role Dashboards
        ├── routes/                   # AppRouter.jsx (lazy-loaded routes + ProtectedRoute/GuestRoute)
        └── services/                 # Axios API clients
```

---

## Local Installation & Setup

### Prerequisites
- **Node.js** v18+ (tested with Node.js v26.15.0)
- **PostgreSQL** 14+ running locally or via cloud URL

### 1. Backend Setup

```powershell
cd backend
npm install
copy .env.example .env
```

Edit `backend/.env` with your PostgreSQL `DATABASE_URL` and a strong `JWT_SECRET`, then run:

```powershell
npx prisma generate
npx prisma migrate dev --name init_parksmart_nagpur
npm run prisma:seed
npm test
npm run dev
```

The Express API and Socket.IO server run on `http://localhost:5000`.

### 2. Frontend Setup

```powershell
cd frontend
npm install
copy .env.example .env
npm run lint
npm run dev
```

The React + Vite frontend runs on `http://localhost:5173`.

---

## Environment Variables

### Backend (`backend/.env`)

| Variable | Description | Local Default |
| --- | --- | --- |
| `PORT` | Express + Socket.IO server port | `5000` |
| `NODE_ENV` | `development`, `test`, or `production` | `development` |
| `CLIENT_URL` | Comma-separated allowed CORS origins | `http://localhost:5173` |
| `DATABASE_URL` | PostgreSQL connection string | `postgresql://postgres:postgres@localhost:5432/parksmart_nagpur?schema=public` |
| `JWT_SECRET` | Secret key for signing JWTs & QR tokens (32+ chars in prod) | Dev secret |
| `JWT_EXPIRES_IN` | JWT expiration duration | `7d` |
| `AUTH_COOKIE_NAME` | HttpOnly auth cookie name | `parksmart_token` |
| `AUTH_COOKIE_SAME_SITE` | `lax` for local HTTP; `none` for cross-origin HTTPS (Vercel + Render) | `lax` (dev) / `none` (prod) |

### Frontend (`frontend/.env`)

| Variable | Description | Local Default |
| --- | --- | --- |
| `VITE_APP_NAME` | Application title | `ParkSmart Nagpur` |
| `VITE_API_BASE_URL` | Backend REST API v1 URL | `http://localhost:5000/api/v1` |
| `VITE_SOCKET_URL` | Socket.IO server origin (defaults to API origin) | `http://localhost:5000` |

---

## Database Schema Summary

Defined in [`backend/prisma/schema.prisma`](backend/prisma/schema.prisma):

- **`User`:** `id`, `fullName`, `email` (unique), `phone`, `passwordHash`, `role` (`DRIVER` | `PARKING_PROVIDER` | `ADMIN` | `TRAFFIC_AUTHORITY`), `isActive`, `tokenVersion`.
- **`ParkingLocation`:** Geo coordinates (`latitude`, `longitude`), `parkingType`, `totalCapacity`, `carCapacity`, `bikeCapacity`, `availableCarSpaces`, `availableBikeSpaces`, `supportsBooking`, `isFree`, `carRatePerHour`, `bikeRatePerHour`, `openingTime`, `closingTime`, `qrTokenSecret`, `availabilitySource`, `approvalStatus` (`APPROVED` | `PENDING` | `REJECTED` | `SUSPENDED`), `isVerified`, `providerId`.
- **`AvailabilityHistory`:** Timestamped occupancy snapshots & update source (`PROVIDER_MANUAL`, `QR_SCAN`, `BOOKING_SYSTEM`, `ADMIN_OVERRIDE`).
- **`Booking`:** `bookingCode`, `vehicleType`, `vehicleNumber`, `arrivalTime`, `durationMinutes`, `endTime`, `expiresAt`, `estimatedAmount`, `status` (`CONFIRMED` | `CHECKED_IN` | `COMPLETED` | `CANCELLED` | `EXPIRED`).
- **`ParkingSession`:** `parkingLocationId`, optional `bookingId`, `vehicleNumber`, `vehicleType`, `bayCode`, `status` (`ACTIVE` | `COMPLETED` | `CANCELLED`), `entryTime`, `exitTime`, `durationMinutes`, `feeAmount`.
- **`Complaint`:** `category` (`INCORRECT_AVAILABILITY`, `BLOCKED_ENTRANCE`, `UNAUTHORIZED_PARKING`, `INCORRECT_INFORMATION`, `OTHER`), `issueType`, `description`, `status` (`OPEN` | `IN_REVIEW` | `RESOLVED` | `DISMISSED`), `adminNotes`.
- **`Notification`:** `userId`, `type`, `title`, `message`, `isRead`, `relatedId`.
- **`MainRoadObservation`:** `corridorName`, `area`, `latitude`, `longitude`, `observedParkedCount`, `congestionLevel`, `pilotPhase` (`BEFORE_PILOT` | `AFTER_PILOT`), `isSimulated`.
- **`ActivityLog`:** Admin & provider audit trail.

---

## REST API Endpoints (`/api/v1`)

| Group | Endpoints | Access |
| --- | --- | --- |
| **Health** | `GET /health` | Public |
| **Auth** | `POST /auth/register`, `POST /auth/register-provider`, `POST /auth/login`, `POST /auth/logout`, `GET /auth/me` | Public / Authenticated |
| **Discovery** | `GET /parking/approved`, `GET /parking/nearby`, `GET /parking/recommended`, `GET /parking/:id` | Public (Approved & verified only) |
| **Bookings & Sessions** | `GET /bookings/my`, `POST /bookings`, `GET /bookings/:id`, `POST /bookings/:id/cancel`, `GET /bookings/provider/upcoming`, `GET /sessions/my`, `POST /sessions/check-in`, `POST /sessions/:id/check-out` | Role-enforced |
| **QR & History** | `GET /qr/location/:locationId`, `POST /qr/location/:locationId/rotate`, `POST /qr/scan`, `GET /qr/history/:locationId` | Provider / Driver / Admin |
| **Provider** | `GET /provider/overview`, `GET/POST /provider/locations`, `PATCH /provider/locations/:id`, `POST /provider/locations/:id/submit`, `PATCH /provider/locations/:id/availability`, `PATCH /provider/locations/:id/hours`, `GET /provider/sessions`, `POST /provider/sessions/:id/checkout`, `GET /provider/reports` | `PARKING_PROVIDER` (own lots only) |
| **Admin** | `GET /admin/overview`, `GET /admin/stats`, `GET/POST /admin/users`, `PATCH /admin/users/:id/role`, `PATCH /admin/users/:id/status`, `GET /admin/providers`, `GET /admin/locations`, `POST /admin/locations/:id/approve`, `POST /admin/locations/:id/reject`, `POST /admin/locations/:id/suspend`, `GET /admin/availability`, `GET /admin/complaints`, `PATCH /admin/complaints/:id`, `GET /admin/activity-logs` | `ADMIN` |
| **Traffic Authority** | `GET /authority/analytics`, `GET /authority/reports/export`, `POST /authority/observations` | `TRAFFIC_AUTHORITY` / `ADMIN` (read-only analytics) |
| **Notifications & Reports** | `GET /notifications`, `POST /notifications/session-reminders`, `PATCH /notifications/read-all`, `PATCH /notifications/:id/read`, `GET /reports/my`, `POST /reports`, `GET /reports/admin`, `PATCH /reports/:id/resolve` | Authenticated / `ADMIN` |

---

## Hackathon Demo Accounts

All seeded accounts use password **`Password@123`**:

| Role | Email | Redirect Route |
| --- | --- | --- |
| **Driver** | `driver@parksmartnagpur.in` | `/dashboard/driver` |
| **Parking Provider** | `provider@parksmartnagpur.in` | `/dashboard/provider` |
| **Admin** | `admin@parksmartnagpur.in` | `/dashboard/admin` |
| **Traffic Authority** | `authority@parksmartnagpur.in` | `/dashboard/authority` |

---

## Deployment (Vercel + Render)

### Backend + PostgreSQL on Render
1. Push this repository to GitHub.
2. Create a Blueprint in Render using [`render.yaml`](render.yaml) (provisions `parksmart-nagpur-db` PostgreSQL and `parksmart-nagpur-api` Node web service).
3. Set `CLIENT_URL` in Render to your Vercel frontend URL (e.g. `https://parksmart-nagpur.vercel.app`) and confirm `AUTH_COOKIE_SAME_SITE=none`.
4. After first deploy, run `npm run prisma:seed` in the Render shell to populate demo Nagpur locations and role accounts.
5. Verify `https://<your-render-service>.onrender.com/api/v1/health`.

### Frontend on Vercel
1. Import the repo in Vercel and set **Root Directory** to `frontend` (uses [`frontend/vercel.json`](frontend/vercel.json)).
2. Configure environment variables:
   - `VITE_API_BASE_URL=https://<your-render-service>.onrender.com/api/v1`
   - `VITE_SOCKET_URL=https://<your-render-service>.onrender.com`
3. Deploy and verify login, map discovery, and Socket.IO live sync.

---

## Presentation & Screenshots

- Full Hackathon Presentation Deck: [`docs/HACKATHON_PRESENTATION.md`](docs/HACKATHON_PRESENTATION.md)
- Add captured browser screenshots of your live demo to `docs/screenshots/` before your pitch if desired.
>>>>>>> cc27e44 (Initial commit - ParkSetu)
