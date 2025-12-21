### Local Testing With Live Endpoints (CORS Proxy)

This guide explains how to run the game locally while calling the live backend endpoints through a CORS proxy. The entire setup is automated with a single script that handles everything for you.

### Quick Start

**One command starts everything:**

```bash
node scripts/local-testing/start-servers.js
```

This single command automatically:
- ✅ Starts the CORS proxy server (port 3001)
- ✅ Starts the Python HTTP server (port 8000)
- ✅ Detects your Wi-Fi IP address for phone testing
- ✅ Displays all the URLs you need

### What the script does

The `start-servers.js` script automates the entire local testing setup:

1. **Port Management**: Automatically checks if ports 3001 and 8000 are in use, and frees them if needed
2. **CORS Proxy Server**: Starts on port 3001, forwarding API requests to the live backend with CORS headers
3. **Python HTTP Server**: Starts on port 8000, serving your game files locally
4. **Wi-Fi IP Detection**: Automatically detects your computer's Wi-Fi IP address for phone testing

When you run the script, you'll see output like:

```
🚀 Starting servers...

🔍 Checking ports...
   ✅ Ports are available

📡 Starting CORS proxy server on port 3001...

🐍 Starting Python HTTP server on port 8000...

✅ Both servers starting...
   - CORS Proxy: http://localhost:3001
   - Python Server: http://localhost:8000
   - Wi-Fi IP Address: 192.168.0.4
   - Access from phone: http://192.168.0.4:8000

💡 Press Ctrl+C to stop both servers
```

### How to use

1. **Open a terminal** (PowerShell on Windows, Terminal on macOS/Linux)
2. **Navigate to the project root** (the folder that contains `index.html`)
3. **Run the script:**
   ```bash
   node scripts/local-testing/start-servers.js
   ```
4. **Access your game:**
   - **On your computer**: Open `http://localhost:8000` in your browser
   - **On your phone**: Use the URL displayed in the output (e.g., `http://192.168.0.4:8000`)
5. **Stop the servers**: Press `Ctrl+C` in the terminal

### Testing on your phone

The script automatically detects your Wi-Fi IP address and displays the URL you need to access the game from your phone.

**Requirements:**
- Your phone and computer must be on the same WiFi network
- Your firewall must allow connections on ports 3001 and 8000 from devices on your local network

**Steps:**
1. Run `node scripts/local-testing/start-servers.js`
2. Look for the "Access from phone" URL in the output (e.g., `http://192.168.0.4:8000`)
3. Open that URL on your phone's browser
4. Test touch interactions, mobile responsiveness, and full game functionality

**Note about API calls from phone:**
- The game files load from your Python server on your computer
- However, the current detection logic in `Level.js` only recognizes `localhost` or `127.0.0.1`, not IP addresses like `192.168.0.4`
- For API calls to work through the proxy from your phone, you may need to temporarily update `Level.js` to detect local IP addresses and use your computer's IP for the proxy URL (e.g., `http://192.168.0.4:3001`)
- Without this change, API calls from your phone may go directly to the live endpoint (which should work if CORS is properly configured on the backend)

### How it works

**The CORS Proxy:**
- File: `scripts/local-testing/cors-proxy.js`
- Port: `3001` (http://localhost:3001)
- Purpose: Forwards API requests to the live backend and adds CORS headers for local development
- Base target URL: `https://q0pcptpjxd.execute-api.us-east-1.amazonaws.com/dev`

You can override the live base URL by setting the `API_BASE_URL` environment variable:
```bash
# PowerShell (Windows)
$env:API_BASE_URL="https://your-api.example.com/dev"; node scripts/local-testing/start-servers.js

# macOS/Linux
export API_BASE_URL="https://your-api.example.com/dev" && node scripts/local-testing/start-servers.js
```

**The Python HTTP Server:**
- Port: `8000` (http://localhost:8000)
- Purpose: Serves your game files locally so you can test in your browser
- Automatically runs from the project root directory

**Automatic URL Detection (Level.js):**

In `src/scenes/Level.js`, the game automatically detects where it's running and uses the appropriate API URL:

```js
/* START-USER-CTR-CODE */
// Initialize the Scratch Cards Service
// Automatically detects if running locally or on live server
const isLocal = window.location.hostname === 'localhost' || 
                window.location.hostname === '127.0.0.1' || 
                window.location.hostname.includes('localhost');
const apiUrl = isLocal
    ? 'http://localhost:3001'  // Local: use CORS proxy
    : 'https://q0pcptpjxd.execute-api.us-east-1.amazonaws.com/dev';  // Live: direct API
/* END-USER-CTR-CODE */
```

- When running locally (localhost/127.0.0.1), the game uses the CORS proxy at `http://localhost:3001`
- When hosted live, the game uses the real API base URL directly
- This is also where you can adjust the live base URL if needed

### Typical workflow

1. **Start everything with one command:**
   ```bash
   node scripts/local-testing/start-servers.js
   ```

2. **Access your game:**
   - **On your computer**: Open `http://localhost:8000` in your browser
   - **On your phone**: Use the URL displayed in the output (e.g., `http://192.168.0.4:8000`)

3. **Test your game:**
   - The game automatically detects it's running locally
   - API calls go through `http://localhost:3001`, which the proxy forwards to the live backend
   - You receive responses as if the game were running on a live origin

4. **Stop the servers:**
   - Press `Ctrl+C` in the terminal to stop both servers

**Alternative: Using Phaser Editor**
- You can run the start-servers script in an external terminal alongside Phaser Editor
- Some versions of Phaser Editor allow opening an integrated terminal; the command is the same

### Troubleshooting

**Port already in use:**
- The script automatically detects and frees ports 3001 and 8000 if they're in use
- If you see errors about ports, wait a moment and try again, or manually check what's using those ports

**Python server won't start:**
- Ensure Python is installed and available in your PATH
- Try running `python --version` or `python3 --version` to verify
- If Python isn't found, you may need to install it or update your PATH

**CORS errors in browser:**
- Ensure the start-servers script is running
- Check that the base URL in `Level.js` matches `http://localhost:3001` for local testing
- Verify the CORS proxy output shows it's running on port 3001

**API requests fail:**
- Check the CORS proxy logs in the terminal output
- Verify that your `paytableId` and other parameters (from `gameConfig`) are valid for the live environment
- You can override the API base URL using the `API_BASE_URL` environment variable (see "How it works" section above)

**Wi-Fi IP not detected:**
- The script automatically detects Wi-Fi IP addresses on Windows and macOS/Linux
- If no IP is shown, you can manually find it:
  - Windows: Run `ipconfig` and look for "Wireless LAN adapter Wi-Fi" → "IPv4 Address"
  - macOS/Linux: Run `ifconfig` and look for your Wi-Fi interface (en0, wlan0, etc.)

**Can't access from phone:**
- Ensure both devices are on the same WiFi network
- Check your firewall settings to allow connections on ports 3001 and 8000 from local network devices
- Verify the IP address shown in the script output matches your computer's actual IP


