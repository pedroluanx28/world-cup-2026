import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import path from 'path';
import matchesRouter from './routes/matches.js';
import bracketRouter from './routes/bracket.js';
import matchDetailRouter from './routes/matchDetail.js';
import standingsRouter from './routes/standings.js';
import groupMatchesRouter from './routes/groupMatches.js';
import { startLivePoller } from './services/livePoller.js';

const app = express();
const httpServer = createServer(app);

const io = new Server(httpServer, {
  cors: { origin: '*' },
});

app.use(cors());
app.use(express.json());

app.use('/api/matches', matchesRouter);
app.use('/api/bracket', bracketRouter);
app.use('/api/match', matchDetailRouter);
app.use('/api/standings', standingsRouter);
app.use('/api/group-matches', groupMatchesRouter);

app.get('/health', (_req, res) => res.json({ ok: true }));

// Serve frontend build in production
const frontendDist = path.join(__dirname, '../../frontend/dist');
app.use(express.static(frontendDist));
app.get('*', (_req, res) => res.sendFile(path.join(frontendDist, 'index.html')));

io.on('connection', (socket) => {
  console.log(`Client connected: ${socket.id}`);
});

const PORT = process.env.PORT ?? 3001;
httpServer.listen(PORT, () => {
  console.log(`Backend running on http://localhost:${PORT}`);
  startLivePoller(io);
});
