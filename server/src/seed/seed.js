const { connectDB, disconnectDB } = require('../config/db');
const { seedDemoData } = require('./seedData');

async function run() {
  try {
    await connectDB();
    await seedDemoData();
    await disconnectDB();
    process.exit(0);
  } catch (err) {
    console.error('[seed] Error:', err.message);
    process.exit(1);
  }
}

run();
