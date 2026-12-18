# ParkSmart Nagpur — Hackathon Presentation

> **"Don't Park on the Main Road. Discover Parking Around the Corner."**

---

## 1. Problem Statement

Across Nagpur's busiest commercial and transit corridors — **Sitabuldi (Variety Square)**, **Dharampeth (WHC Road)**, **Sadar (Mount Road)**, **Ramdaspeth**, and **Itwari** — commuters routinely park along the main carriageway because they lack visibility into organized off-street parking lots and side-lane bays located just 80–200 meters around the corner.

This causes:
- **Severe lane bottlenecks:** Double-parked two-wheelers and cars narrow active traffic lanes by up to a full carriageway.
- **Wasted cruising time & emissions:** Drivers circle congested market squares searching blindly for space.
- **Underutilized off-street capacity:** Legal corner lots, covered decks, and Metro Park & Ride bays sit partially empty while main roads gridlock.
- **Lack of municipal telemetry:** Traffic authorities lack structured, measured data comparing main-road parking pressure against corner-bay absorption.

---

## 2. Proposed Solution

**ParkSmart Nagpur** is a full-stack smart urban parking discovery, reservation, QR gate check-in/out, and municipal analytics platform built around four role-isolated portals:

1. **Driver Portal & Smart Map:**
   - Discovers **legally approved & verified** off-street parking on an interactive **Leaflet + OpenStreetMap** map using browser GPS and **Haversine straight-line distance** (explicitly distinguished from road-navigation routing via Google Maps / OSRM).
   - Color-coded live markers (**Green** = Available, **Yellow** = Limited, **Red** = Full), vehicle-type filtering (**Car / Bike**), multi-factor recommendations, optional advance booking (only for participating providers), QR gate check-in/out, multilingual UI (**English / Marathi / Hindi**), and **voice-assisted search**.
2. **Parking Provider Portal:**
   - Self-registration and lot management strictly isolated by provider ownership.
   - New lots stay `PENDING` until verified and approved by an Administrator.
   - Live manual availability updates (bounded by capacity), operating hours management, walk-in & reservation check-in/out, utilization reports, and **per-location signed QR codes** with rotation.
3. **Admin Control Center:**
   - Live PostgreSQL KPIs, user/role provisioning, provider directory, location approval/rejection/suspension workflow with map coordinates, availability monitoring, audit activity logs, and report resolution.
4. **Traffic Authority & Analytics Portal:**
   - Read-only oversight of approved capacity, side-lane bay utilization, **Recharts** demand/trend/comparison charts, **Leaflet** pressure heatmap, measured main-road field observations, downloadable CSV/JSON reports, and a **Before-and-After Pilot Comparison** that strictly separates measured field observations from simulated planning benchmarks.

---

## 3. Technology Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 19, Vite 6, Tailwind CSS 4, React Router 7, Lucide React |
| **Maps & Charts** | Leaflet, React Leaflet, OpenStreetMap tiles, Recharts |
| **Real-Time & HTTP** | Socket.IO Client (`withCredentials`), Axios |
| **Backend** | Node.js (ESM), Express 4, Socket.IO 4, Helmet, CORS, Morgan, Custom Rate Limiter |
| **Database & ORM** | PostgreSQL, Prisma ORM 6 (`Serializable` transactions) |
| **Security & QR** | `bcryptjs` (12 salt rounds), `jsonwebtoken` (HttpOnly JWT cookies), `qrcode` |
| **Testing & Tooling** | Node.js built-in test runner (`node --test`), ESLint |
| **Deployment** | Vercel (Frontend SPA) + Render (Backend Web Service + Managed PostgreSQL) |

---

## 4. System Architecture

```mermaid
flowchart LR
    U["Browser Clients<br/>(Driver / Provider / Admin / Authority)"] -->|HTTPS + HttpOnly Cookie| V["Vercel Frontend<br/>React + Vite + Leaflet + Recharts"]
    V -->|REST API /api/v1/*| R["Render Backend<br/>Express + RBAC + Rate Limiter"]
    V <-->|WebSocket + Cookie Auth| S["Socket.IO Server<br/>Role & Provider Rooms"]
    R <-->|Prisma ORM + Serializable Tx| DB[("PostgreSQL<br/>Users, Locations, Bookings,<br/>Sessions, History, Reports")]
    S --> R
```

**Key Architectural Decisions:**
- **Server-Authoritative RBAC:** Roles (`DRIVER`, `PARKING_PROVIDER`, `ADMIN`, `TRAFFIC_AUTHORITY`) are never trusted from the browser; `authenticate` re-hydrates user status and `tokenVersion` from PostgreSQL on every request.
- **Transactional Integrity:** Bookings, cancellations, expiries, QR scans, and check-ins/check-outs execute inside `Serializable` PostgreSQL transactions so capacity never drops below `0` or exceeds `totalCapacity`.
- **Authenticated Real-Time Sync:** Socket.IO handshakes verify the HttpOnly JWT cookie and broadcast `parking:availability_updated` and `notification:new` events only after PostgreSQL commits.

