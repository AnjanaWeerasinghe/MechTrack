# MechTrack Installation Script for Windows PowerShell
# This script automates the setup of the MechTrack garage management system

Write-Host "MechTrack - Garage Mechanic Management System Setup" -ForegroundColor Green
Write-Host "=================================================" -ForegroundColor Green

# Function to check if command exists
function Command-Exists {
    param($Command)
    $null -ne (Get-Command $Command -ErrorAction SilentlyContinue)
}

# Check prerequisites
Write-Host "Checking prerequisites..." -ForegroundColor Yellow

# Check Node.js
if (Command-Exists node) {
    $nodeVersion = node --version
    Write-Host "Node.js found: $nodeVersion" -ForegroundColor Green
    
    # Check if version is >= 14
    $nodeMajorVersion = [int]($nodeVersion -replace 'v(\d+)\..*', '$1')
    if ($nodeMajorVersion -lt 14) {
        Write-Host "Node.js version 14 or higher is required. Current version: $nodeVersion" -ForegroundColor Red
        exit 1
    }
} else {
    Write-Host "Node.js not found. Please install Node.js 14 or higher from https://nodejs.org/" -ForegroundColor Red
    exit 1
}

# Check npm
if (Command-Exists npm) {
    $npmVersion = npm --version
    Write-Host "npm found: $npmVersion" -ForegroundColor Green
} else {
    Write-Host "npm not found. Please install npm." -ForegroundColor Red
    exit 1
}

# Check MongoDB (optional for local development)
if (Command-Exists mongod) {
    Write-Host "MongoDB found locally" -ForegroundColor Green
    $mongodbLocal = $true
} else {
    Write-Host "MongoDB not found locally. You can use MongoDB Atlas instead." -ForegroundColor Yellow
    $mongodbLocal = $false
}

# Check Git
if (Command-Exists git) {
    Write-Host "Git found" -ForegroundColor Green
} else {
    Write-Host "Git not found. Please install Git." -ForegroundColor Red
    exit 1
}

Write-Host ""
Write-Host "Installing dependencies..." -ForegroundColor Yellow

# Install root dependencies
Write-Host "Installing root dependencies..." -ForegroundColor Cyan
try {
    npm install | Out-Host
    Write-Host "Root dependencies installed" -ForegroundColor Green
} catch {
    Write-Host "Failed to install root dependencies" -ForegroundColor Red
    exit 1
}

# Install backend dependencies
Write-Host "Installing backend dependencies..." -ForegroundColor Cyan
Set-Location backend
try {
    npm install | Out-Host
    Write-Host "Backend dependencies installed" -ForegroundColor Green
} catch {
    Write-Host "Failed to install backend dependencies" -ForegroundColor Red
    exit 1
}

# Install frontend dependencies
Write-Host "Installing frontend dependencies..." -ForegroundColor Cyan
Set-Location ..\frontend
try {
    npm install | Out-Host
    Write-Host "Frontend dependencies installed" -ForegroundColor Green
} catch {
    Write-Host "Failed to install frontend dependencies" -ForegroundColor Red
    exit 1
}

Set-Location ..

Write-Host ""
Write-Host "Setting up environment configuration..." -ForegroundColor Yellow

# Create backend .env file if it doesn't exist
if (-not (Test-Path "backend\.env")) {
    Write-Host "Creating backend .env file..." -ForegroundColor Cyan
    @"
# Server Configuration
PORT=5000
NODE_ENV=development

# Database Configuration
# For local MongoDB (default)
MONGODB_URI=mongodb://localhost:27017/mechtrack

# For MongoDB Atlas (uncomment and update with your connection string)
# MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/mechtrack?retryWrites=true&w=majority

# JWT Configuration (CHANGE THIS IN PRODUCTION!)
JWT_SECRET=mechtrack-super-secret-jwt-key-change-this-in-production-2024
JWT_EXPIRES_IN=24h

# CORS and Security
CLIENT_URL=http://localhost:3000
ALLOWED_ORIGINS=http://localhost:3000,http://127.0.0.1:3000

# API Rate Limiting
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100
"@ | Out-File -FilePath "backend\.env" -Encoding UTF8
    Write-Host "Environment file created at backend\.env" -ForegroundColor Green
    Write-Host "Please update the JWT_SECRET and database credentials before deploying to production!" -ForegroundColor Yellow
} else {
    Write-Host "Environment file already exists at backend\.env" -ForegroundColor Green
}

Write-Host ""
Write-Host "Installation complete!" -ForegroundColor Green
Write-Host ""
Write-Host "Next steps:" -ForegroundColor Yellow
Write-Host "1. Start MongoDB (if using local instance):" -ForegroundColor Cyan
if ($mongodbLocal) {
    Write-Host "   net start MongoDB              # Windows Service" -ForegroundColor White
    Write-Host "   # OR run MongoDB manually from installation directory" -ForegroundColor Gray
} else {
    Write-Host "   Set up MongoDB Atlas at https://cloud.mongodb.com" -ForegroundColor White
    Write-Host "   Update MONGODB_URI in backend\.env with your connection string" -ForegroundColor White
}
Write-Host ""
Write-Host "2. Start the application:" -ForegroundColor Cyan
Write-Host "   npm run dev                     # Start both frontend and backend" -ForegroundColor White
Write-Host "   # OR" -ForegroundColor Gray
Write-Host "   npm run server                  # Start backend only" -ForegroundColor White
Write-Host "   npm run client                  # Start frontend only (in another terminal)" -ForegroundColor White
Write-Host ""
Write-Host "3. Access the application:" -ForegroundColor Cyan
Write-Host "   Frontend: http://localhost:3000" -ForegroundColor White
Write-Host "   Backend API: http://localhost:5000" -ForegroundColor White
Write-Host ""
Write-Host "4. Default login credentials:" -ForegroundColor Cyan
Write-Host "   Admin: admin@mechtrack.com / admin123" -ForegroundColor White
Write-Host "   Mechanic: mechanic@mechtrack.com / mechanic123" -ForegroundColor White
Write-Host ""
Write-Host "5. For production deployment:" -ForegroundColor Cyan
Write-Host "   npm install -g pm2              # Install PM2 process manager" -ForegroundColor White
Write-Host "   cd frontend; npm run build      # Build frontend" -ForegroundColor White
Write-Host "   pm2 start backend/server.js     # Start backend with PM2" -ForegroundColor White
Write-Host ""
Write-Host "Happy garage management with MechTrack!" -ForegroundColor Green