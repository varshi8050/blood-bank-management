# Blood Bank Management System Report

## Abstract

Blood is a time-sensitive medical resource, and delays in locating suitable blood can place patients at serious risk. The Blood Bank Management System is a full-stack web application designed to coordinate donors, patients, hospitals, blood banks, and administrators in one platform. It provides blood-stock search, emergency request submission, donor assistance, donation appointment tracking, and administrative monitoring. The frontend is developed with React and TypeScript, while the backend uses Flask, SQLAlchemy, and PostgreSQL. JWT authentication, input validation, role-based access, password hashing, CORS, and rate limiting support secure operation.

## 1. Aim

The aim of the Blood Bank Management System is to provide a centralized digital platform for managing blood availability, donor information, emergency blood requests, donations, hospitals, and administrative operations. The system connects people who need blood with eligible donors and verified hospitals through a secure full-stack web application.

## 2. Objectives

The main objectives of the project are:

- To allow users to register and log in securely as donors or patients.
- To maintain accurate blood-stock information for hospitals and blood banks.
- To help users search for blood by blood group, city, hospital, and availability status.
- To allow patients to submit normal or emergency blood requests.
- To enable eligible donors to offer help for emergency requests.
- To provide hospitals and administrators with tools to manage requests, donations, and inventory.
- To enforce donor eligibility rules, including the 90-day interval between donations.
- To protect application endpoints using JWT authentication, role checks, validation, CORS, and rate limiting.
- To maintain a clear history of donations, requests, and administrative actions.

## 3. System Overview

The application follows a client-server architecture:

- The React frontend provides the user interface and page navigation.
- The Flask backend exposes REST API endpoints for authentication and business operations.
- PostgreSQL stores users, hospitals, inventory, requests, donations, donor-help offers, and admin logs.
- JWT access and refresh tokens maintain authenticated sessions.

The main user roles are:

| Role | Main Responsibilities |
| --- | --- |
| Donor | View emergency requests, offer help, schedule donations, and manage a profile. |
| Patient/User | Submit blood requests and track request information. |
| Hospital/Blood Bank | Manage hospital-specific inventory and requests. |
| Administrator | Monitor statistics, manage donors, inventory, requests, donations, and emergency coordination. |

### Main Workflow

1. A user registers or logs in to the system.
2. A patient submits a request and selects a verified hospital.
3. The request is stored as normal or emergency.
4. Eligible donors view emergency requests and offer help.
5. An administrator accepts a suitable donor offer.
6. The accepted offer creates a linked donation appointment.
7. Completion updates the donation history and donor total.
8. The donor remains unavailable until the 90-day eligibility period ends.

### Database Design

The backend uses SQLAlchemy models mapped to PostgreSQL tables. A user can create multiple requests and donation records. A hospital can maintain multiple inventory records and receive multiple requests. A request can have multiple donor-help offers, while an accepted offer can create one linked donation appointment. Administrative actions are stored in `admin_logs` for traceability.

The principal tables are `users`, `hospitals`, `blood_inventory`, `blood_requests`, `donation_help`, `donations`, and `admin_logs`. UUIDs are used as primary keys, while request and donation numbers provide readable references.

## 4. Features

- Secure registration and login for donors, patients, hospitals, and administrators, with password hashing, JWT tokens, profile management, and input validation.
- Blood inventory search and management by blood group, city, hospital, and stock status, with automatic available, low, and critical classifications.
- Normal and emergency blood requests containing patient, blood group, unit, hospital, contact, and status information.
- Emergency donor coordination, including donor offers, administrator approval or rejection, donor communication, and linked appointments.
- Donation scheduling and history, with completed, cancelled, and rejected statuses, donation totals, and the 90-day donor eligibility rule.
- Administrator dashboard with statistics, donor search, inventory control, request management, donation monitoring, notifications, and responsive user-interface states.

## 5. Implementation Summary

The project separates the user interface, business rules, and data storage into frontend and backend layers. The React application contains reusable components for navigation, loading states, notifications, authentication, profiles, blood search, donation, emergency requests, and administration. `App.tsx` maintains the current page, authenticated user, navigation history, and login state.

The Flask application uses an application factory and blueprints. Related routes are grouped under `/api/auth`, `/api/inventory`, `/api/requests`, `/api/donations`, `/api/users`, `/api/hospitals`, and `/api/admin`. SQLAlchemy models define database relationships and JSON serialization. A shared frontend API client attaches JWT tokens and attempts token refresh after an unauthorized response.

## 6. Tools and Technologies Used

### Frontend

- **React 19**: Component-based user interface development.
- **TypeScript 5.7**: Static typing for safer frontend development.
- **Vite 8**: Fast development server and production build tool.
- **Tailwind CSS 4**: Utility-first styling and responsive layouts.
- **React DOM**: Rendering React components in the browser.
- **Fetch API**: Communication between the frontend and Flask backend.
- **pnpm**: JavaScript package management.

### Backend

