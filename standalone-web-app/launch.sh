#!/bin/bash
# Advanced Find Standalone Launcher for Linux/macOS
# Make executable with: chmod +x launch.sh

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

# Run the launcher script
cd "$SCRIPT_DIR"
node launcher.js

# Made with Bob
