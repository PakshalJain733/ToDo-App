require('dns').setServers(['8.8.8.8', '1.1.1.1']);
const env = require('./config/env');
const { connectDB, disconnectDB } = require('./config/db');
const app = require('./app');
const { seedDemoData } = require('./seed/seedData');

async function start() {
  const { isMemory } = await connectDB();

  // When running with opt-in USE_MEMORY_DB=true in non-production, auto-seed demo users
  if (isMemory) {
    await seedDemoData({ quiet: true });
    console.log('[seed] Demo users loaded into in-memory MongoDB');
  }

  const server = app.listen(env.PORT, () => {
    console.log(`[server] Tempo API listening on http://localhost:${env.PORT} (${env.NODE_ENV})`);
  });

  const shutdown = async (signal) => {
    console.log(`[server] Received ${signal}, shutting down gracefully...`);
    server.close(async () => {
      await disconnectDB();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

start().catch((err) => {
  console.error('[server] Failed to start:', err.message);
  process.exit(1);
});
