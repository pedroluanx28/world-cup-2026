import { Router } from 'express';
import { fetchScoreboard, formatDate } from '../services/espn.js';

const router = Router();

// Knockout stage starts ~July 4, 2026 (day 24 of the tournament)
const KNOCKOUT_START = new Date('2026-07-04T00:00:00Z');

router.get('/', async (req, res) => {
  try {
    const today = new Date();
    const isKnockout = today >= KNOCKOUT_START;

    if (!isKnockout) {
      return res.json({ phase: 'group', rounds: [] });
    }

    // When knockout starts, fetch today's and upcoming matches
    const data = await fetchScoreboard(formatDate(today));
    return res.json({ phase: 'knockout', events: data.events ?? [] });
  } catch (err) {
    console.error(err);
    res.status(502).json({ error: 'Failed to fetch bracket' });
  }
});

export default router;
