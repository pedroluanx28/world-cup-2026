import express from 'express';
import cors from 'cors';
import matchesRouter from './routes/matches.js';
import bracketRouter from './routes/bracket.js';
import matchDetailRouter from './routes/matchDetail.js';
import standingsRouter from './routes/standings.js';
import groupMatchesRouter from './routes/groupMatches.js';

const app = express();
app.use(cors());
app.use(express.json());

app.use('/api/matches', matchesRouter);
app.use('/api/bracket', bracketRouter);
app.use('/api/match', matchDetailRouter);
app.use('/api/standings', standingsRouter);
app.use('/api/group-matches', groupMatchesRouter);
app.get('/health', (_req, res) => res.json({ ok: true }));

export default app;
