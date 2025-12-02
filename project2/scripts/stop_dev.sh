#!/bin/bash
# Stop development environment

set -e

echo "🛑 Stopping Project2 Development Environment"
echo "=============================================="

# Navigate to project root
cd "$(dirname "$0")/.."

# Stop all services
docker-compose down

echo ""
echo "✅ All services stopped!"
echo ""

