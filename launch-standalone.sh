#!/bin/bash
# Root-level launcher for Advanced Find Standalone (Linux/macOS)
# Make executable with: chmod +x launch-standalone.sh

echo "========================================"
echo "Advanced Find Standalone Launcher"
echo "========================================"
echo ""

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "ERROR: Node.js is not installed or not in PATH"
    echo "Please install Node.js from https://nodejs.org/"
    exit 1
fi

# Get the directory where this script is located
SCRIPT_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"

# Navigate to standalone-web-app and run launcher
cd "$SCRIPT_DIR/standalone-web-app"

if [ ! -f "launcher.js" ]; then
    echo "ERROR: launcher.js not found in standalone-web-app directory"
    exit 1
fi

node launcher.js

# Made with Bob
