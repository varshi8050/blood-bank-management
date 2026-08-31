# Blood Bank Management System - Backend API

Professional Python/Flask backend for the Blood Bank Management System with PostgreSQL, JWT authentication, and rate limiting.

## Features

✅ **User Management**
- Donor registration and authentication
- Hospital/Blood Bank accounts
- Admin dashboard with full control
- Medical clearance verification
- Donation eligibility tracking (90-day cooldown)

✅ **Blood Inventory Management**
- Real-time inventory tracking
- Automatic status updates (critical/low/available)
- Multi-hospital inventory view
- Blood group filtering and search

✅ **Blood Request System**
- Emergency blood requests with rate limiting
- Request status tracking (pending → processing → fulfilled)
- Automatic inventory deduction on fulfillment
- Priority sorting for emergency cases

✅ **Donation Management**
- Schedule donations at hospitals
- Track donation history
- Automatic donor stats updates
- Donation eligibility validation

✅ **Admin Dashboard**
- System-wide statistics
- User management and activation
- Activity logging
- Request fulfillment tracking

✅ **Security**
- JWT-based authentication
- Role-based access control (RBAC)
- Password hashing with Werkzeug
- CORS protection
- Rate limiting on sensitive endpoints
- Admin activity logging

## Prerequisites

- Python 3.8+
- PostgreSQL 12+
- pip (Python package manager)

## Installation

### 1. Create Virtual Environment

```bash
cd backend
python -m venv venv

# On Windows:
venv\Scripts\activate

# On macOS/Linux:
source venv/bin/activate
```

### 2. Install Dependencies

```bash
pip install -r requirements.txt
```

### 3. Setup PostgreSQL Database

```bash
# Create database
createdb blood_bank_db

# Create user
createuser blood_user
psql -c "ALTER USER blood_user WITH PASSWORD 'blood_pass';"
psql -c "ALTER USER blood_user CREATEDB;"
psql -d blood_bank_db -c "GRANT ALL PRIVILEGES ON SCHEMA public TO blood_user;"
```

### 4. Configure Environment Variables

```bash
cp .env.example .env
# Edit .env with your settings
```

### 5. Seed Database with Demo Data

```bash
python seed_db.py
```

## Running the Backend

```bash
python app.py
```

Server will run on `http://localhost:5000`

### Health Check

```bash
curl http://localhost:5000/api/health
```

## API Endpoints

### Authentication

```
POST   /api/auth/register           - Register new donor
POST   /api/auth/login              - Login as donor
POST   /api/auth/hospital/login     - Login as hospital
POST   /api/auth/admin/login        - Login as admin
POST   /api/auth/refresh            - Refresh access token
```

### Blood Inventory

```
GET    /api/inventory               - Get all inventory with filters
GET    /api/inventory/<id>          - Get specific inventory
POST   /api/inventory               - Create inventory (hospital)
PUT    /api/inventory/<id>          - Update inventory units (hospital)
```

Query Parameters:
- `?bloodGroup=O+` - Filter by blood group
- `?city=New+York` - Filter by city
- `?status=critical` - Filter by status

### Blood Requests

```
GET    /api/requests                - Get requests (filtered by role)
POST   /api/requests                - Create blood request
PUT    /api/requests/<id>           - Update request status
```

Request Status: `pending` → `processing` → `fulfilled` | `cancelled`

### Donations

```
GET    /api/donations               - Get donation history (donor)
POST   /api/donations               - Schedule donation
POST   /api/donations/<id>/complete - Mark donation completed (hospital)
```

### Users

```
GET    /api/users/profile           - Get current user profile
PUT    /api/users/profile           - Update profile
```

### Hospitals

```
GET    /api/hospitals               - Get all verified hospitals
GET    /api/hospitals/<id>          - Get hospital details with inventory
```

### Admin

```
GET    /api/admin/stats             - Get system statistics
GET    /api/admin/users             - Get all users (paginated)
POST   /api/admin/users/<id>/activate - Activate/deactivate user
GET    /api/admin/logs              - Get admin activity logs
```

## Demo Credentials

After running `seed_db.py`:

### Admin
- Email: `admin@bloodbank.com`
- Password: `admin123`

### Donor
- Email: `alex@email.com`
- Password: `password123`

