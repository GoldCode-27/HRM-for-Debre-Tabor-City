# Debre Tabor HRM System

A full-stack Human Resource Management system with facial recognition attendance tracking.

## Project Structure

```
debre-tabor-hrm/
├── backend/              # Express.js API server
│   ├── node_modules/     # Backend dependencies
│   ├── index.js          # Main server file
│   ├── models.js         # MongoDB models
│   ├── security_spec.md  # Security specifications
│   ├── package.json      # Backend dependencies
│   ├── .env              # Backend environment variables
│   └── .gitignore
│
├── frontend/             # React + Vite frontend
│   ├── node_modules/     # Frontend dependencies
│   ├── src/              # React components and pages
│   ├── index.html        # HTML entry point
│   ├── package.json      # Frontend dependencies
│   ├── vite.config.js    # Vite configuration
│   ├── .env              # Frontend environment variables
│   └── .gitignore
│
├── package.json          # Root package with helper scripts
├── .gitignore            # Root gitignore
├── README.md             # This file
└── SETUP.md              # Detailed setup guide
```

## Prerequisites

- Node.js (v18 or higher)
- MongoDB (local or cloud instance)

## Setup Instructions

### Quick Install (Recommended)

From the root directory, install all dependencies at once:
```bash
npm run install:all
```

This will install dependencies for both backend and frontend.

### Manual Installation (Alternative)

#### 1. Backend Setup

```bash
cd backend
npm install
```

Configure backend environment variables in `backend/.env`:
```env
MONGODB_URI=mongodb://localhost:27017/DT_HRM
JWT_SECRET=@Work1832
NODE_ENV=development
PORT=3000
```

#### 2. Frontend Setup

```bash
cd frontend
npm install
```

Configure frontend environment variables in `frontend/.env`:
```env
GEMINI_API_KEY=your-gemini-api-key-here
```

## Running the Application

1. **Start Backend** (Terminal 1):
   ```bash
   cd backend
   npm run dev
   ```

2. **Start Frontend** (Terminal 2):
   ```bash
   cd frontend
   npm run dev
   ```

3. Open your browser and navigate to `http://localhost:5173`

## Features

- 👤 User Authentication (JWT-based)
- 📊 Dashboard with statistics
- 👥 Employee Management
- 🏢 Department Management
- 📸 Facial Recognition Attendance
- 📝 Leave Request Management
- 💬 Grievance Portal
- 📋 Audit Logs
- 🔔 Real-time Notifications

## API Endpoints

- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - User login
- `GET /api/auth/me` - Get current user
- `GET /api/users` - Get all users
- `GET /api/departments` - Get all departments
- `GET /api/attendance` - Get attendance records
- `GET /api/grievances` - Get grievances
- `GET /api/leave-requests` - Get leave requests
- `GET /api/notifications` - Get notifications
- `GET /api/audit-logs` - Get audit logs (Admin only)

## Tech Stack

### Backend
- Express.js
- MongoDB + Mongoose
- JWT Authentication
- bcryptjs for password hashing

### Frontend
- React 19
- Vite
- TailwindCSS
- face-api.js for facial recognition
- Recharts for data visualization
- Lucide React for icons

## Development

- Backend runs on port `3000`
- Frontend runs on port `5173`
- Frontend proxies API requests to backend automatically

## Production Build

### Frontend
```bash
cd frontend
npm run build
```

The build output will be in `frontend/dist/`

### Backend
```bash
cd backend
npm start
```

For production, you can serve the frontend build from the backend or deploy them separately.
