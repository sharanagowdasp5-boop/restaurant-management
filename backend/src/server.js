import { createServer } from 'node:http';

let httpServer;
let socketServer;
let shutdownPromise;
let disconnectDatabase;

async function closeHttpServer() {
  if (!httpServer?.listening) return;
  await new Promise((resolve, reject) => {
    httpServer.close((error) => (error ? reject(error) : resolve()));
  });
}

function shutdown(signal) {
  if (shutdownPromise) return shutdownPromise;
  console.info(`Received ${signal}; shutting down DineFlow API`);

  shutdownPromise = (async () => {
    const forceCloseTimer = setTimeout(() => {
      httpServer?.closeAllConnections();
    }, 10000);
    forceCloseTimer.unref();

    try {
      if (socketServer) {
        await new Promise((resolve) => socketServer.close(resolve));
      } else {
        await closeHttpServer();
      }
      await disconnectDatabase();
      console.info('DineFlow API shut down cleanly');
    } catch (error) {
      console.error('Error during DineFlow API shutdown:', error instanceof Error ? error.message : String(error));
      process.exitCode = 1;
    } finally {
      clearTimeout(forceCloseTimer);
    }
  })();

  return shutdownPromise;
}

try {
  const { config } = await import('./config.js');
  const { app } = await import('./app.js');
  const database = await import('./db.js');
  const { attachSocketServer } = await import('./socket.js');
  disconnectDatabase = database.disconnectDatabase;

  await database.connectDatabase();

  httpServer = createServer(app);
  httpServer.headersTimeout = 10000;
  httpServer.requestTimeout = 30000;
  httpServer.keepAliveTimeout = 5000;
  httpServer.maxHeadersCount = 100;
  socketServer = attachSocketServer(httpServer);

  await new Promise((resolve, reject) => {
    const onError = (error) => {
      httpServer.removeListener('listening', onListening);
      reject(error);
    };
    const onListening = () => {
      httpServer.removeListener('error', onError);
      resolve();
    };
    httpServer.once('error', onError);
    httpServer.once('listening', onListening);
    httpServer.listen(config.port);
  });

  httpServer.on('error', (error) => {
    console.error('DineFlow HTTP server error:', error.message);
    void shutdown('server error');
  });
  process.once('SIGINT', () => { void shutdown('SIGINT'); });
  process.once('SIGTERM', () => { void shutdown('SIGTERM'); });
  console.info(`DineFlow API listening on port ${config.port}`);
} catch (error) {
  console.error('Unable to start DineFlow API:', error instanceof Error ? error.message : String(error));
  try {
    if (socketServer) await new Promise((resolve) => socketServer.close(resolve));
    else await closeHttpServer();
    if (disconnectDatabase) await disconnectDatabase();
  } catch (cleanupError) {
    console.error('Unable to clean up after startup failure:', cleanupError instanceof Error ? cleanupError.message : String(cleanupError));
  }
  process.exitCode = 1;
}
