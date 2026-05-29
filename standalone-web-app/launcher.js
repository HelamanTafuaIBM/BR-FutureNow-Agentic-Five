#!/usr/bin/env node

/**
 * Advanced Find Standalone Launcher
 * 
 * This script:
 * 1. Installs dependencies if needed
 * 2. Builds the application
 * 3. Starts the preview server
 * 4. Opens the application in the default browser
 */

const { spawn, execSync } = require('child_process');
const { existsSync } = require('fs');
const { join } = require('path');
const { platform } = require('os');

const APP_URL = 'http://localhost:4173';
const BUILD_DIR = join(__dirname, 'dist');
const NODE_MODULES = join(__dirname, 'node_modules');

console.log('========================================');
console.log('Advanced Find Standalone Launcher');
console.log('========================================\n');

// Check if dependencies are installed
if (!existsSync(NODE_MODULES)) {
    console.log('[1/4] Installing dependencies...');
    try {
        execSync('npm install', { stdio: 'inherit', cwd: __dirname });
    } catch (error) {
        console.error('Failed to install dependencies');
        process.exit(1);
    }
} else {
    console.log('[1/4] Dependencies already installed ✓');
}

// Build the application
console.log('[2/4] Building application...');
try {
    execSync('npm run build', { stdio: 'inherit', cwd: __dirname });
    console.log('Build completed ✓\n');
} catch (error) {
    console.error('Build failed');
    process.exit(1);
}

// Start the preview server
console.log('[3/4] Starting preview server...');
const server = spawn('npm', ['run', 'preview'], {
    cwd: __dirname,
    stdio: 'pipe',
    shell: true
});

let serverReady = false;

server.stdout.on('data', (data) => {
    const output = data.toString();
    console.log(output);
    
    // Check if server is ready
    if (!serverReady && (output.includes('Local:') || output.includes('localhost'))) {
        serverReady = true;
        setTimeout(() => {
            console.log('[4/4] Opening browser...');
            openBrowser(APP_URL);
            console.log('\n✓ Application launched successfully!');
            console.log(`✓ Running at: ${APP_URL}`);
            console.log('\nPress Ctrl+C to stop the server\n');
        }, 1000);
    }
});

server.stderr.on('data', (data) => {
    console.error(data.toString());
});

server.on('close', (code) => {
    if (code !== 0 && code !== null) {
        console.error(`Server process exited with code ${code}`);
        process.exit(code);
    }
});

// Handle graceful shutdown
process.on('SIGINT', () => {
    console.log('\n\nShutting down server...');
    server.kill();
    process.exit(0);
});

process.on('SIGTERM', () => {
    server.kill();
    process.exit(0);
});

/**
 * Opens the URL in the default browser
 */
function openBrowser(url) {
    const os = platform();
    let command;

    switch (os) {
        case 'darwin': // macOS
            command = `open "${url}"`;
            break;
        case 'win32': // Windows
            command = `start "" "${url}"`;
            break;
        default: // Linux and others
            command = `xdg-open "${url}"`;
            break;
    }

    try {
        execSync(command, { stdio: 'ignore' });
    } catch (error) {
        console.warn(`Could not automatically open browser. Please navigate to: ${url}`);
    }
}

// Made with Bob