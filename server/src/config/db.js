const mongoose = require('mongoose');
const env = require('./env');

let memoryServer = null;

async function connectDB() {
  let uri = env.MONGODB_URI;

  if (env.USE_MEMORY_DB) {
    if (env.NODE_ENV === 'production') {
      throw new Error('Refusing to start in-memory MongoDB in production mode.');
    }
    const { MongoMemoryServer } = require('mongodb-memory-server');
    memoryServer = await MongoMemoryServer.create();
    uri = memoryServer.getUri();
    console.log('[db] Started opt-in in-memory MongoDB instance (non-production)');
  } else {
    if (!uri) {
      throw new Error('MONGODB_URI is required when USE_MEMORY_DB is not enabled.');
    }
  }

  await mongoose.connect(uri, {
    autoIndex: true,
  });

  if (!env.USE_MEMORY_DB) {
    console.log('[db] Connected to MongoDB');
  }

  return { isMemory: Boolean(env.USE_MEMORY_DB) };
}

async function disconnectDB() {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}

module.exports = { connectDB, disconnectDB };
