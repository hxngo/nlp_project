#!/bin/bash

# Celery Worker 실행 스크립트 (호스트용)
# GPU를 사용하는 Qwen 2.5 Omni 모델 처리를 위해 호스트에서 직접 실행

set -e

PROJECT_DIR="/raid/home/a202021038/workspace/projects/hong/project2"
BACKEND_DIR="$PROJECT_DIR/backend"
ENV_FILE="$PROJECT_DIR/env.celery"

echo "🚀 Starting Celery Worker (Host Mode with GPU)"
echo "================================================"

# Check if env.celery exists
if [ ! -f "$ENV_FILE" ]; then
    echo "❌ Error: $ENV_FILE not found"
    echo "   Please create env.celery with required environment variables"
    exit 1
fi

# Load environment variables
echo "📋 Loading environment variables from env.celery..."
export $(grep -v '^#' "$ENV_FILE" | xargs)

# Check if Docker services are running
echo "🔍 Checking Docker services..."
cd "$PROJECT_DIR"

if ! docker-compose ps | grep -q "project2-postgres.*Up"; then
    echo "⚠️  Warning: PostgreSQL is not running in Docker"
    echo "   Run: cd $PROJECT_DIR && docker-compose up -d postgres redis minio"
fi

if ! docker-compose ps | grep -q "project2-redis.*Up"; then
    echo "⚠️  Warning: Redis is not running in Docker"
fi

if ! docker-compose ps | grep -q "project2-minio.*Up"; then
    echo "⚠️  Warning: MinIO is not running in Docker"
fi

# Check GPU availability
echo "🖥️  Checking GPU..."
if command -v nvidia-smi &> /dev/null; then
    nvidia-smi --query-gpu=index,name,memory.total --format=csv,noheader
    GPU_COUNT=$(nvidia-smi --list-gpus | wc -l)
    echo "✅ Found $GPU_COUNT GPU(s)"
else
    echo "⚠️  Warning: nvidia-smi not found. GPU may not be available."
fi

# Check if required Python packages are installed
echo "📦 Checking Python environment..."
cd "$BACKEND_DIR"

# Check for required packages
python3 -c "import torch; print(f'✅ PyTorch {torch.__version__} (CUDA: {torch.cuda.is_available()})')" || echo "❌ PyTorch not found"
python3 -c "import transformers; print(f'✅ Transformers {transformers.__version__}')" || echo "❌ Transformers not found"
python3 -c "import celery; print(f'✅ Celery {celery.__version__}')" || echo "❌ Celery not found"

# Check if model files exist
echo "🔍 Checking model files..."
if [ -d "$QWEN_MODEL_DIR" ]; then
    echo "✅ Fine-tuned model found: $QWEN_MODEL_DIR"
else
    echo "❌ Fine-tuned model not found: $QWEN_MODEL_DIR"
    exit 1
fi

# Check base model (skip if it's a HuggingFace Hub path)
if [[ "$QWEN_BASE_MODEL" == *"/"* ]] && [[ ! "$QWEN_BASE_MODEL" == "/"* ]]; then
    echo "✅ Base model: $QWEN_BASE_MODEL (HuggingFace Hub)"
elif [ -d "$QWEN_BASE_MODEL" ]; then
    echo "✅ Base model found: $QWEN_BASE_MODEL"
else
    echo "❌ Base model not found: $QWEN_BASE_MODEL"
    exit 1
fi

# Add backend to PYTHONPATH
export PYTHONPATH="$BACKEND_DIR:$PYTHONPATH"

echo ""
echo "================================================"
echo "🎯 Starting Celery Worker..."
echo "================================================"
echo ""
echo "📍 Backend directory: $BACKEND_DIR"
echo "📍 Python path: $PYTHONPATH"
echo "📍 Model directory: $QWEN_MODEL_DIR"
echo "📍 Database: $DATABASE_URL"
echo "📍 Redis: $REDIS_URL"
echo "📍 MinIO: $MINIO_ENDPOINT"
echo ""
echo "Press Ctrl+C to stop"
echo ""

# Start Celery worker
cd "$BACKEND_DIR"
exec celery -A app.workers.celery_app worker \
    --loglevel=info \
    --concurrency=1 \
    --max-tasks-per-child=1 \
    --task-events \
    --without-heartbeat \
    --without-gossip \
    --without-mingle

