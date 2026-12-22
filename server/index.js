import express from 'express';
import http from 'http';
import path from 'path';
import fs from 'fs';
import cors from 'cors';
import { Server } from 'socket.io';
import { fileURLToPath } from 'url';
import {
  CATEGORIES,
  FEATURED_ARTISTS,
  buildGameDeck,
  getDailyChallenge,
  searchSongsLive,
  fetchSongsByArtist,
  checkSongGuess,
  getCacheStats,
  warmupPopularArtists,
} from './musicService.js';
import { RoomManager } from './roomManager.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = process.env.PORT || 3000;

const app = express();
app.use(cors());
app.use(express.json());

const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: '*' },
});

const roomManager = new RoomManager(io);

// --- REST API ---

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
    const { category, artists, customQueries, era, count, excludeIds } = req.body || {};
    const deck = await buildGameDeck({
      category: category || 'thai-modern',
      artists: Array.isArray(artists) ? artists : [],
      customQueries: Array.isArray(customQueries) ? customQueries : [],
      era: era || 'all',
      count: Math.max(3, Math.min(40, Number(count) || 10)),
      excludeIds: Array.isArray(excludeIds) ? excludeIds.slice(0, 1500) : [],
    });
    res.json(deck);
  } catch (err) {
    console.error('Error building deck:', err);
    res.status(500).json({ error: 'ไม่สามารถโหลดคลังเพลงได้ กรุณาลองใหม่' });
  }
});

app.get('/api/daily', async (_req, res) => {
  try {
    const daily = await getDailyChallenge();
    res.json(daily);
  } catch (err) {
    console.error('Error loading daily:', err);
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

// --- SOCKET.IO MULTIPLAYER ---

io.on('connection', (socket) => {
  socket.on('room:create', (payload, cb) => {
    const room = roomManager.createRoom(socket, payload || {});
    if (typeof cb === 'function') cb({ ok: true, code: room.code });
  });

  socket.on('room:join', (payload, cb) => {
    const result = roomManager.joinRoom(socket, payload || {});
    if (typeof cb === 'function') {
      if (result.error) cb({ ok: false, error: result.error });
      else cb({ ok: true, code: result.room.code });
    }
  });

  socket.on('room:leave', () => {
    roomManager.leaveRoom(socket);
  });

  socket.on('room:updateSettings', (settings) => {
    roomManager.updateSettings(socket, settings || {});
  });

  socket.on('room:start', () => {
    roomManager.startGame(socket);
  });

  socket.on('room:guess', (payload) => {
    roomManager.submitGuess(socket, payload || {});
  });

  socket.on('room:skip', () => {
    roomManager.voteSkip(socket);
  });

  socket.on('room:backToLobby', () => {
    roomManager.backToLobby(socket);
  });

  socket.on('room:chat', (payload) => {
    roomManager.sendChat(socket, payload || {});
  });

  socket.on('disconnect', () => {
    roomManager.leaveRoom(socket);
  });
});

// --- SERVE FRONTEND IN PRODUCTION ---
const distDir = path.join(__dirname, '..', 'dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

server.listen(PORT, '0.0.0.0', () => {
  console.log(`🎧 ซอง-อะไร? (Song Arai) server running at http://localhost:${PORT}`);
  warmupPopularArtists().catch(() => {});
});
