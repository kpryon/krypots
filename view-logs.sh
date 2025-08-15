#!/bin/bash

echo "📋 Viewing Server Debug Logs"
echo "============================"
echo ""

if [ -f "server-debug.log" ]; then
    echo "Press Ctrl+C to stop viewing logs"
    echo ""
    tail -f server-debug.log
else
    echo "❌ No log file found. Start the server first with ./start.sh"
fi