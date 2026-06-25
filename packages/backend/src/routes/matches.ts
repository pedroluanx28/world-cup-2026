import { Router } from 'express';
import { fetchScoreboard, formatDate } from '../services/espn.js';

const router = Router();

router.get('/', async (req, res) => {
  try {
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const dateParam = req.query.date as string | undefined;

    if (dateParam) {
      const data = await fetchScoreboard(dateParam);
      return res.json(data);
    }

    const [todayData, yesterdayData, tomorrowData] = await Promise.all([
      fetchScoreboard(formatDate(today)),
      fetchScoreboard(formatDate(yesterday)),
      fetchScoreboard(formatDate(tomorrow)),
    ]);

    const todayEvents: unknown[] = todayData.events ?? [];
    const yesterdayEvents: unknown[] = yesterdayData.events ?? [];
    const tomorrowEvents: unknown[] = tomorrowData.events ?? [];

    const pastCutoff = Date.now() - 24 * 60 * 60 * 1000;
    const futureCutoff = Date.now() + 24 * 60 * 60 * 1000;

    const recentYesterday = (yesterdayEvents as Array<{ date: string }>)
      .filter((e) => new Date(e.date).getTime() >= pastCutoff);

    const upcomingTomorrow = (tomorrowEvents as Array<{ date: string }>)
      .filter((e) => new Date(e.date).getTime() <= futureCutoff);

    return res.json({
      events: [...recentYesterday, ...todayEvents, ...upcomingTomorrow],
    });
  } catch (err) {
    console.error(err);
    res.status(502).json({ error: 'Failed to fetch matches' });
  }
});

export default router;
