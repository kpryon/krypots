#!/bin/bash

echo "🎨 Starting Frontend Server Only"
echo "================================"
echo ""

# Check if backend is running
if lsof -i :5001 2>/dev/null | grep -q LISTEN; then
    echo "✅ Backend server detected on port 5001"
else
    echo "⚠️  Warning: Backend server not detected on port 5001"
    echo "   Start the backend first with: ./start-backend.sh"
fi

echo ""
echo "Starting frontend server..."
echo "Press Ctrl+C to stop the server"
echo ""

# Start the frontend
cd client && npm start