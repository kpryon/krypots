const { spawn } = require('child_process');
const net = require('net');
const path = require('path');
const fs = require('fs');

/**
 * Check if a port is available
 */
function isPortAvailable(port) {
  return new Promise((resolve) => {
    const server = net.createServer();
    
    server.once('error', (err) => {
      if (err.code === 'EADDRINUSE') {
        resolve(false);
      } else {
        resolve(false);
      }
    });
    
    server.once('listening', () => {
      server.close();
      resolve(true);
    });
    
    server.listen(port, '127.0.0.1');
  });
}

/**
 * Find an available port from a list
 */
async function findAvailablePort(ports) {
  for (const port of ports) {
    const available = await isPortAvailable(port);
    if (available) {
      return port;
    }
  }
  return null;
}

/**
 * Start React dev server with dynamic port
 */
async function startReactApp() {
  const preferredPort = parseInt(process.env.REACT_PORT || process.env.PORT || '3000');
  const fallbackPorts = [3001, 3002, 3003, 3004, 3005, 8000, 8001, 8002, 4200, 4201];
  
  // Try preferred port first, then fallbacks
  const portsToTry = [preferredPort, ...fallbackPorts.filter(p => p !== preferredPort)];
  const availablePort = await findAvailablePort(portsToTry);
  
  if (!availablePort) {
    console.error('❌ No available ports found. Please free up a port and try again.');
    process.exit(1);
  }
  
  console.log(`✅ Starting React app on port ${availablePort}`);
  console.log(`   Access the app at: http://localhost:${availablePort}`);
  
  if (availablePort !== preferredPort) {
    console.log(`   ⚠️  Port ${preferredPort} was busy, using ${availablePort} instead`);
  }
  
  // Write the port to a file for reference
  fs.writeFileSync(path.join(__dirname, '.frontend-port'), availablePort.toString());
  
  // Read backend port if available
  const backendPortFile = path.join(__dirname, '..', '.port');
  let backendPort = '5001';
  if (fs.existsSync(backendPortFile)) {
    backendPort = fs.readFileSync(backendPortFile, 'utf8').trim();
  }
  
  // Set environment variables for the React app
  const env = {
    ...process.env,
    PORT: availablePort.toString(),
    REACT_APP_API_PORT: backendPort,
    BROWSER: 'none' // Prevent auto-opening browser
  };
  
  // Start the React dev server
  const reactProcess = spawn('npm', ['run', 'start:react'], {
    env,
    stdio: 'inherit',
    shell: true
  });
  
  reactProcess.on('error', (error) => {
    console.error('Failed to start React app:', error);
    process.exit(1);
  });
  
  reactProcess.on('exit', (code) => {
    // Clean up port file
    try {
      fs.unlinkSync(path.join(__dirname, '.frontend-port'));
    } catch (e) {
      // Ignore cleanup errors
    }
    process.exit(code);
  });
  
  // Handle SIGINT (Ctrl+C)
  process.on('SIGINT', () => {
    try {
      fs.unlinkSync(path.join(__dirname, '.frontend-port'));
    } catch (e) {
      // Ignore cleanup errors
    }
    reactProcess.kill();
    process.exit(0);
  });
}

// Start the application
startReactApp().catch(console.error);