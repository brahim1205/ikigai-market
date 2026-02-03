import axios from 'axios';

const API_URL = process.env.API_URL || 'http://localhost:5000';
const INTERVAL = 5 * 60 * 1000; // 5 minutes in milliseconds

async function keepAlive() {
  try {
    const response = await axios.get(`${API_URL}/api/v1/health`);
    console.log(`[${new Date().toISOString()}] Keep-alive ping successful: ${response.status}`);
  } catch (error) {
    console.error(
      `[${new Date().toISOString()}] Keep-alive ping failed:`,
      error instanceof Error ? error.message : String(error)
    );
  }
}

console.log('Starting keep-alive script...');
console.log(`Pinging ${API_URL}/api/v1/health every ${INTERVAL / 1000 / 60} minutes`);

// Initial ping
keepAlive();

// Set up interval
setInterval(keepAlive, INTERVAL);
