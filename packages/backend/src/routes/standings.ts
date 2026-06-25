import { Router } from 'express';
import axios from 'axios';

const router = Router();

let cache: { data: unknown; expiresAt: number } | null = null;

router.get('/', async (_req, res) => {
  try {
    if (cache && Date.now() < cache.expiresAt) {
      return res.json(cache.data);
    }

    const { data } = await axios.get(
      'https://site.api.espn.com/apis/v2/sports/soccer/fifa.world/standings',
      { params: { season: 2026 }, timeout: 10000 }
    );

    cache = { data, expiresAt: Date.now() + 120_000 };
    return res.json(data);
  } catch (err) {
    console.error(err);
    res.status(502).json({ error: 'Failed to fetch standings' });
  }
});

export default router;
