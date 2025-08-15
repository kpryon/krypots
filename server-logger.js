const fs = require('fs');
const path = require('path');

// Create a log file
const logFile = path.join(__dirname, 'server-debug.log');

// Clear the log file on startup
fs.writeFileSync(logFile, `=== Server Debug Log Started at ${new Date().toISOString()} ===\n\n`);

// Create a logger that writes to both console and file
const logger = {
  log: (...args) => {
    const message = args.map(arg => 
      typeof arg === 'object' ? JSON.stringify(arg, null, 2) : String(arg)
    ).join(' ');
    
    // Write to console
    console.log(...args);
    
    // Write to file
    fs.appendFileSync(logFile, `[${new Date().toISOString()}] ${message}\n`);
  },
  
  error: (...args) => {
    const message = args.map(arg => 
      typeof arg === 'object' ? JSON.stringify(arg, null, 2) : String(arg)
    ).join(' ');
    
    // Write to console
    console.error(...args);
    
    // Write to file
    fs.appendFileSync(logFile, `[ERROR ${new Date().toISOString()}] ${message}\n`);
  },
  
  debug: (...args) => {
    const message = args.map(arg => 
      typeof arg === 'object' ? JSON.stringify(arg, null, 2) : String(arg)
    ).join(' ');
    
    // Write to file only (not console to avoid clutter)
    fs.appendFileSync(logFile, `[DEBUG ${new Date().toISOString()}] ${message}\n`);
  }
};

module.exports = logger;