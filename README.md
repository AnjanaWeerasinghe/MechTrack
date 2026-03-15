# MechTrack - Garage Mechanic Management System

## Overview

MechTrack is a comprehensive web-based system designed to help small to medium-sized automotive garages manage mechanics, attendance, job assignments, performance tracking, and payroll processing. The system replaces manual or spreadsheet-based management with an integrated digital platform.

## Technology Stack (MERN)

- **Frontend**: React.js with TailwindCSS
- **Backend**: Node.js with Express.js
- **Database**: MongoDB with Mongoose ODM
- **Authentication**: JWT with Role-Based Access Control
- **Deployment**: PM2, Nginx ready for production

## System Features

### Core Functionality
1. **User Authentication & Authorization** - JWT-based with role management
2. **Mechanic Profile Management** - Complete CRUD operations
3. **Attendance Tracking** - Clock in/out with automatic hour calculation
4. **Job Assignment & Tracking** - Assign and monitor repair jobs
5. **Performance Tracking** - Metrics and productivity analysis
6. **Payroll System** - Automated salary calculations with bonuses
7. **Reporting & Dashboard** - Comprehensive analytics and exports

### User Roles
- **Administrator**: Full system access for garage owners/managers
- **Mechanic**: Limited access for garage employees

## Project Structure

```
mechtrack/
├── backend/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── services/
│   ├── utils/
│   └── server.js
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── hooks/
│   │   ├── services/
│   │   ├── utils/
│   │   └── App.js
│   └── package.json
├── docker-compose.yml
├── Dockerfile
└── README.md
```

## Quick Start

### Prerequisites
- Node.js (v18+)
- MongoDB (v6+)
- Docker (optional)

### Installation

1. Clone the repository
```bash
git clone https://github.com/your-username/mechtrack.git
cd mechtrack
```

2. Install backend dependencies
```bash
cd backend
npm install
```

3. Install frontend dependencies
```bash
cd ../frontend
npm install
```

4. Set up environment variables
```bash
# Backend .env
cp backend/.env.example backend/.env
# Configure MongoDB URI, JWT secret, etc.
```

5. Start the application
```bash
# Backend (Port 5000)
cd backend && npm start

# Frontend (Port 3000)
cd frontend && npm start
```

### Docker Setup

```bash
# Run with Docker Compose
docker-compose up -d

# Application will be available at:
# Frontend: http://localhost:3000
# Backend: http://localhost:5000
```

## API Documentation

### Authentication Endpoints
- `POST /api/auth/login` - User login
- `POST /api/auth/logout` - User logout
- `GET /api/auth/verify` - Verify JWT token

### Mechanic Management
- `GET /api/mechanics` - List all mechanics
- `POST /api/mechanics` - Create new mechanic
- `PUT /api/mechanics/:id` - Update mechanic
- `DELETE /api/mechanics/:id` - Delete mechanic

### Attendance System
- `POST /api/attendance/clock-in` - Clock in
- `POST /api/attendance/clock-out` - Clock out
- `GET /api/attendance/history` - Get attendance history

### Job Management
- `GET /api/jobs` - List all jobs
- `POST /api/jobs` - Create new job
- `PUT /api/jobs/:id` - Update job status
- `GET /api/jobs/mechanic/:id` - Get jobs for specific mechanic

### Payroll & Reports
- `GET /api/payroll/:month/:year` - Generate monthly payroll
- `GET /api/reports/attendance` - Attendance reports
- `GET /api/reports/performance` - Performance reports

## Database Schema

### Collections
1. **users** - Authentication data
2. **mechanics** - Mechanic profiles and information
3. **attendance** - Clock in/out records
4. **jobs** - Repair job assignments and tracking
5. **payroll** - Salary calculations and records
6. **performance** - Performance metrics and analytics

## Security Features

- JWT token authentication with 24-hour expiry
- bcrypt password hashing
- Role-based access control (RBAC)
- HTTPS enforcement
- XSS and NoSQL injection protection
- CORS configuration
- Rate limiting

## Performance Specifications

- Page load time: < 3 seconds
- Concurrent users: 50+
- Database indexing for optimal queries
- Caching strategies implemented

## Deployment

### Production Environment Variables
```env
NODE_ENV=production
MONGODB_URI=your_production_mongo_uri
JWT_SECRET=your_jwt_secret
PORT=5000
CLIENT_URL=https://your-domain.com
ALLOWED_ORIGINS=https://your-domain.com
```

### Manual Deployment
1. **Prepare the server:**
   ```bash
   # Install Node.js 18+ and npm
   # Install MongoDB or use MongoDB Atlas
   # Install PM2 for process management
   npm install -g pm2
   ```

2. **Deploy the application:**
   ```bash
   # Clone repository
   git clone <repository-url>
   cd MechTrack
   
   # Install all dependencies
   ./install.sh  # Linux/macOS
   # OR
   .\install.ps1  # Windows
   
   # Build frontend for production
   cd frontend && npm run build && cd ..
   
   # Set production environment variables
   # Edit backend/.env with production values
   
   # Start with PM2
   pm2 start backend/server.js --name "mechtrack-backend"
   pm2 startup
   pm2 save
   ```

3. **Web Server Configuration (Nginx):**
   ```nginx
   server {
       listen 80;
       server_name your-domain.com;
       
       # Serve frontend build files
       location / {
           root /path/to/MechTrack/frontend/build;
           try_files $uri /index.html;
       }
       
       # Proxy API requests to backend
       location /api {
           proxy_pass http://localhost:5000;
           proxy_http_version 1.1;
           proxy_set_header Upgrade $http_upgrade;
           proxy_set_header Connection 'upgrade';
           proxy_set_header Host $host;
           proxy_cache_bypass $http_upgrade;
           proxy_set_header X-Real-IP $remote_addr;
           proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
           proxy_set_header X-Forwarded-Proto $scheme;
       }
   }
   ```

### Cloud Platform Deployment
1. **Configure cloud platform credentials**
2. **Set up MongoDB Atlas for database**
3. **Deploy with manual setup or platform-specific tools**
4. **Configure load balancer and security groups**

## Contributing

1. Fork the repository
2. Create a feature branch
3. Commit your changes
4. Push to the branch
5. Create a Pull Request

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## Support

For support and questions, please contact:
- Email: support@mechtrack.com
- Documentation: [docs.mechtrack.com](https://docs.mechtrack.com)
- Issues: [GitHub Issues](https://github.com/your-username/mechtrack/issues)