#!/bin/bash
# Development run script

set -e

echo "🚀 Starting Project2 Development Environment"
echo "=============================================="

# Check if docker is installed
if ! command -v docker &> /dev/null; then
    echo "❌ Docker is not installed. Please install Docker first."
    exit 1
fi

# Check if docker-compose is installed
if ! command -v docker-compose &> /dev/null; then
    echo "❌ Docker Compose is not installed. Please install Docker Compose first."
    exit 1
fi

# Navigate to project root
cd "$(dirname "$0")/.."

# Create .env file if it doesn't exist
if [ ! -f backend/.env ]; then
    echo "📝 Creating backend/.env from env.example..."
    cp backend/env.example backend/.env
fi

# Start services
echo "🐳 Starting Docker containers..."
docker-compose up -d postgres redis minio

echo "⏳ Waiting for services to be ready..."
sleep 10

# Initialize database (skip if dependencies not available locally)
echo "🗄️  Initializing database..."
if command -v python3 &> /dev/null && python3 -c "import asyncpg" 2>/dev/null; then
    python3 scripts/init_db.py
else
    echo "⏭️  Skipping local DB init (will be handled by backend on first run)"
fi

# Start backend
echo "🔧 Starting backend API..."
docker-compose up -d backend celery_worker

# Install frontend dependencies if needed
if [ ! -d "frontend/node_modules" ]; then
    echo "📦 Installing frontend dependencies..."
    cd frontend
    npm install
    cd ..
fi

# Start frontend
echo "🎨 Starting frontend..."
docker-compose up -d frontend

echo ""
echo "✅ Development environment is ready!"
echo "=============================================="
echo "🌐 Frontend:  http://localhost:3000"
echo "🔧 Backend:   http://localhost:8000"
echo "🔧 API Docs:  http://localhost:8000/docs"
echo "💾 MinIO:     http://localhost:9001 (minioadmin/minioadmin)"
echo ""
echo "To view logs: docker-compose logs -f"
echo "To stop:      docker-compose down"
echo ""

