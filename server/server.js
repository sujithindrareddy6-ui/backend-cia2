require('dotenv').config();
const createApp = require('./src/app');
const { connectDB, disconnectDB } = require('./src/config/db');
const { seedIfEmpty } = require('./src/seed/seedData');

const PORT = Number.parseInt(process.env.PORT || '5000', 10);

async function startServer() {
  try {
    await connectDB();
    await seedIfEmpty();

    const app = createApp();
    const server = app.listen(PORT, () => {
      console.log(`[API] LearningResource Checker listening on http://localhost:${PORT}`);
    });

    const shutdown = async (signal) => {
      console.log(`\n[Server] Received ${signal}. Closing server and database connection...`);
      server.close(async () => {
        try {
          await disconnectDB();
          console.log('[DB] MongoDB disconnected.');
          process.exit(0);
        } catch (err) {
          console.error('[DB] Error disconnecting:', err);
          process.exit(1);
        }
      });
    };

    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));
  } catch (err) {
    console.error('[Server] Startup failed:', err.message);
    process.exit(1);
  }
}

startServer();

