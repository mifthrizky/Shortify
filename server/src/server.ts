import { createApp } from './app.js';
import { closeDb } from './config/db.js';
import { env } from './config/env.js';
import { logger } from './lib/logger.js';

const app = createApp();

const server = app.listen(env.PORT, () => {
  logger.info({ port: env.PORT, env: env.NODE_ENV }, 'Shortify server started');
});

let isShuttingDown = false;

async function shutdown(signal: string): Promise<void> {
  if (isShuttingDown) return;
  isShuttingDown = true;

  logger.info({ signal }, 'Graceful shutdown initiated');
  server.close(async (err) => {
    if (err) {
      logger.error({ err }, 'Error while closing HTTP server');
    }
    try {
      await closeDb();
      logger.info('Database connection pool closed');
      process.exit(err ? 1 : 0);
    } catch (dbErr) {
      logger.error({ err: dbErr }, 'Error while closing database pool');
      process.exit(1);
    }
  });

  // Force exit if shutdown stalls
  setTimeout(() => {
    logger.error('Graceful shutdown timed out, forcing exit');
    process.exit(1);
  }, 10_000).unref();
}

process.on('SIGTERM', () => void shutdown('SIGTERM'));
process.on('SIGINT', () => void shutdown('SIGINT'));
