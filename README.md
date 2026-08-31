# Blood Bank Management System

A full-stack blood bank application with a React/TypeScript frontend and a Flask/PostgreSQL backend.

## Requirements

- Windows 10 or later
- Node.js 18 or later
- Python 3.10 or later
- PostgreSQL 14 or later
- Git (optional)

## Setup On Another PC

### 1. Copy the project

Open PowerShell in the project folder:

```powershell
cd "Blood Bank Management System (2)"
```

### 2. Create the PostgreSQL database

Open `psql` as a PostgreSQL administrator:

```sql
CREATE USER blood_user WITH PASSWORD 'blood_pass';
CREATE DATABASE blood_bank_db OWNER blood_user;
GRANT ALL PRIVILEGES ON DATABASE blood_bank_db TO blood_user;
```

### 3. Install and seed the backend

```powershell
cd backend
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
python seed_db.py
```

`seed_db.py` deletes and recreates all application tables. Do not run it on a database containing data that must be kept.

The default database connection is:

```text
postgresql://blood_user:blood_pass@localhost:5432/blood_bank_db
```

To use another database, set `DATABASE_URL` before starting Flask or place it in `backend/.env`.

### 4. Start the backend

```powershell
python app.py
```

Backend: `http://localhost:5000`

### 5. Install and start the frontend

Open a second PowerShell window in the project root:

```powershell
pnpm install
pnpm dev
```

If `pnpm` is not installed:

```powershell
npm install -g pnpm
```

Frontend: `http://localhost:5173`

The frontend uses `http://localhost:5000/api` by default. To change it, create a root `.env` file:

```env
VITE_API_BASE_URL=http://localhost:5000/api
```

## Demo Accounts After Seeding

The current seed script creates:

- Admin: `admin@bloodbank.com` / `admin123`
- Donor: `alex@email.com` / `password123`
- Hospital: `memorial@hospital.com` / `hospital123`

New accounts and emergency requests require valid Indian mobile numbers.

## Database Structure

The backend uses SQLAlchemy models in `backend/models.py`.

| Table | Purpose |
| --- | --- |
| `users` | Donors, patients, and admin accounts. Stores blood group, contact, donation total, last donation, and 90-day eligibility data. |
| `hospitals` | Verified hospitals and blood banks. |
| `blood_inventory` | Blood-group stock for each hospital. |
| `blood_requests` | Patient requests, emergency flag, hospital, status, and requester. |
| `donations` | Scheduled, completed, cancelled, or rejected donor appointments. |
| `donation_help` | Donor offers for a blood request, including Admin acceptance/rejection and linked donation. |
| `admin_logs` | Administrative activity records. |

Important relationships:

- A user can create many blood requests.
- A hospital can have many inventory records and blood requests.
- A blood request can have many donor help offers.
- One accepted help offer creates one linked donation appointment.
- Fulfilling the request completes the accepted donation and starts the donor's 90-day cooldown.

## Main Workflow

1. A patient submits an emergency request for a verified hospital.
2. Other users see pending emergency requests on Home.
3. An eligible donor selects `I can help` and submits an Indian mobile number.
4. Admin accepts one donor and rejects other offers.
5. Admin marks the request fulfilled after the donation is completed.
6. The accepted donor's Profile shows the patient helped, completed donation, updated total, and next eligible date.

## API Overview

```text
POST /api/auth/register
POST /api/auth/login
POST /api/auth/admin/login
GET  /api/hospitals
GET  /api/inventory
GET  /api/requests
POST /api/requests
PUT  /api/requests/<request_id>
POST /api/requests/<request_id>/help
PUT  /api/requests/help/<help_id>
GET  /api/donations
POST /api/donations
PUT  /api/donations/<donation_id>
GET  /api/users/profile
PUT  /api/users/profile
GET  /api/admin/stats
```

Most endpoints require a JWT access token. Admin actions require an admin token.

## Troubleshooting

Check the backend:

```powershell
curl http://localhost:5000/api/health
```

Expected response:

```json
{"status":"ok","message":"Blood Bank Management System API is running"}
```

If the frontend cannot load data:

1. Confirm PostgreSQL is running.
2. Confirm the backend is running on port 5000.
3. Confirm the database URL and credentials.
4. Check the backend terminal for errors.
5. Confirm the browser is using the correct `VITE_API_BASE_URL`.

Run a production frontend check with:

```powershell
pnpm build
```
