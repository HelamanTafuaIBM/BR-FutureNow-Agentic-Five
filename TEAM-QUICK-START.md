# Advanced Find Standalone - Team Quick Start Guide

## For Team Members Receiving the Distribution Package

### 🚀 Super Easy Setup (Windows)

1. **Extract the ZIP file** you received to any folder on your computer
2. **Double-click `launch-standalone-auto.bat`**
3. **That's it!** The launcher will:
   - Check if Node.js is installed
   - Offer to download and install Node.js automatically if needed
   - Set up everything else automatically
   - Open the application in your browser

### ⏱️ First Run Timeline

- **If Node.js needs to be installed**: 5-7 minutes
- **If Node.js is already installed**: 2-3 minutes
- **Subsequent runs**: 5-10 seconds

### 📋 What You'll See

When you run `launch-standalone-auto.bat`, you'll see:

```
========================================
Advanced Find Standalone Launcher
========================================

[1/5] Checking Node.js installation...
```

If Node.js is not installed, you'll be prompted:

```
Node.js is not installed

Would you like to download and install Node.js v20.11.0 now?

Options:
  [Y] Yes - Download and install automatically (recommended)
  [M] Manual - Open Node.js website for manual download
  [N] No - Exit

Enter your choice (Y/M/N):
```

**Just press `Y` and Enter** - everything else is automatic!

### 🌐 Using the Application

Once launched, the application will open in your browser at:
```
http://localhost:4173
```

You can:
- Build queries with the visual query builder
- Filter data using various operators
- View results in real-time
- Export data (coming soon)

### 🛑 Stopping the Application

To stop the server:
- Press `Ctrl+C` in the command window, OR
- Simply close the command window

### 🔧 Alternative Launchers

If you already have Node.js installed, you can use:
- `launch-standalone.bat` - Faster startup (skips Node.js check)
- Inside `standalone-web-app/` folder: `LAUNCH-HERE.bat`

### ❓ Troubleshooting

#### "PowerShell execution policy" error
Run this command in PowerShell as Administrator:
```powershell
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
```

#### Port 4173 is already in use
Another application is using that port. Either:
1. Close the other application
2. Or edit `standalone-web-app/vite.config.ts` to use a different port

#### Node.js installation fails
1. Try running `launch-standalone-auto.bat` as Administrator (right-click → Run as Administrator)
2. Or manually download Node.js from https://nodejs.org/ and install it
3. Then use `launch-standalone.bat` instead

#### Application won't start
1. Make sure you have internet connection (needed for first-time setup)
2. Check Windows Firewall isn't blocking Node.js
3. Try deleting `standalone-web-app/node_modules` folder and run again

### 💡 Tips

- **Bookmark the URL**: Once running, bookmark `http://localhost:4173` for quick access
- **Keep the window open**: Don't close the command window while using the app
- **Multiple users**: Each person needs their own copy running on their own computer
- **No internet after setup**: After first run, the app works offline

### 📞 Need Help?

Contact the person who sent you this package, or check:
- `DISTRIBUTION-README.txt` - Detailed instructions
- `README.md` - Full project documentation

---

**Made with Bob** 🤖