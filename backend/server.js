import app from './app.js';
import env from './config/env.js';
import { connectDatabase } from './config/db.js';

const startServer = async () => {
  await connectDatabase();

  const server = app.listen(env.port, () => {
    console.log(
      `[CLARIVO] Server running in ${env.nodeEnv} mode on http://localhost:${env.port}`
    );
  });

  const shutdown = (signal) => {
    console.log(`\n[CLARIVO] ${signal} received. Shutting down gracefully...`);
    server.close(() => {
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
};

startServer();
