const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');

/**
 * Start both backend and frontend with dynamic ports
 */
async function startDevelopmentServers() {
  console.log('Starting Reddit Scraper Application...');
  console.log('==================================');
  console.log('');
  
  // Clean up any existing port files
  try {
    fs.unlinkSync('.port');
    fs.unlinkSync('client/.frontend-port');
  } catch (e) {
    // Ignore if files don't exist
  }
  
  console.log('Starting servers with automatic port detection...');
  console.log('Backend will attempt port 5001 (or next available)');
  console.log('Frontend will attempt port 3000 (or next available)');
  console.log('');
  
  // Start backend server
  console.log('🚀 Starting backend server...');
  console.log('===============================');
  console.log('📝 Backend logs will be written to: server-debug.log');
  console.log('   Run ./view-logs.sh in another terminal to see detailed logs');
  console.log('');
  
  const backendProcess = spawn('node', ['server.js'], {
    stdio: 'inherit',
    shell: true,
    env: { ...process.env, FORCE_COLOR: '1' }
  });
  
  // Wait a bit for backend to start and write its port
  await new Promise(resolve => setTimeout(resolve, 2000));
  
  // Start frontend server  
  console.log('\nStarting frontend server...');
  const frontendProcess = spawn('npm', ['start'], {
    cwd: path.join(__dirname, 'client'),
    stdio: 'inherit',
    shell: true
  });
  
  // Handle cleanup on exit
  const cleanup = () => {
    console.log('\nShutting down servers...');
    backendProcess.kill();
    frontendProcess.kill();
    
    // Clean up port files
    try {
      fs.unlinkSync('.port');
      fs.unlinkSync('client/.frontend-port');
    } catch (e) {
      // Ignore cleanup errors
    }
    
    process.exit(0);
  };
  
  process.on('SIGINT', cleanup);
  process.on('SIGTERM', cleanup);
  
  // Handle process errors
  backendProcess.on('error', (error) => {
    console.error('Backend server error:', error);
    cleanup();
  });
  
  frontendProcess.on('error', (error) => {
    console.error('Frontend server error:', error);
    cleanup();
  });
  
  // Wait for both processes
  await Promise.all([
    new Promise((resolve) => backendProcess.on('exit', resolve)),
    new Promise((resolve) => frontendProcess.on('exit', resolve))
  ]);
}

// Start the application
startDevelopmentServers().catch((error) => {
  console.error('Failed to start servers:', error);
  process.exit(1);
});