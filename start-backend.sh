#!/bin/bash

echo "🚀 Starting Backend Server Only"
echo "================================"
echo ""

# Kill any existing backend servers
echo "Cleaning up old processes..."
lsof -i :5001 2>/dev/null | grep LISTEN | awk '{print $2}' | xargs kill -9 2>/dev/null
lsof -i :5002 2>/dev/null | grep LISTEN | awk '{print $2}' | xargs kill -9 2>/dev/null

# Clear old log
rm -f server-debug.log

echo "Starting backend server..."
echo "Logs will be written to: server-debug.log"
echo ""
echo "To view logs in real-time, run: ./view-logs.sh"
echo "Press Ctrl+C to stop the server"
echo ""

# Start the backend server
node server.js