#!/bin/bash

# MechTrack Installation Script
# This script automates the setup of the MechTrack garage management system

echo "🔧 MechTrack - Garage Mechanic Management System Setup"
echo "================================================="

# Function to check if command exists
command_exists() {
    command -v "$1" >/dev/null 2>&1
}

# Check prerequisites
echo "📋 Checking prerequisites..."

# Check Node.js
if command_exists node; then
    NODE_VERSION=$(node --version)
    echo "✅ Node.js found: $NODE_VERSION"
    
    # Check if version is >= 14
    NODE_MAJOR_VERSION=$(echo $NODE_VERSION | cut -d'.' -f1 | sed 's/v//')
    if [ "$NODE_MAJOR_VERSION" -lt 14 ]; then
        echo "❌ Node.js version 14 or higher is required. Current version: $NODE_VERSION"
        exit 1
    fi
else
    echo "❌ Node.js not found. Please install Node.js 14 or higher from https://nodejs.org/"
    exit 1
fi

# Check npm
if command_exists npm; then
    NPM_VERSION=$(npm --version)
    echo "✅ npm found: $NPM_VERSION"
else
    echo "❌ npm not found. Please install npm."
    exit 1
fi

# Check MongoDB (optional for local development)
if command_exists mongod; then
    echo "✅ MongoDB found locally"
    MONGODB_LOCAL=true
else
    echo "⚠️  MongoDB not found locally. You can use MongoDB Atlas instead."
    MONGODB_LOCAL=false
fi

# Check Git
if command_exists git; then
    echo "✅ Git found"
else
    echo "❌ Git not found. Please install Git."
    exit 1
fi

echo ""
echo "📦 Installing dependencies..."

# Install root dependencies
echo "Installing root dependencies..."
if npm install; then
    echo "✅ Root dependencies installed"
else
    echo "❌ Failed to install root dependencies"
    exit 1
fi

# Install backend dependencies
echo "Installing backend dependencies..."
cd backend
if npm install; then
    echo "✅ Backend dependencies installed"
else
    echo "❌ Failed to install backend dependencies"
    exit 1
fi

# Install frontend dependencies
echo "Installing frontend dependencies..."
cd ../frontend
if npm install; then
    echo "✅ Frontend dependencies installed"
else
    echo "❌ Failed to install frontend dependencies"
    exit 1
fi

cd ..

echo ""
echo "🔧 Setting up environment configuration..."

# Create backend .env file if it doesn't exist
if [ ! -f "backend/.env" ]; then
    echo "Creating backend .env file..."
    cat > backend/.env << EOL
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
EOL
    echo "✅ Environment file created at backend/.env"
    echo "⚠️  Please update the JWT_SECRET and database credentials before deploying to production!"
else
    echo "✅ Environment file already exists at backend/.env"
fi

echo ""
echo "🚀 Installation complete!"
echo ""
echo "📋 Next steps:"
echo "1. Start MongoDB (if using local instance):"
if [ "$MONGODB_LOCAL" = true ]; then
    echo "   sudo systemctl start mongod    # Linux"
    echo "   brew services start mongodb    # macOS"
    echo "   net start MongoDB              # Windows"
else
    echo "   Set up MongoDB Atlas at https://cloud.mongodb.com"
    echo "   Update MONGODB_URI in backend/.env with your connection string"
fi
echo ""
echo "2. Start the application:"
echo "   npm run dev                     # Start both frontend and backend"
echo "   # OR"
echo "   npm run server                  # Start backend only"
echo "   npm run client                  # Start frontend only (in another terminal)"
echo ""
echo "3. Access the application:"
echo "   Frontend: http://localhost:3000"
echo "   Backend API: http://localhost:5000"
echo ""
echo "4. Default login credentials:"
echo "   Admin: admin@mechtrack.com / admin123"
echo "   Mechanic: mechanic@mechtrack.com / mechanic123"
echo ""
echo "5. For production deployment:"
echo "   npm install -g pm2              # Install PM2 process manager"
echo "   cd frontend && npm run build    # Build frontend"
echo "   pm2 start backend/server.js     # Start backend with PM2"
echo ""
echo "🔧 Happy garage management with MechTrack!"