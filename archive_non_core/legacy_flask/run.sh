#!/bin/bash

echo "================================"
echo "    Reddit Scraper"
echo "================================"
echo ""

# Check for Python 3
if ! command -v python3 &> /dev/null; then
    echo "Error: Python 3 is required but not installed."
    echo "Please install Python 3.7 or higher."
    exit 1
fi

# Install/update packages
echo "Checking dependencies..."
pip3 install -q -r requirements.txt 2>/dev/null || {
    echo "Installing dependencies..."
    pip3 install -r requirements.txt
}

# Check if YARS exists
if [ ! -d "yars" ]; then
    echo ""
    echo "Warning: YARS directory not found."
    echo "Please clone: https://github.com/datavorous/yars"
    echo ""
fi

# Start the application
echo ""
echo "Starting Reddit Scraper..."
echo "================================"
echo "Open your browser:"
echo "http://localhost:5555"
echo "================================"
echo ""
echo "Press Ctrl+C to stop"
echo ""

# Run the app
python3 reddit_scraper_app.py