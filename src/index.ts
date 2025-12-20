import http from 'http';
import { handleApiRequest } from './lib/api.js';
import { createWebSocketServer, cleanup } from './lib/websocket.js';

const PORT = 8080;

const server = http.createServer(async (req, res) => {
  await handleApiRequest(req, res);
});

const wss = createWebSocketServer(server);

server.listen(PORT);

console.log(`server running on ws://localhost:${PORT}`);

process.on('SIGINT', () => {
  console.log('\nstopping server...');
  cleanup();
  server.close(() => {
    console.log('server closed');
    process.exit(0);
  });
});