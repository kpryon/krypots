#!/bin/bash

echo "Starting Reddit Scraper Application..."
echo "=================================="
echo ""

# Check if node_modules exists for backend
if [ ! -d "node_modules" ]; then
    echo "Installing backend dependencies..."
    npm install
fi

# Check if node_modules exists for frontend
if [ ! -d "client/node_modules" ]; then
    echo "Installing frontend dependencies..."
    cd client && npm install && cd ..
fi

echo ""
echo "Starting servers..."
echo "Backend will attempt to run on port 5001 (or next available)"
echo "Frontend will attempt to run on port 3000 (or next available)"
echo ""
echo "Both servers will automatically find available ports if defaults are busy."
echo "Check the console output for the actual ports being used."
echo ""
echo "Press Ctrl+C to stop both servers"
echo ""

# Cleanup port files on exit
trap "rm -f .port client/.frontend-port" EXIT

# Run both servers with dynamic port detection
npm run dev