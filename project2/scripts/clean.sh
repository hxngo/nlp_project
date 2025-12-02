#!/bin/bash
# Clean up development environment

set -e

echo "🧹 Cleaning Project2 Development Environment"
echo "=============================================="

# Navigate to project root
cd "$(dirname "$0")/.."

# Stop all services
echo "🛑 Stopping services..."
docker-compose down -v

# Remove Docker volumes
echo "🗑️  Removing Docker volumes..."
docker volume rm project2_postgres_data project2_redis_data project2_minio_data 2>/dev/null || true

echo ""
echo "✅ Environment cleaned!"
echo ""