- **Python 3.10 or later**: Backend programming language.
- **Flask 3.0**: REST API and application framework.
- **Flask-SQLAlchemy**: Database ORM integration.
- **Flask-JWT-Extended**: JWT access and refresh token authentication.
- **Flask-CORS**: Cross-origin communication between frontend and backend.
- **Flask-Limiter**: API rate limiting.
- **Werkzeug**: Password hashing and security utilities.
- **python-dotenv**: Loading environment variables from `.env` files.

### Database and Supporting Tools

- **PostgreSQL 14 or later**: Relational database management system.
- **psycopg2-binary**: PostgreSQL driver for Python.
- **Git**: Optional source-code version control.
- **Visual Studio Code**: Development environment.
- **Pillow and Requests**: Supporting Python packages included in the backend requirements.

## 7. Important Code Examples

The following excerpts show the main implementation ideas. They are representative sections and do not include the complete source code.

### Flask Application Factory and API Protection

```python
def create_app(config_name=None):
    if config_name is None:
        config_name = os.getenv('FLASK_ENV', 'development')

    app = Flask(__name__)
    app.config.from_object(config[config_name])

    db.init_app(app)
    CORS(app, origins=app.config['CORS_ORIGINS'], supports_credentials=True)
    JWTManager(app)

    limiter = Limiter(
        app=app,
        key_func=get_remote_address,
        storage_uri=app.config['RATELIMIT_STORAGE_URL'],
        default_limits=['200 per day', '50 per hour']
    )

    return app
```

This application factory configures Flask, the database, CORS, JWT authentication, and rate limiting. The completed application also registers separate blueprints for authentication, inventory, requests, donations, users, hospitals, and administration.

### Donor Eligibility Rule

```python
def can_donate(self):
    if not self.is_active:
        return False

    if self.last_donation:
        cooldown_days = 90
        days_since_last = (datetime.utcnow() - self.last_donation).days
        if days_since_last < cooldown_days:
            return False

    return True
```

This method prevents inactive users and donors who donated within the previous 90 days from being treated as eligible.

### Blood Inventory Status

```python
def get_status(self):
    if self.units <= self.critical_level:
        return 'critical'
    elif self.units <= self.low_level:
        return 'low'
    return 'available'
```

Inventory status is calculated from the number of available units. This gives administrators and users a quick indication of blood-stock urgency.

### Secure Registration

```python
if not is_valid_email(data['email']) or not is_valid_indian_mobile(data['phone']):
    return jsonify({'error': 'Use a valid email and Indian mobile number'}), 400

user = User(
    name=data['name'],
    email=data['email'],
    blood_group=data['bloodGroup'],
    phone=data['phone'],
    location=data['location'],
    role='donor'
)
user.set_password(data['password'])
db.session.add(user)
db.session.commit()
```

The registration flow validates user input, hashes the password before storage, creates a donor account, and saves it in PostgreSQL.

### Frontend API Client with Token Refresh

```typescript
export async function apiCall(
  endpoint: string,
  options: RequestInit = {}
): Promise<any> {
  const token = getAccessToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(token && { Authorization: `Bearer ${token}` }),
    ...options.headers,
  };

  let response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers,
  });

  if (response.status === 401) {
    const refreshed = await refreshAccessToken();
    if (refreshed) {
      response = await fetch(`${API_BASE_URL}${endpoint}`, {
        ...options,
        headers: {
          ...headers,
          Authorization: `Bearer ${getAccessToken()}`,
        },
      });
    }
  }

  return response;
}
```

The shared API client attaches the JWT access token to requests and attempts to refresh it when the backend returns an unauthorized response.

### React Page Navigation

```tsx
const [page, setPage] = useState<Page>('home');
const [user, setUser] = useState<User | null>(null);

const navigate = useCallback((newPage: Page) => {
  setPageHistory(prev => [...prev, page]);
  setPage(newPage);
  setPageKey(key => key + 1);
  window.scrollTo({ top: 0, behavior: 'smooth' });
}, [page]);
```

The main React component controls the current page, authenticated user, navigation history, login state, and toast notifications.

## 8. Future Enhancements

The following improvements would increase the system's usefulness and production readiness:

- Add real-time notifications through WebSockets, SMS, email, or push notifications.
- Integrate GPS and mapping services, and improve donor matching using compatibility, distance, availability, and urgency.
- Add multi-factor authentication, hospital verification, stronger permissions, and improved privacy controls.
- Provide a hospital dashboard with request fulfillment, stock forecasting, compatibility checks, and downloadable reports.
- Add automated unit, integration, and end-to-end testing, together with database migrations using Alembic or Flask-Migrate.
- Add Docker deployment, backups, monitoring, centralized logging, and disaster-recovery procedures.

## 9. Conclusion

The Blood Bank Management System provides a practical digital solution for coordinating blood donors, patients, hospitals, blood inventory, and administrators. Its full-stack design combines a responsive React and TypeScript frontend with a Flask REST API and PostgreSQL database. Key workflows such as emergency requests, donor assistance, inventory monitoring, appointment tracking, and donor eligibility are represented in the application.

The system establishes a strong foundation for a larger healthcare coordination platform. With further work in real-time communication, location services, security hardening, automated testing, analytics, and cloud deployment, it can be extended into a reliable production-grade blood donation and emergency response system.
