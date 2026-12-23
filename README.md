# CampusFlow — Smart Campus Management System

CampusFlow is a role-based college management web application built with React, Express and MongoDB. It brings student services, notices and administrative workflows into one place.

## Problem statement
Many routine college processes depend on paper forms, physical visits and scattered communication. Students may not know the status of a complaint or request, while staff members need a central place to review and update work.

## Objectives and proposed solution
- Provide one portal for students, faculty and administrators.
- Publish and search campus notices.
- Submit complaints with optional supporting files and track their status.
- Apply for leave and request college documents online.
- Give administrators user and workflow management tools.
- Store operational data in MongoDB and enforce permissions on the server.

## Features
- JWT login, bcrypt password hashing and student self-registration.
- Role-aware navigation and backend authorization.
- Student, faculty and administrator dashboards with database-backed counts.
- Notice creation, search, category filtering and admin deletion.
- Complaint submission, file attachment, assignment field and status history.
- Leave and document request workflows with remarks and history.
- Admin user search, role filter, account activation/deactivation and deletion.
- Profile editing, responsive layout and black/white interface with a theme toggle.

## Technology stack
**Frontend:** React, Vite, JavaScript, React Router, Axios, Lucide React, Recharts, CSS  
**Backend:** Node.js, Express, MongoDB, Mongoose, JWT, bcryptjs, Multer  
**Uploads:** local `server/uploads` storage (JPG, PNG, WEBP, PDF; maximum 5 MB)

## Folder structure
```text
CampusFlow/
├── client/
│   ├── public/
│   └── src/
│       ├── assets/          # Images and static frontend assets
│       ├── components/      # Shared layout and UI components
│       ├── context/         # Authentication state
│       ├── pages/           # Dashboard and feature screens
│       ├── routes/          # Protected route logic
│       ├── services/        # Axios API configuration
│       ├── styles/          # Global responsive CSS
│       ├── App.jsx
│       └── main.jsx
├── server/
│   ├── config/              # MongoDB connection
│   ├── controllers/         # Request handling and business logic
│   ├── middleware/          # Authentication, roles and uploads
│   ├── models/              # Mongoose schemas
│   ├── routes/               # REST API endpoints
│   ├── seed/                 # Demo data
│   ├── utils/                # Shared helpers
│   ├── uploads/              # Local complaint attachments
│   └── server.js
├── package.json
└── README.md
```

## Database models
- **User:** name, email, password hash, role, department, college ID, phone and active state.
- **Notice:** title, description, category, importance, publication state and author.
- **Complaint:** creator, optional assigned faculty, category, location, attachment, current status and status history.
- **LeaveRequest:** creator, dates, reason, reviewer, remarks, status and history.
- **DocumentRequest:** creator, document type, details, reviewer, remarks, status and history.

All Mongoose models use timestamps. User references are stored as ObjectIds.

## Requirements
- Node.js 18 or later
- npm
- MongoDB Community Server running locally, or a MongoDB Atlas connection string

## Installation
Open a terminal in the project root:

```bash
npm install
npm install --prefix server
npm install --prefix client
```

Create `server/.env` by copying `server/.env.example` and set values:

```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/campusflow
JWT_SECRET=use_a_long_random_secret_here
CLIENT_URL=http://localhost:5173
```

Seed demo data (this clears existing CampusFlow collections in the configured database):

```bash
npm run seed --prefix server
```

Start both applications from the root:

```bash
npm run dev
```

Or run separately in two terminals:

```bash
npm run dev --prefix server
npm run dev --prefix client
```

Open **http://localhost:5173**. The API health endpoint is **http://localhost:5000/api/health**.

## Demo login credentials
Run the seed command first.

| Role | Email | Password |
|---|---|---|
| Admin | admin@campusflow.demo | Admin@123 |
| Faculty 1 | faculty1@campusflow.demo | Faculty@123 |
| Faculty 2 | faculty2@campusflow.demo | Faculty@123 |
| Student 1 | student1@campusflow.demo | Student@123 |
| Student 2 | student2@campusflow.demo | Student@123 |
| Student 3 | student3@campusflow.demo | Student@123 |
| Student 4 | student4@campusflow.demo | Student@123 |
| Student 5 | student5@campusflow.demo | Student@123 |

Change demo passwords before exposing the application publicly.

## Main API routes
- `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`, `PUT /api/auth/profile`
- `GET/POST /api/notices`, `PUT/DELETE /api/notices/:id`
- `GET/POST /api/complaints`, `PATCH /api/complaints/:id`
- `GET/POST /api/requests/leaves`, `PATCH /api/requests/leaves/:id`
- `GET/POST /api/requests/documents`, `PATCH /api/requests/documents/:id`
- `GET /api/admin/stats`, `GET/POST /api/admin/users`, `PATCH/DELETE /api/admin/users/:id`

## Security notes
Passwords are hashed using bcryptjs. Protected routes use signed JWTs. Role checks run on the API, not just in the interface. Multer limits upload size and accepted MIME types. Helmet, CORS and a basic API rate limiter are enabled. Use HTTPS, a strong JWT secret, production CORS settings and managed file storage before deployment.

## Current scope and future improvements
This is a runnable academic project foundation. Possible next improvements include email/in-app notifications, pagination controls on every large list, department-level assignment rules, downloadable generated certificates, audit logs, Cloudinary storage, automated API tests and deployment configuration.

## Viva explanation
1. React pages call REST APIs through Axios.
2. Express routes connect requests to controllers.
3. Middleware verifies JWT and checks the user's role.
4. Controllers validate the workflow and read/write Mongoose models.
5. MongoDB stores users, notices, complaints and requests.
6. The frontend renders data returned by the API; dashboard figures are fetched from MongoDB-backed endpoints.