---

## 5. Database Design

Core Prisma models in [`backend/prisma/schema.prisma`](../backend/prisma/schema.prisma):

- **`User`:** Accounts across all 4 roles (`DRIVER`, `PARKING_PROVIDER`, `ADMIN`, `TRAFFIC_AUTHORITY`) with `passwordHash`, `isActive`, and `tokenVersion`.
- **`ParkingLocation`:** Geo-indexed Nagpur parking hubs with `carCapacity`, `bikeCapacity`, `availableCarSpaces`, `availableBikeSpaces`, `supportsBooking`, `approvalStatus` (`APPROVED`, `PENDING`, `REJECTED`, `SUSPENDED`), `isVerified`, `qrTokenSecret`, and `availabilitySource`.
- **`AvailabilityHistory`:** Time-series snapshots of occupancy and update source (`PROVIDER_MANUAL`, `QR_SCAN`, `BOOKING_SYSTEM`, `ADMIN_OVERRIDE`).
- **`Booking`:** Optional reservations for participating lots with `bookingCode`, `arrivalTime`, `durationMinutes`, `endTime`, `expiresAt` (30-min grace window), and `status` (`CONFIRMED`, `CHECKED_IN`, `COMPLETED`, `CANCELLED`, `EXPIRED`).
- **`ParkingSession`:** Active & completed parking sessions recording `entryTime`, `exitTime`, `durationMinutes`, `feeAmount`, and `bayCode`.
- **`Complaint` & `Notification`:** Issue reports (`INCORRECT_AVAILABILITY`, `BLOCKED_ENTRANCE`, `UNAUTHORIZED_PARKING`, `INCORRECT_INFORMATION`) and user notifications persisted in PostgreSQL.
- **`MainRoadObservation` & `ActivityLog`:** Measured `BEFORE_PILOT` / `AFTER_PILOT` field counts (`isSimulated: false`) and admin audit logs.

---

## 6. Application Demonstration Flow

1. **Landing & Live Smart Map (`/`, `/map`):**
   - Demonstrate Nagpur corner-parking discovery with green/yellow/red markers, Haversine straight-line distance vs. Google Maps/OSM road route links, and exclusion of unverified lots.
2. **Driver Journey (`/login` -> `/dashboard/driver`):**
   - Sign in with `driver@parksmartnagpur.in` / `Password@123`.
   - Switch between **English / मराठी / हिंदी** and test voice search or filters.
   - Reserve a bay at **Modi Lane Corner Parking** (advance booking enabled) vs. view **Shankar Nagar Square Side Bay** (`Walk-In Only`).
   - Use **Scan QR Gate** to check in/out and watch availability update live.
3. **Provider Journey (`/dashboard/provider`):**
   - Sign in with `provider@parksmartnagpur.in` / `Password@123`.
   - Display a location's signed **QR code**, update manual availability (seeing live Socket.IO sync on the Driver view), check in/out vehicles, or register a new location (`PENDING` approval).
4. **Admin Journey (`/dashboard/admin`):**
   - Sign in with `admin@parksmartnagpur.in` / `Password@123`.
   - Review pending location submissions on the map, approve/reject/suspend locations, and resolve a driver report (triggering a live notification to the driver).
5. **Traffic Authority Journey (`/dashboard/authority`):**
   - Sign in with `authority@parksmartnagpur.in` / `Password@123`.
   - Filter by date range and Nagpur area, inspect Recharts graphs and the Leaflet pressure heatmap, compare measured Before/After pilot counts, log a field observation, and download a CSV/JSON report.

---

## 7. Expected Impact

- **10–15 minutes saved per trip** by guiding commuters directly to open side-street bays instead of circling congested squares.
- **Reclaimed main-road carriageway width** across high-density Nagpur markets by shifting parked vehicles around the corner.
- **Higher utilization of existing off-street lots & Metro Park & Ride hubs** without building expensive new concrete infrastructure first.
- **Evidence-based urban planning** through date-wise occupancy history, side-lane utilization metrics, and measured Before/After pilot tracking.

---

## 8. Future Scope

- **ANPR / Ultrasonic Bay Sensors:** Plug automated entry-gate cameras or IoT bay sensors into the existing `AvailabilitySource` pipeline alongside QR and manual updates.
- **Nagpur Metro MahaCard & UPI Autopay:** Seamless digital fee settlement upon QR check-out.
- **Municipal E-Challan & Enforcement Sync:** Real-time alerts for Nagpur Traffic Police when kerbside observation counts spike near open corner lots.
- **Predictive Peak-Hour Forecasting:** Use historical `AvailabilityHistory` and `ParkingSession` data to forecast evening rush capacity across Sitabuldi and Dharampeth.
