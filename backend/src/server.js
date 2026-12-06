import dns from 'node:dns';
import { createServer } from 'node:http';
import { app } from './app.js';
import { config } from './config.js';
import { connectDatabase } from './db.js';
import { attachSocketServer } from './socket.js';

dns.setDefaultResultOrder('ipv4first');
dns.setServers(config.dnsServers);

try {
  await connectDatabase();
  const server = createServer(app);
  attachSocketServer(server);
  server.listen(config.port, () => {
    console.info(`DineFlow API listening on port ${config.port}`);
  });
} catch (error) {
  console.error('Unable to start DineFlow API:', error.message);
  process.exitCode = 1;
}
