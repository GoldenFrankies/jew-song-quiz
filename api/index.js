import express from 'express';
import cors from 'cors';
import {
  CATEGORIES,
  FEATURED_ARTISTS,
  buildGameDeck,
  getDailyChallenge,
  searchSongsLive,
  fetchSongsByArtist,
  checkSongGuess,
  getCacheStats,
} from '../server/musicService.js';

const app = express();
app.use(cors());
app.use(express.json());

app.get('/api/meta', (_req, res) => {
  res.json({
    categories: Object.values(CATEGORIES).map((c) => ({
      id: c.id,
      name: c.name,
      subtitle: c.subtitle,
      badge: c.badge,
      color: c.color,
      artistCount: c.artists.length,
    })),
    featuredArtists: FEATURED_ARTISTS,
    stats: getCacheStats(),
  });
});

app.post('/api/deck', async (req, res) => {
  try {
    const { category, artists, customQueries, era, count } = req.body || {};
    const deck = await buildGameDeck({
      category: category || 'mega-hits',
      artists: Array.isArray(artists) ? artists : [],
      customQueries: Array.isArray(customQueries) ? customQueries : [],
      era: era || 'all',
      count: Math.max(3, Math.min(40, Number(count) || 10)),
    });
    res.json(deck);
  } catch {
    res.status(500).json({ error: 'ไม่สามารถโหลดคลังเพลงได้ กรุณาลองใหม่' });
  }
});

app.get('/api/daily', async (_req, res) => {
  try {
    const daily = await getDailyChallenge();
    res.json(daily);
  } catch {
    res.status(500).json({ error: 'โหลดเพลงประจำวันไม่สำเร็จ' });
  }
});

app.get('/api/search', async (req, res) => {
  try {
    const q = String(req.query.q || '');
    const results = await searchSongsLive(q, 12);
    res.json({
      results: results.map((s) => ({
        id: s.id,
        title: s.title,
        cleanTitle: s.cleanTitle,
        artist: s.artist,
        releaseYear: s.releaseYear,
      })),
    });
  } catch {
    res.json({ results: [] });
  }
});

app.get('/api/artist-preview', async (req, res) => {
  try {
    const name = String(req.query.name || '').trim();
    if (!name) return res.json({ count: 0, sample: [] });
    const songs = await fetchSongsByArtist(name, 30);
    res.json({
      artist: name,
      count: songs.length,
      sample: songs.slice(0, 5).map((s) => ({ title: s.title, artist: s.artist, artworkUrl: s.artworkUrl })),
    });
  } catch {
    res.json({ count: 0, sample: [] });
  }
});

app.post('/api/check-guess', (req, res) => {
  const { guessText, targetSong, selectedSongId } = req.body || {};
  if (!targetSong) return res.json({ correct: false, matchType: 'none' });
  res.json(checkSongGuess(guessText, targetSong, selectedSongId));
});

export default app;
