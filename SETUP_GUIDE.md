# Blood Bank Management System - Complete Setup Guide

## Prerequisites

### Step 1: Install Required Software

#### 1.1 Python (3.10 or 3.11)
- Download from https://www.python.org/downloads/
- **Important:** Check "Add Python to PATH" during installation
- Verify: `python --version`

#### 1.2 Node.js (LTS version)
- Download from https://nodejs.org/
- Verify: `node --version` and `npm --version`

#### 1.3 PostgreSQL (Latest version)
- Download from https://www.postgresql.org/download/
- Install and remember the password you set for `postgres` user
- Verify: `psql --version`

#### 1.4 pnpm (Package Manager)
```powershell
npm install -g pnpm
pnpm --version
```

---

## Database Setup

### Step 2: Create PostgreSQL Database

Open PowerShell and create the database:

```powershell
# Connect to PostgreSQL as admin
psql -U postgres

# Inside psql, run:
CREATE USER blood_user WITH PASSWORD 'blood_pass';
CREATE DATABASE blood_bank_db OWNER blood_user;
GRANT ALL PRIVILEGES ON DATABASE blood_bank_db TO blood_user;
\q
```

Verify connection:
```powershell
psql -U blood_user -h localhost blood_bank_db
# You should see: blood_bank_db=>
# Type \q to exit
```

---

## Backend Setup

### Step 3: Install Backend Dependencies

```powershell
cd backend
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
```

**Expected output:** All packages installed successfully

### Step 4: Initialize Database Tables

```powershell
# Make sure venv is activated (you should see (venv) in your terminal)
python seed_db.py
```

**Expected output:**
```
Creating database tables...
[SUCCESS] Database tables created successfully!
```

### Step 5: Run Flask Backend

```powershell
# Still in backend folder with venv activated
python app.py
```

**Expected output:**
```
Running on http://localhost:5000
Press CTRL+C to quit
```

**Keep this terminal open!** (Open a new PowerShell for next steps)

---

## Frontend Setup

### Step 6: Install Frontend Dependencies

Open a **new PowerShell** window:

```powershell
cd path/to/Blood\ Bank\ Management\ System
pnpm install
```

**Expected output:** All packages installed, lock file created

### Step 7: Run Frontend Development Server

```powershell
pnpm run dev
```

**Expected output:**
```
VITE v... ready in ... ms

➜  Local:   http://localhost:5173/
➜  press h + enter to show help
```

---

## Access the Application

### Step 8: Open in Browser

1. Open http://localhost:5173/
2. You should see the Blood Bank Management System homepage
3. Login with admin credentials (if you have them from backup)

---

## Optional: Restore Your Real Data

### Step 9: Import Existing Database (if you have backup)

If you backed up your database from another laptop:

```powershell
# Close the running Flask app (Ctrl+C in backend terminal)

psql -U blood_user -h localhost blood_bank_db < C:\path\to\backup.sql

# Restart Flask
python app.py
```

---

## Troubleshooting

### Port Already in Use

**Backend (Port 5000):**
```powershell
netstat -ano | findstr :5000
taskkill /PID <PID> /F
```

**Frontend (Port 5173):**
```powershell
netstat -ano | findstr :5173
taskkill /PID <PID> /F
```

### PostgreSQL Connection Failed
- Verify PostgreSQL is running: `psql -U postgres`
- Check database exists: `psql -U blood_user -h localhost blood_bank_db`
- Check credentials in `backend/config.py`

### Python Modules Not Found
```powershell
# Make sure venv is activated
venv\Scripts\activate

# Check Python path
python -c "import sys; print(sys.path)"

# Reinstall requirements
pip install -r requirements.txt --force-reinstall
```

### Frontend Build Errors
```powershell
# Clear cache and reinstall
rm -r node_modules
pnpm install
pnpm run dev
```

---

## Quick Start Checklist

- [ ] Python 3.10+ installed
- [ ] Node.js installed
- [ ] PostgreSQL installed & running
- [ ] Database `blood_bank_db` created
- [ ] Backend venv created and activated
- [ ] Backend dependencies installed
- [ ] Database tables initialized (`seed_db.py` ran)
- [ ] Frontend dependencies installed (`pnpm install`)
- [ ] Backend running on http://localhost:5000
- [ ] Frontend running on http://localhost:5173
- [ ] Can access application in browser

---

## Folder Structure

```
Blood Bank Management System/
├── backend/
│   ├── venv/              (created after setup)
│   ├── app.py
│   ├── config.py
│   ├── models.py
│   ├── routes.py
│   ├── seed_db.py
│   └── requirements.txt
├── src/
│   ├── App.tsx
│   ├── main.tsx
│   ├── pages/
│   ├── components/
│   └── utils/
├── public/
├── package.json
├── pnpm-lock.yaml
├── vite.config.ts
└── tsconfig.json
```

---

## Database Connection Details

```
Host: localhost
Port: 5432
Database: blood_bank_db
User: blood_user
Password: blood_pass
```

Edit `backend/config.py` if you use different credentials.

---

## Next Steps

1. Create admin account via application
2. Add blood banks/hospitals
3. Create donor profiles
4. Create blood requests
5. Manage blood inventory

Happy coding! 🎉
