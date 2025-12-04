# Kanpur Civic Portal - Flask Backend

A complete Flask REST API backend for the Kanpur Civic Portal application.

## Features

- 🔐 JWT Authentication
- 📊 Reports Management (CRUD)
- 📸 File Upload Support
- 🏆 Gamification System (Points, Badges, Rewards)
- 📈 Analytics Dashboard
- 👥 User Management
- 🎯 Admin Panel

## Quick Start

### 1. Installation

```bash
cd backend
pip install -r requirements.txt
```

### 2. Database Setup

```bash
# Initialize database
python
>>> from app import create_app, db
>>> app = create_app()
>>> with app.app_context():
...     db.create_all()
>>> exit()

# Seed initial data
python seed_data.py
```

### 3. Run Server

```bash
python run.py
```

Server will start at <http://localhost:5000>

## API Endpoints

### Authentication

- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - User login
- `GET /api/auth/me` - Get current user

### Reports

- `GET /api/reports` - Get all reports
- `GET /api/reports/<tracking_id>` - Get specific report
- `POST /api/reports` - Create new report
- `PUT /api/reports/<id>/status` - Update status (Admin)
- `POST /api/reports/<id>/upvote` - Upvote report

### Admin

- `POST /api/admin/login` - Admin login
- `GET /api/admin/reports` - Get all reports (admin view)
- `GET /api/analytics/summary` - Dashboard statistics

### Gamification

- `GET /api/user/<phone>/points` - Get user points
- `POST /api/rewards/<id>/redeem` - Redeem reward
- `GET /api/leaderboard` - Get leaderboard

### Master Data

- `GET /api/categories` - Get all categories
- `GET /api/rewards` - Get all rewards
- `GET /api/badges` - Get all badges

## Demo Credentials

**User:**

- Phone: +91-9876543210
- Password: demo123

**Admin:**

- Username: admin
- Password: admin123

## Environment Variables

Copy `.env.example` to `.env` and update values:

```env
FLASK_ENV=development
SECRET_KEY=your-secret-key
JWT_SECRET_KEY=your-jwt-secret
DATABASE_URL=sqlite:///civic_portal.db
```

## Project Structure

```
backend/
├── app/
│   ├── models/          # Database models
│   ├── routes/          # API endpoints
│   ├── services/        # Business logic
│   └── config.py        # Configuration
├── requirements.txt
├── run.py              # Entry point
└── seed_data.py        # Database seeding
```

## Testing

```bash
# Install test dependencies
pip install pytest pytest-flask

# Run tests
pytest
```

## Production Deployment

1. Update `.env` with production values
2. Use PostgreSQL instead of SQLite
3. Set `FLASK_ENV=production`
4. Use gunicorn: `gunicorn run:app`

## API Documentation

Full API documentation available at: `/api/docs` (when running)
