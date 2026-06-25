import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import path from 'path';
import app from './app.js';
import { startLivePoller } from './services/livePoller.js';

const httpServer = createServer(app);

const io = new Server(httpServer, {
  cors: { origin: '*' },
});

io.on('connection', (socket) => {
  console.log(`Client connected: ${socket.id}`);
});

// Serve frontend build in production (when running as a standalone server)
const frontendDist = path.join(__dirname, '../../frontend/dist');
app.use(express.static(frontendDist));
app.get('*', (_req, res) => res.sendFile(path.join(frontendDist, 'index.html')));

const PORT = process.env.PORT ?? 3001;
httpServer.listen(PORT, () => {
  console.log(`Backend running on http://localhost:${PORT}`);
  startLivePoller(io);
});
