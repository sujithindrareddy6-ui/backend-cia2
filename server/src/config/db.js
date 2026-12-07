const mongoose = require('mongoose');

let usingMemoryStore = false;

/**
 * Return true when the server is running on the built-in in-memory store
 * (i.e., no MONGODB_URI configured or USE_MEMORY_DB=true).
 */
function isMemoryStore() {
  return usingMemoryStore;
}

/**
 * Connect to MongoDB when MONGODB_URI is provided (and USE_MEMORY_DB is not true).
 * Otherwise, activate the built-in in-memory store so the server runs cleanly
 * without requiring an external MongoDB instance.
 */
async function connectDB() {
  const forceMemory = String(process.env.USE_MEMORY_DB).toLowerCase() === 'true';
  const uri = (process.env.MONGODB_URI || '').trim();

  if (forceMemory || !uri) {
    usingMemoryStore = true;
    const info = {
      uri: null,
      isMemory: true,
      host: 'in-memory',
      name: 'learning_resource_checker',
    };

    if (process.env.NODE_ENV !== 'test') {
      console.log('[DB] Running with built-in in-memory store (no MongoDB required).');
    }

    return info;
  }

  usingMemoryStore = false;
  mongoose.set('strictQuery', true);

  try {
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000,
    });
  } catch (err) {
    throw new Error(
      `Failed to connect to MongoDB at "${uri}": ${err.message}. ` +
        'Verify MONGODB_URI or remove it to run with the built-in in-memory store.'
    );
  }

  const info = {
    uri,
    isMemory: false,
    host: mongoose.connection.host,
    name: mongoose.connection.name,
  };

  if (process.env.NODE_ENV !== 'test') {
    console.log(`[DB] MongoDB connected (${info.host}/${info.name})`);
  }

  return info;
}

/**
 * Gracefully close MongoDB connection (no-op in built-in in-memory mode).
 */
async function disconnectDB() {
  if (!usingMemoryStore && mongoose.connection.readyState !== 0) {
    await mongoose.connection.close();
  }
  usingMemoryStore = false;
}

module.exports = {
  connectDB,
  disconnectDB,
  isMemoryStore,
};
