const net = require('net');

/**
 * Check if a port is available
 * @param {number} port - Port number to check
 * @returns {Promise<boolean>} - True if port is available, false otherwise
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
 * Find an available port from a list of preferred ports
 * @param {number[]} ports - Array of port numbers to try
 * @returns {Promise<number|null>} - First available port or null if none available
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
 * Get an available port, trying preferred port first, then fallbacks
 * @param {number} preferredPort - Preferred port number
 * @param {number[]} fallbackPorts - Array of fallback ports to try
 * @returns {Promise<number>} - Available port number
 */
async function getAvailablePort(preferredPort, fallbackPorts = []) {
  const portsToTry = [preferredPort, ...fallbackPorts];
  const availablePort = await findAvailablePort(portsToTry);
  
  if (availablePort) {
    return availablePort;
  }
  
  // If no ports are available, find a random available port
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.listen(0, () => {
      const port = server.address().port;
      server.close(() => resolve(port));
    });
    server.on('error', reject);
  });
}

module.exports = {
  isPortAvailable,
  findAvailablePort,
  getAvailablePort
};