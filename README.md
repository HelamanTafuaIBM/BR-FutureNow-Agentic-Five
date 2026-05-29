# BR-FutureNow-Agentic-Five

Advanced Find application with PCF control and standalone web app capabilities.

## Quick Start - Standalone Web App

The easiest way to run the standalone web application:

### Windows
Double-click [`launch-standalone.bat`](./launch-standalone.bat) in the root directory.

### Linux/macOS
```bash
chmod +x launch-standalone.sh
./launch-standalone.sh
```

The launcher will:
1. Install dependencies (if needed)
2. Build the application
3. Start the preview server
4. Automatically open your browser to http://localhost:4173

## Creating a Distribution Package

To create a portable ZIP file to share with coworkers:

```powershell
.\create-distribution-package.ps1
```

This creates a ZIP file containing:
- All source files
- Launcher scripts
- Documentation
- Instructions for recipients

**Recipients can:**
1. Extract the ZIP to any location
2. Double-click `launch-standalone.bat` (Windows) or run `./launch-standalone.sh` (Linux/macOS)
3. The app will automatically install dependencies and launch

**Note:** The ZIP excludes `node_modules` and build artifacts to keep it small (~40KB). Dependencies are installed automatically on first run.

## Project Structure

- **`standalone-web-app/`** - Standalone React web application (browser-based SPA)
  - [`launch.bat`](./standalone-web-app/launch.bat) - Windows launcher
  - [`launch.sh`](./standalone-web-app/launch.sh) - Linux/macOS launcher
  - [`launcher.js`](./standalone-web-app/launcher.js) - Node.js launcher script
  - See [`standalone-web-app/README.md`](./standalone-web-app/README.md) for details

- **`qa-web-app/`** - PCF (PowerApps Component Framework) control
  - See [`qa-web-app/README.md`](./qa-web-app/README.md) for details

- **`AdvancedFindSolution/`** - Dynamics 365 solution package

## Documentation

- [`DEPLOYMENT-QUICKSTART.md`](./DEPLOYMENT-QUICKSTART.md) - Quick deployment guide
- [`DEPLOYMENT-GUIDE.md`](./DEPLOYMENT-GUIDE.md) - Comprehensive deployment documentation
- [`SETUP-PREREQUISITES.md`](./SETUP-PREREQUISITES.md) - Prerequisites and setup
- [`docs/`](./docs/) - Additional technical documentation

## Development

### Standalone Web App
```bash
cd standalone-web-app
npm install
npm run dev
```

### PCF Control
```bash
cd qa-web-app
npm install
npm run build
```

## Building and Packaging

See the deployment guides for detailed instructions on building and packaging for Dynamics 365.

---

Made with Bob