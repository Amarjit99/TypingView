#!/bin/bash
set -e

echo "🚀 Starting TypeQuest..."
echo ""

if [ ! -f .env ]; then
  echo "📝 Creating .env from template..."
  cp .env.production .env
fi

echo "🐳 Starting Docker services..."
docker compose up -d

echo ""
echo "✅ TypeQuest is starting!"
echo "   Frontend: http://localhost:3000"
echo "   API:      http://localhost:3001"
echo "   Health:   http://localhost:3001/health"