### Hospital
- Email: `memorial@hospital.com`
- Password: `hospital123`

## Example Requests

### Register Donor

```bash
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "John Doe",
    "email": "john@example.com",
    "password": "password123",
    "bloodGroup": "O+",
    "phone": "+1 (555) 123-4567",
    "location": "New York, NY",
    "age": 25,
    "gender": "Male"
  }'
```

### Login

```bash
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "alex@email.com",
    "password": "password123"
  }'
```

Response includes `accessToken` and `refreshToken`.

### Get Blood Inventory

```bash
curl "http://localhost:5000/api/inventory?city=New+York&status=available"
```

### Create Blood Request (Hospital)

```bash
curl -X POST http://localhost:5000/api/requests \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -d '{
    "patientName": "Sarah Mitchell",
    "bloodGroup": "O+",
    "units": 3,
    "contact": "+1 (555) 234-5678",
    "reason": "Post-surgery recovery",
    "isEmergency": false
  }'
```

### Update Request Status

```bash
curl -X PUT http://localhost:5000/api/requests/REQ-ID \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -d '{
    "status": "fulfilled"
  }'
```

### Schedule Donation

```bash
curl -X POST http://localhost:5000/api/donations \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -d '{
    "hospitalId": "HOSPITAL_ID",
    "scheduledDate": "2026-08-25T10:00:00",
    "units": 1
  }'
```

## Database Schema

### Users Table
- id, name, email, password_hash, blood_group, phone, location, age, gender
- role (donor, patient, admin, hospital), is_active, medical_clearance
- joined_date, total_donations, last_donation

### Hospitals Table
- id, name, email, password_hash, phone, address, city
- latitude, longitude, is_verified

### Blood Inventory Table
- id, hospital_id, blood_group, units, critical_level, low_level
- last_updated, created_at

### Blood Requests Table
- id, request_number, hospital_id, user_id, patient_name, blood_group, units
- is_emergency, status, contact, reason
- created_at, updated_at, fulfilled_at

### Donations Table
- id, donation_number, donor_id, hospital_id, units, status
- scheduled_date, donation_date, created_at, updated_at

### Admin Logs Table
- id, admin_id, action, entity_type, entity_id, changes, created_at

## Rate Limiting

- **Emergency Requests**: Max 5 per 5 minutes per hospital
- **General Requests**: 200 per day, 50 per hour

## Error Handling

All errors return JSON with status codes:

```json
{
  "error": "Error type",
  "message": "Detailed error message"
}
```

Status Codes:
- `200` - Success
- `201` - Created
- `400` - Bad request
- `401` - Unauthorized
- `403` - Forbidden
- `404` - Not found
- `409` - Conflict (e.g., duplicate email)
- `429` - Too many requests (rate limited)
- `500` - Server error

## Development

### Run Tests

```bash
pytest
```

### Database Migrations

Currently using SQLAlchemy ORM. To manage schema changes:

```bash
# Drop and recreate tables
python -c "from app import create_app; from models import db; app = create_app(); db.drop_all(); db.create_all()"
```

## Deployment

### Production Checklist

1. Change `JWT_SECRET_KEY` in `.env`
2. Set `FLASK_ENV=production`
3. Use PostgreSQL with SSL
4. Enable CORS for production domain only
5. Set strong passwords for admin/hospital accounts
6. Use environment variables for all secrets
7. Enable rate limiting
8. Set up logging and monitoring
9. Use a production WSGI server (Gunicorn):

```bash
pip install gunicorn
gunicorn -w 4 -b 0.0.0.0:5000 app:app
```

## Troubleshooting

### Database Connection Error

```
sqlalchemy.exc.OperationalError: could not connect to server
```

**Solution**: Ensure PostgreSQL is running and credentials in `.env` are correct.

### "Medical clearance required" Error

Medical clearance must be set by admin. Login as admin and activate the user:

```bash
curl -X POST http://localhost:5000/api/admin/users/USER_ID/activate \
  -H "Authorization: Bearer ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"isActive": true, "medicalClearance": true}'
```

### Token Expired

Refresh token:

```bash
curl -X POST http://localhost:5000/api/auth/refresh \
  -H "Authorization: Bearer REFRESH_TOKEN"
```

## Support

For issues or questions, please refer to the main repository documentation.

## License

MIT License - See LICENSE file for details
