const mongoose = require('mongoose');

const DEFAULT_MONGODB_URI = 'mongodb://127.0.0.1:27017/learning_resource_checker';
let memoryServer = null;

/**
 * Connect cleanly to MongoDB using MONGODB_URI (or ephemeral in-memory MongoDB
 * when USE_MEMORY_DB=true). Logs connection status and fails fast if unreachable.
 */
async function connectDB() {
  const useMemory = String(process.env.USE_MEMORY_DB).toLowerCase() === 'true';
  let uri = process.env.MONGODB_URI || DEFAULT_MONGODB_URI;

  if (useMemory) {
    const { MongoMemoryServer } = require('mongodb-memory-server');
    memoryServer = await MongoMemoryServer.create({
      instance: {
        dbName: 'learning_resource_checker',
      },
    });
    uri = memoryServer.getUri();
  }

  mongoose.set('strictQuery', true);

  try {
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000,
    });
  } catch (err) {
    throw new Error(
      `Failed to connect to MongoDB at "${useMemory ? 'in-memory' : uri}": ${err.message}. ` +
        'Ensure MongoDB is running or configure MONGODB_URI in server/.env (or run with USE_MEMORY_DB=true).'
    );
  }

  const info = {
    uri,
    isMemory: useMemory,
    host: mongoose.connection.host,
    name: mongoose.connection.name,
  };

  if (process.env.NODE_ENV !== 'test') {
    console.log(
      `[DB] MongoDB connected (${info.isMemory ? 'in-memory' : `${info.host}/${info.name}`})`
    );
  }

  return info;
}

/**
 * Gracefully close MongoDB connection and stop any in-memory server.
 */
async function disconnectDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.close();
  }
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}

module.exports = {
  connectDB,
  disconnectDB,
  DEFAULT_MONGODB_URI,
};

