import 'dotenv/config';

import app from './src/app.js';
import {
  connectDatabase,
  disconnectDatabase,
} from './src/config/database.js';

const PORT = Number(process.env.PORT) || 5000;
const NODE_ENV = process.env.NODE_ENV || 'development';

let server;
let isShuttingDown = false;

async function startServer() {
  try {
    // 1. Connect to database
    await connectDatabase();

    console.log('Database connected successfully.');

    // 2. Start HTTP server
    server = app.listen(PORT, () => {
      console.log('-----------------------------------');
      console.log('EduBot AI Server Started');
      console.log(`Environment: ${NODE_ENV}`);
      console.log(`Port: ${PORT}`);
      console.log(`URL: http://localhost:${PORT}`);
      console.log('-----------------------------------');
    });

    // 3. Handle server errors
    server.on('error', (error) => {
      console.error('Server error:', error);

      if (error.code === 'EADDRINUSE') {
        console.error(`Port ${PORT} is already in use.`);
      }

      process.exitCode = 1;
    });

    // 4. Handle graceful shutdown
    const shutdown = async (signal) => {
      if (isShuttingDown) return;

      isShuttingDown = true;

      console.log(`\n${signal} received. Shutting down gracefully.`);

      // Prevent indefinite shutdown
      const forceShutdown = setTimeout(() => {
        console.error('Forced shutdown: timeout exceeded.');
        process.exit(1);
      }, 10000);

      forceShutdown.unref();

      try {
        // Stop accepting new connections
        if (server) {
          await new Promise((resolve, reject) => {
            server.close((error) => {
              if (error) reject(error);
              else resolve();
            });
          });
        }

        // Disconnect database
        await disconnectDatabase();

        console.log('Database disconnected successfully.');
        console.log('Server shut down successfully.');

        clearTimeout(forceShutdown);
        process.exitCode = 0;
      } catch (error) {
        console.error('Error during shutdown:', error);
        process.exitCode = 1;
      }
    };

    // 5. Register process signals
    process.once('SIGINT', () => shutdown('SIGINT'));
    process.once('SIGTERM', () => shutdown('SIGTERM'));

    // 6. Handle unexpected errors
    process.on('unhandledRejection', (reason) => {
      console.error('Unhandled Promise Rejection:', reason);
      shutdown('UNHANDLED_REJECTION');
    });

    process.on('uncaughtException', (error) => {
      console.error('Uncaught Exception:', error);
      shutdown('UNCAUGHT_EXCEPTION');
    });

  } catch (error) {
    console.error('Unable to start EduBot AI server:', error);
    process.exit(1);
  }
}

startServer();