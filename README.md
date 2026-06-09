# 🏛️ Kanpur Civic Portal - MyCity Help

A comprehensive, full-stack Progressive Web Application (PWA) for civic issue reporting and management, specifically configured for Kanpur, Uttar Pradesh.

## Local Offline Quick Start

This project runs as one local Flask-served PWA with an on-device SQLite database.

```powershell
.\setup.ps1
.\start.ps1
```

Open <http://localhost:5000>. After the first online load, the installed PWA shell works offline and queues reports for automatic sync when the local server is available again.

![Project Status](https://img.shields.io/badge/Status-Production%20Ready-success)
![Frontend](https://img.shields.io/badge/Frontend-Vanilla%20JS-yellow)
![Backend](https://img.shields.io/badge/Backend-Flask-blue)
![Database](https://img.shields.io/badge/Database-SQLite%2FPostgreSQL-orange)

---

## 📋 Table of Contents

- [Overview](#overview)
- [Features](#features)
- [Technology Stack](#technology-stack)
- [Project Structure](#project-structure)
- [Installation](#installation)
- [Usage](#usage)
- [API Documentation](#api-documentation)
- [Demo Credentials](#demo-credentials)
- [Screenshots](#screenshots)
- [Contributing](#contributing)
- [License](#license)

---

## 🌟 Overview

**Kanpur Civic Portal** is a modern, feature-rich application that allows citizens to report civic issues, track their progress, and engage with the municipal corporation. The platform includes advanced features like AI assistance, gamification, multilingual support, and real-time analytics.

### Key Highlights

- 🎯 **Complete End-to-End Solution**: Frontend PWA + Flask REST API Backend
- 📱 **Progressive Web App**: Installable, works offline
- 🌐 **22+ Indian Languages**: Full multilingual support
- 🤖 **AI-Powered**: Google Gemini chatbot integration
- 🎮 **Gamification**: Points, badges, rewards, leaderboards
- 📊 **Analytics Dashboard**: Real-time statistics and insights
- 🔒 **Secure**: JWT authentication, password hashing
- ♿ **Accessible**: Voice input, TTS, ARIA labels, keyboard navigation

---

## ✨ Features

### 🎯 Core Features

#### For Citizens

- **Report Civic Issues**: 4-step guided form with photo upload
- **Track Reports**: Real-time status tracking with history
- **Interactive Map**: View all reports on Leaflet.js map (centered on Kanpur)
- **Multi-Category Support**: Pothole, Street Light, Garbage, Water Leakage, etc.
- **Smart Analysis**: AI-powered duplicate detection
- **Voice Input**: Report issues using voice commands
- **Multi-Language**: Support for 22+ Indian languages

#### Gamification System

- **Points System**: Earn points for submitting and resolving reports
- **Levels**: Progress from "New Citizen" to "Super Citizen"
- **Badges**: 5+ achievement badges to unlock
- **Rewards**: Redeem points for certificates, merchandise, discounts
- **Leaderboard**: Compete with other citizens
- **Daily Streaks**: Bonus points for consistent engagement

#### For Administrators

- **Admin Dashboard**: Comprehensive statistics and charts
- **Report Management**: Update status, add notes
- **Analytics**: Monthly trends, category breakdown, status distribution
- **User Management**: View user points and activity

### 🚀 Advanced Features

- **AI Chatbot**: Google Gemini-powered assistance
- **Image Recognition**: AI categorization from photos
- **Sentiment Analysis**: Detect urgency in reports
- **Predictive Analytics**: Resolution time estimation
- **Social Features**: Upvoting, commenting, sharing
- **Export Functionality**: PDF and CSV export
- **Advanced Search**: Filter by category, status, location
- **Dark Mode**: Eye-friendly dark theme
- **Offline Mode**: Service Worker caching
- **Real-time Notifications**: Push notifications for updates

---

## 🛠️ Technology Stack

### Frontend

| Technology        | Version | Purpose                        |
| ----------------- | ------- | ------------------------------ |
| HTML5             | -       | Structure                      |
| CSS3              | -       | Styling with custom properties |
| JavaScript (ES6+) | -       | Interactive functionality      |
| Leaflet.js        | 1.9.4   | Interactive maps               |
| Chart.js          | 4.4.0   | Data visualization             |
| Service Worker    | -       | PWA, offline support           |

### Backend

| Technology         | Version | Purpose              |
| ------------------ | ------- | -------------------- |
| Python             | 3.9+    | Programming language |
| Flask              | 3.0.0   | Web framework        |
| SQLAlchemy         | 2.0.25  | ORM                  |
| Flask-JWT-Extended | 4.6.0   | Authentication       |
| Flask-CORS         | 4.0.0   | Cross-origin support |
| Flask-Migrate      | 4.0.5   | Database migrations  |
| Bcrypt             | 4.1.2   | Password hashing     |
| Marshmallow        | -       | Serialization        |

### Database

- **Development**: SQLite
- **Production**: PostgreSQL-ready
- **Tables**: 11 tables with full relationships

### APIs & Integrations

- **Google Gemini AI**: Chatbot and analysis
- **Geolocation API**: Location capture
- **Speech Recognition API**: Voice input
- **Web Share API**: Social sharing
- **Notification API**: Push notifications

---

## 📁 Project Structure

```
kanpur-civic-portal/
│
├── frontend/                    # Frontend PWA
│   ├── index.html              # Main HTML file
│   ├── manifest.json           # PWA manifest
│   ├── sw.js                   # Service Worker
│   │
│   ├── css/
│   │   └── style.css          # Main stylesheet
│   │
│   ├── js/
│   │   ├── config.js          # Configuration
│   │   ├── app.js             # Main application logic
│   │   ├── ai-chatbot.js      # AI chatbot
│   │   ├── gamification.js    # Gamification system
│   │   ├── map.js             # Map functionality
│   │   ├── export.js          # Export features
│   │   ├── social-share.js    # Social sharing
│   │   └── [15+ more modules]
│   │
│   └── assets/                # Images, icons, fonts
│
├── backend/                    # Flask Backend
│   ├── app/
│   │   ├── __init__.py        # Flask app factory
│   │   ├── config.py          # Configuration
│   │   │
│   │   ├── models/            # Database models (6 files)
│   │   │   ├── user.py
│   │   │   ├── report.py
│   │   │   ├── category.py
│   │   │   ├── gamification.py
│   │   │   └── comment.py
│   │   │
│   │   ├── routes/            # API endpoints (7 files)
│   │   │   ├── auth.py
│   │   │   ├── reports.py
│   │   │   ├── users.py
│   │   │   ├── admin.py
│   │   │   ├── gamification.py
│   │   │   ├── analytics.py
│   │   │   └── categories.py
│   │   │
│   │   ├── services/          # Business logic
│   │   ├── schemas/           # Data validation
│   │   ├── utils/             # Helper functions
│   │   └── static/uploads/    # Uploaded files
│   │
│   ├── migrations/            # Database migrations
│   ├── tests/                 # Unit tests
│   ├── run.py                 # Application entry point
│   ├── seed_data.py           # Database seeding
│   ├── requirements.txt       # Python dependencies
│   ├── .env                   # Environment variables
│   └── README.md              # Backend documentation
│
└── README.md                  # This file
```

**Total Files**: 50+ files across frontend and backend

---

## 🚀 Installation

### Prerequisites

- Python 3.9 or higher
- pip package manager
- Modern web browser (Chrome, Firefox, Edge)

### Step 1: Clone Repository

```bash
git clone <repository-url>
cd kanpur-civic-portal
```

### Step 2: Backend Setup

```bash
# Navigate to backend directory
cd backend

# Install Python dependencies
pip install -r requirements.txt

# Create database tables
python -c "from app import create_app, db; app = create_app(); app.app_context().push(); db.create_all(); print('Database created!')"

# Seed initial data (categories, badges, rewards, demo users)
# Note: You may need to seed manually if emoji encoding issues occur
python seed_data.py

# Start Flask backend
python run.py
```

Backend will run at: **<http://localhost:5000>**

### Step 3: Frontend Setup

```bash
# Navigate back to root directory
cd ..

# Start simple HTTP server
python -m http.server 8000
```

Frontend will run at: **<http://localhost:8000>**

### Step 4: Access Application

Open your browser and navigate to: **<http://localhost:8000>**

---

## 💻 Usage

### For Citizens

1. **Browse Issues**: View recent reports on the home page
2. **Report an Issue**:
   - Click "Report Issue" tab
   - Select category
   - Fill details (title, description, location)
   - Upload photo (optional)
   - Submit report
3. **Track Report**: Use tracking ID to check status
4. **Earn Rewards**: Submit reports, earn points, unlock badges
5. **Use AI Help**: Chat with AI assistant for guidance

### For Administrators

1. **Login**: Click Admin tab, use credentials
2. **View Dashboard**: See statistics and charts
3. **Manage Reports**: Update status, add notes
4. **View Analytics**: Monthly trends, category breakdown

---

## 🔌 API Documentation

### Base URL

```
http://localhost:5000/api
```

### Authentication Endpoints

#### Register User

```http
POST /auth/register
Content-Type: application/json

{
  "name": "John Doe",
  "phone": "+91-9876543210",
  "password": "securepass123",
  "email": "john@example.com"
}
```

#### Login

```http
POST /auth/login
Content-Type: application/json

{
  "phone": "+91-9876543210",
  "password": "securepass123"
}

Response:
{
  "token": "eyJ0eXAiOiJKV1QiLCJhbGc...",
  "user": {
    "id": 1,
    "name": "John Doe",
    "phone": "+91-9876543210",
    "points": 150,
    "level": "Active Citizen"
  }
}
```

### Report Endpoints

#### Get All Reports

```http
GET /reports?limit=10&status=Submitted
Authorization: Bearer <token>
```

#### Create Report

```http
POST /reports
Content-Type: multipart/form-data
Authorization: Bearer <token> (optional)

{
  "category": 1,
  "title": "Large Pothole",
  "description": "Dangerous pothole on Main Road",
  "priority": "High",
  "address": "Main Road, Kanpur",
  "latitude": 26.4499,
  "longitude": 80.3319,
  "reporter_name": "John Doe",
  "reporter_phone": "+91-9876543210",
  "photo": <file>
}

Response:
{
  "report": {
    "tracking_id": "KNP-2025-001",
    "status": "Submitted",
    ...
  },
  "points_earned": 10
}
```

#### Update Report Status (Admin)

```http
PUT /reports/1/status
Content-Type: application/json
Authorization: Bearer <admin-token>

{
  "status": "Resolved",
  "notes": "Fixed by maintenance crew"
}
```

### Gamification Endpoints

#### Get User Points

```http
GET /user/+91-9876543210/points

Response:
{
  "points": {
    "total_points": 150,
    "level_name": "Active Citizen"
  }
}
```

#### Redeem Reward

```http
POST /rewards/1/redeem
Authorization: Bearer <token>

Response:
{
  "success": true,
  "message": "Successfully redeemed Digital Certificate",
  "points_remaining": 50
}
```

### Analytics Endpoints

#### Get Dashboard Summary

```http
GET /analytics/summary

Response:
{
  "total_reports": 45,
  "by_status": {
    "Submitted": 12,
    "In-Progress": 8,
    "Resolved": 25
  },
  "monthly_trends": [...],
  "by_category": [...]
}
```

**Full API Documentation**: See `/backend/README.md` for complete endpoint list

---

## 🔑 Demo Credentials

### Regular User

- **Phone**: `+91-9876543210`
- **Password**: `demo123`
- **Points**: 150
- **Level**: Active Citizen

### Admin User

- **Username**: `admin`
- **Password**: `admin123`
- **Role**: Administrator

---

## 📸 Screenshots

### Home Page

Modern card-based UI with recent reports and statistics

### Report Issue Flow

4-step guided form with smart validation and duplicate detection

### Interactive Map

Leaflet.js map centered on Kanpur with report markers

### Admin Dashboard

Real-time analytics with Chart.js visualizations

### Gamification

Points, badges, rewards, and leaderboard system

### AI Chatbot

Google Gemini-powered assistance in multiple languages

---

## 🗺️ Location Configuration

The application is configured for **Kanpur, Uttar Pradesh**:

- **Map Center**: 26.4499°N, 80.3319°E
- **Government**: Kanpur Municipal Corporation
- **Report Prefix**: KNP (Kanpur)
- **Cache Name**: kanpur-civic-portal-v1
- **Social Hashtag**: #KanpurCivic

To reconfigure for another city, update `js/config.js`:

```javascript
MAP_CENTER: [latitude, longitude]
REPORT_PREFIX: 'XXX'
APP_NAME: 'Your City Civic Portal'
```

---

## 🎮 Gamification System

### Points System

- **Report Submission**: +10 points
- **Report Resolution**: +25 points (to reporter)
- **Daily Login Streak**: Bonus points
- **Community Validation**: Variable points

### Levels

1. **New Citizen** (0-99 points)
2. **Active Citizen** (100-299 points)
3. **Community Helper** (300-599 points)
4. **Civic Leader** (600-999 points)
5. **Super Citizen** (1000+ points)

### Badges

- 🌟 First Reporter
- 🎤 Voice Pioneer
- 🤖 AI Collaborator
- ✅ Problem Solver
- 🏆 Community Champion

### Rewards

- 📜 Digital Certificate (100 points)
- 🌳 Tree Plantation (200 points)
- 👕 Civic Hero T-Shirt (300 points)
- 💰 Property Tax Discount (500 points)

---

## 🌐 Multilingual Support

### Supported Languages (22+)

English, Hindi, Bengali, Telugu, Marathi, Tamil, Gujarati, Urdu, Kannada, Odia, Malayalam, Punjabi, and more.

### How to Switch Language

Click the language toggle button in the header or use:

```javascript
app.toggleLanguage('hi'); // Switch to Hindi
```

---

## 🔒 Security Features

- ✅ **JWT Authentication**: Secure token-based auth
- ✅ **Password Hashing**: Bcrypt with salt
- ✅ **CORS Protection**: Configured origins
- ✅ **Input Validation**: Server and client-side
- ✅ **File Upload Security**: Type and size validation
- ✅ **SQL Injection Protection**: SQLAlchemy ORM
- ✅ **XSS Protection**: Content sanitization

---

## 📊 Database Schema

### Tables (11)

1. **users** - User accounts
2. **categories** - Issue categories
3. **reports** - Civic issue reports
4. **report_history** - Status tracking
5. **badges** - Achievement badges
6. **user_badges** - Earned badges
7. **rewards** - Redeemable rewards
8. **reward_redemptions** - Redemption records
9. **points_transactions** - Points history
10. **comments** - Report comments
11. **upvotes** - Report upvoting

**Total Relationships**: 15+ foreign key relationships

---

## 🚀 Deployment

### Production Checklist

- [ ] Update `.env` with production SECRET_KEY and JWT_SECRET_KEY
- [ ] Set `FLASK_ENV=production`
- [ ] Use PostgreSQL instead of SQLite
- [ ] Configure CORS for production domain
- [ ] Set up HTTPS/SSL
- [ ] Use production WSGI server (gunicorn)
- [ ] Enable logging and monitoring
- [ ] Set up database backups
- [ ] Configure CDN for static files
- [ ] Set up error tracking (Sentry)

### Deployment Commands

```bash
# Backend (using gunicorn)
cd backend
gunicorn -w 4 -b 0.0.0.0:5000 run:app

# Frontend (using nginx or similar)
# Serve static files from project root
```

---

## 🧪 Testing

### Run Backend Tests

```bash
cd backend
pytest tests/ -v
```

### Manual Testing Checklist

- [ ] User registration and login
- [ ] Report submission with photo
- [ ] Report tracking by ID
- [ ] Map display and markers
- [ ] Admin status update
- [ ] Points and level calculation
- [ ] Reward redemption
- [ ] AI chatbot responses
- [ ] Multilingual switching
- [ ] Offline functionality
- [ ] PWA installation

---

## 🤝 Contributing

Contributions are welcome! Please follow these steps:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

### Development Guidelines

- Follow existing code style
- Add tests for new features
- Update documentation
- Ensure all tests pass
- Keep commits atomic and well-described

---

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

---

## 👥 Authors

- **Your Name** - Initial work

---

## 🙏 Acknowledgments

- Kanpur Municipal Corporation
- Google Gemini AI
- OpenStreetMap contributors
- Leaflet.js and Chart.js teams
- Flask and SQLAlchemy communities

---

## 📞 Support

For issues and questions:

- **Email**: <support@kanpurcivic.in>
- **Phone**: 1800-XXX-XXXX
- **GitHub Issues**: [Create an issue](https://github.com/yourusername/repo/issues)

---

## 🗓️ Version History

### v1.0.0 (2025-12-04)

- ✅ Initial release
- ✅ Complete frontend PWA
- ✅ Flask REST API backend
- ✅ 11-table database schema
- ✅ 21 API endpoints
- ✅ JWT authentication
- ✅ Gamification system
- ✅ AI chatbot integration
- ✅ Multilingual support
- ✅ Admin dashboard
- ✅ Verified end-to-end integration

---

## 🎯 Roadmap

### Phase 2 (Upcoming)

- [ ] Email notifications
- [ ] SMS integration
- [ ] Real-time WebSocket updates
- [ ] Mobile apps (iOS/Android)
- [ ] Advanced analytics
- [ ] Machine learning predictions

### Phase 3 (Future)

- [ ] Blockchain verification
- [ ] IoT sensor integration
- [ ] Augmented Reality reporting
- [ ] Citizen forums
- [ ] Budget transparency module

---

**Built with ❤️ for the citizens of Kanpur**

For detailed backend documentation, see: [backend/README.md](backend/README.md)
