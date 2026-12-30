# Agent Performance Analytics Dashboard

A full-stack call center analytics dashboard built with **React + Vite** on the frontend and **Spring Boot (Java 21) + MySQL** on the backend.

## Features

- **Authentication & Role-Based Access**: JWT (`HS256`) authentication with `ADMIN` and `SUPERVISOR` roles, BCrypt password hashing, and admin-only audit logs and user list.
- **Dashboard & Analytics**: KPI summary cards, agent availability status, call trend charts (daily/weekly/monthly), queue breakdown charts, period-over-period agent scoring, multi-agent comparison, 6-week growth tracking, and CSV/PDF report exports.
- **Operations & Quality**: Automated SLA alerts, anomaly detection, coaching/improvement plan tracking, hourly staffing recommendations & shift timelines, CSAT feedback analytics, and data quality checks.
- **Management**: Agent CRUD, queue CRUD & reactivation, paginated/filtered call logs, and bulk CSV call-log upload with row-level validation.

## Prerequisites

- **Java 21** (JDK 21)
- **MySQL 8+** running on `localhost:3306` with database `call_center_db`
- **Node.js 18+** and `npm`

## Setup & Run

### 1. Backend (`backend/`)

1. Ensure MySQL is running and the `call_center_db` schema is initialized.
2. Configure `backend/src/main/resources/application.properties` if your MySQL username/password differs.
3. Set the JWT signing secret (at least 32 characters for HS256) and start the Spring Boot server:

```powershell
cd backend
$env:JWT_SECRET = "your-32-plus-character-secret-key-here"
.\mvnw.cmd spring-boot:run
```

The backend runs on `http://localhost:8080`.

### 2. Frontend (`frontend/`)

1. Install dependencies and start the Vite dev server:

```powershell
cd frontend
npm install
npm run dev
```

The frontend runs on `http://localhost:5173` and proxies `/api` requests to `http://localhost:8080`.

### 3. Production Build & Lint

```powershell
cd frontend
npm run build
npm run lint
```
