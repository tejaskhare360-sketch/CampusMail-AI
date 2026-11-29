 #!/usr/bin/env bash
# CampusMail AI — convenience startup script
# Usage: bash start.sh
set -e

echo "🚀 Starting CampusMail AI..."
echo ""

# Check for .env
if [ ! -f backend/.env ]; then
  echo "⚠️  backend/.env not found!"
  echo "   Copy backend/.env.example to backend/.env and fill in your credentials."
  echo ""
  exit 1
fi

# Install backend deps if needed
if [ ! -d backend/node_modules ]; then
  echo "📦 Installing backend dependencies..."
  cd backend && npm install && cd ..
fi

# Install frontend deps if needed
if [ ! -d frontend/node_modules ]; then
  echo "📦 Installing frontend dependencies..."
  cd frontend && npm install && cd ..
fi

echo "✅ Starting backend on http://localhost:3001"
cd backend && npm run dev &
BACKEND_PID=$!

echo "✅ Starting frontend on http://localhost:5173"
cd ../frontend && npm run dev &
FRONTEND_PID=$!

echo ""
echo "📬 CampusMail AI is running!"
echo "   Open: http://localhost:5173"
echo ""
echo "Press Ctrl+C to stop both servers."

wait $BACKEND_PID $FRONTEND_PID
