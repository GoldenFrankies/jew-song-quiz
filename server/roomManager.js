import { buildGameDeck, checkSongGuess } from './musicService.js';

const AVATARS = ['🎧', '🎤', '🎸', '🎹', '🥁', '🎷', '🎺', '🎻', '🔥', '⚡', '🌟', '👾'];

function generateRoomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 4; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

export class RoomManager {
  constructor(io) {
    this.io = io;
    this.rooms = new Map();
    this.socketToRoom = new Map();
  }

  createRoom(socket, { playerName, avatar }) {
    this.leaveRoom(socket);
    let code = generateRoomCode();
    while (this.rooms.has(code)) {
      code = generateRoomCode();
    }

    const player = {
      id: socket.id,
      name: (playerName || 'ผู้เล่น').trim().slice(0, 20) || 'ผู้เล่น',
      avatar: avatar || AVATARS[Math.floor(Math.random() * AVATARS.length)],
      score: 0,
      streak: 0,
      isHost: true,
      answeredThisRound: false,
      roundPoints: 0,
      answerTimeMs: null,
      skippedThisRound: false,
    };

    const room = {
      code,
      hostId: socket.id,
      status: 'lobby', // lobby | loading | playing | reveal | finished
      settings: {
        category: 'mega-hits',
        artists: [],
        era: 'all',
        rounds: 10,
        roundDurationSec: 25,
        accelerateOnFirstCorrect: true,
      },
      players: [player],
      songs: [],
      playedSongIds: new Set(),
      autocompletePool: [],
      currentRound: 0,
      roundStartedAt: null,
      roundEndsAt: null,
      firstCorrectPlayerId: null,
      timer: null,
      revealTimer: null,
    };

    this.rooms.set(code, room);
    this.socketToRoom.set(socket.id, code);
    socket.join(code);
    this.broadcastRoomState(room);
    return room;
  }

  joinRoom(socket, { roomCode, playerName, avatar }) {
    const code = (roomCode || '').trim().toUpperCase();
    const room = this.rooms.get(code);
    if (!room) {
      return { error: 'ไม่พบห้องนี้ กรุณาตรวจสอบรหัสห้องอีกครั้ง' };
    }
    if (room.players.length >= 8) {
      return { error: 'ห้องเต็มแล้ว (สูงสุด 8 คน)' };
    }
    if (room.status !== 'lobby') {
      return { error: 'ห้องนี้เริ่มเกมไปแล้ว รอจบเกมก่อนนะ' };
    }

    this.leaveRoom(socket);

    const player = {
      id: socket.id,
      name: (playerName || 'ผู้เล่น').trim().slice(0, 20) || 'ผู้เล่น',
      avatar: avatar || AVATARS[room.players.length % AVATARS.length],
      score: 0,
      streak: 0,
      isHost: false,
      answeredThisRound: false,
      roundPoints: 0,
      answerTimeMs: null,
      skippedThisRound: false,
    };

    room.players.push(player);
    this.socketToRoom.set(socket.id, code);
    socket.join(code);
    this.broadcastRoomState(room);
    this.io.to(code).emit('room:systemMessage', {
      text: `${player.avatar} ${player.name} เข้าห้องมาแล้ว!`,
      ts: Date.now(),
    });
    return { room };
  }

  leaveRoom(socket) {
    const code = this.socketToRoom.get(socket.id);
    if (!code) return;
    this.socketToRoom.delete(socket.id);
    socket.leave(code);

    const room = this.rooms.get(code);
    if (!room) return;

    const leaving = room.players.find((p) => p.id === socket.id);
    room.players = room.players.filter((p) => p.id !== socket.id);

    if (room.players.length === 0) {
      this.clearTimers(room);
      this.rooms.delete(code);
      return;
    }

    if (room.hostId === socket.id) {
      room.hostId = room.players[0].id;
      room.players[0].isHost = true;
    }

    if (leaving) {
      this.io.to(code).emit('room:systemMessage', {
        text: `${leaving.avatar} ${leaving.name} ออกจากห้อง`,
        ts: Date.now(),
      });
    }

    this.broadcastRoomState(room);

    // If playing and everyone remaining has answered/skipped, end round
    if (room.status === 'playing') {
      this.checkRoundCompletion(room);
    }
  }

  updateSettings(socket, newSettings) {
    const code = this.socketToRoom.get(socket.id);
    const room = this.rooms.get(code);
    if (!room || room.hostId !== socket.id || room.status !== 'lobby') return;

    room.settings = {
      ...room.settings,
      ...newSettings,
      rounds: Math.max(3, Math.min(20, Number(newSettings.rounds ?? room.settings.rounds) || 10)),
      roundDurationSec: Math.max(12, Math.min(30, Number(newSettings.roundDurationSec ?? room.settings.roundDurationSec) || 25)),
    };
    this.broadcastRoomState(room);
  }

  async startGame(socket) {
    const code = this.socketToRoom.get(socket.id);
    const room = this.rooms.get(code);
    if (!room || room.hostId !== socket.id) return;

    this.clearTimers(room);
    room.status = 'loading';
    this.broadcastRoomState(room);

    try {
      const deck = await buildGameDeck({
        category: room.settings.category,
        artists: room.settings.artists,
        era: room.settings.era,
        count: room.settings.rounds,
        excludeIds: Array.from(room.playedSongIds || []),
      });

      if (!deck.songs || deck.songs.length === 0) {
        room.status = 'lobby';
        this.broadcastRoomState(room);
        this.io.to(code).emit('room:error', { message: 'ไม่พบเพลงในหมวดหรือศิลปินที่เลือก ลองเปลี่ยนหมวดดูนะ' });
        return;
      }

      if (!room.playedSongIds) room.playedSongIds = new Set();
      if (deck.historyReset) room.playedSongIds.clear();
      for (const s of deck.songs) {
        room.playedSongIds.add(String(s.id));
      }

      room.songs = deck.songs;
      room.autocompletePool = deck.autocompletePool;
      room.currentRound = 0;
      for (const p of room.players) {
        p.score = 0;
        p.streak = 0;
        p.answeredThisRound = false;
        p.roundPoints = 0;
        p.answerTimeMs = null;
        p.skippedThisRound = false;
      }

      this.startRound(room);
    } catch (err) {
      room.status = 'lobby';
      this.broadcastRoomState(room);
      this.io.to(code).emit('room:error', { message: 'โหลดเพลงไม่สำเร็จ กรุณาลองใหม่' });
    }
  }

  startRound(room) {
    this.clearTimers(room);
    if (room.currentRound >= room.songs.length) {
      this.finishGame(room);
      return;
    }

    const song = room.songs[room.currentRound];
    const durationMs = room.settings.roundDurationSec * 1000;

    room.status = 'playing';
    room.roundStartedAt = Date.now();
    room.roundEndsAt = room.roundStartedAt + durationMs;
    room.firstCorrectPlayerId = null;

    for (const p of room.players) {
      p.answeredThisRound = false;
      p.roundPoints = 0;
      p.answerTimeMs = null;
      p.skippedThisRound = false;
    }

    this.broadcastRoomState(room);
    this.io.to(room.code).emit('room:roundStart', {
      roundIndex: room.currentRound,
      totalRounds: room.songs.length,
      previewUrl: song.previewUrl,
      durationSec: room.settings.roundDurationSec,
      roundEndsAt: room.roundEndsAt,
      autocompletePool: room.autocompletePool,
    });

    room.timer = setTimeout(() => {
      this.revealRound(room);
    }, durationMs);
  }

  submitGuess(socket, { guessText, selectedSongId }) {
    const code = this.socketToRoom.get(socket.id);
    const room = this.rooms.get(code);
    if (!room || room.status !== 'playing') return;

    const player = room.players.find((p) => p.id === socket.id);
    if (!player || player.answeredThisRound) return;

    const song = room.songs[room.currentRound];
    const result = checkSongGuess(guessText, song, selectedSongId);

    if (result.correct) {
      const now = Date.now();
      const elapsedMs = Math.max(200, now - room.roundStartedAt);
      const totalMs = room.settings.roundDurationSec * 1000;
      const speedRatio = Math.max(0, 1 - elapsedMs / totalMs);
      const isFirst = !room.firstCorrectPlayerId;
      // เต็ม 10 คะแนนต่อข้อ (ยิ่งตอบไว + ตอบถูกคนแรก ยิ่งได้ใกล้เต็ม 10)
      const basePoints = Math.round(2 + speedRatio * 7); // 2..9
      const firstBonus = isFirst ? 1 : 0;
      const earned = Math.max(1, Math.min(10, basePoints + firstBonus));

      player.answeredThisRound = true;
      player.answerTimeMs = elapsedMs;
      player.roundPoints = earned;
      player.score += earned;
      player.streak += 1;

      if (isFirst) {
        room.firstCorrectPlayerId = player.id;
      }

      socket.emit('room:guessResult', {
        correct: true,
        points: earned,
        isFirst,
        elapsedSec: +(elapsedMs / 1000).toFixed(1),
      });

      this.io.to(room.code).emit('room:playerAnswered', {
        playerId: player.id,
        playerName: player.name,
        avatar: player.avatar,
        isFirst,
        elapsedSec: +(elapsedMs / 1000).toFixed(1),
        points: earned,
      });

      // Accelerate timer to 6 seconds when first player answers correctly (if > 6s left)
      if (isFirst && room.settings.accelerateOnFirstCorrect && room.players.length > 1) {
        const remaining = room.roundEndsAt - now;
        const accelMs = 6000;
        if (remaining > accelMs) {
          clearTimeout(room.timer);
          room.roundEndsAt = now + accelMs;
          this.io.to(room.code).emit('room:timerAccelerated', {
            roundEndsAt: room.roundEndsAt,
            secondsLeft: 6,
            triggeredBy: player.name,
          });
          room.timer = setTimeout(() => {
            this.revealRound(room);
          }, accelMs);
        }
      }

      this.broadcastRoomState(room);
      this.checkRoundCompletion(room);
    } else {
      socket.emit('room:guessResult', {
        correct: false,
        matchType: result.matchType, // 'artist_only' | 'none'
      });
    }
  }

  voteSkip(socket) {
    const code = this.socketToRoom.get(socket.id);
    const room = this.rooms.get(code);
    if (!room || room.status !== 'playing') return;

    const player = room.players.find((p) => p.id === socket.id);
    if (!player || player.answeredThisRound || player.skippedThisRound) return;

    player.skippedThisRound = true;
    this.broadcastRoomState(room);
    this.checkRoundCompletion(room);
  }

  checkRoundCompletion(room) {
    const allDone = room.players.every((p) => p.answeredThisRound || p.skippedThisRound);
    if (allDone) {
      this.revealRound(room);
    }
  }

  revealRound(room) {
    this.clearTimers(room);
    if (room.status !== 'playing') return;

    const song = room.songs[room.currentRound];
    room.status = 'reveal';

    for (const p of room.players) {
      if (!p.answeredThisRound) {
        p.streak = 0;
      }
    }

    const sortedPlayers = [...room.players].sort((a, b) => b.score - a.score);

    this.broadcastRoomState(room);
    this.io.to(room.code).emit('room:roundReveal', {
      roundIndex: room.currentRound,
      totalRounds: room.songs.length,
      song,
      leaderboard: sortedPlayers,
      nextRoundInSec: 6,
    });

    room.revealTimer = setTimeout(() => {
      room.currentRound += 1;
      if (room.currentRound >= room.songs.length) {
        this.finishGame(room);
      } else {
        this.startRound(room);
      }
    }, 6000);
  }

  finishGame(room) {
    this.clearTimers(room);
    room.status = 'finished';
    const sortedPlayers = [...room.players].sort((a, b) => b.score - a.score);
    this.broadcastRoomState(room);
    this.io.to(room.code).emit('room:gameFinished', {
      leaderboard: sortedPlayers,
      songs: room.songs,
    });
  }

  backToLobby(socket) {
    const code = this.socketToRoom.get(socket.id);
    const room = this.rooms.get(code);
    if (!room || room.hostId !== socket.id) return;

    this.clearTimers(room);
    room.status = 'lobby';
    for (const p of room.players) {
      p.score = 0;
      p.streak = 0;
      p.answeredThisRound = false;
      p.roundPoints = 0;
      p.skippedThisRound = false;
    }
    this.broadcastRoomState(room);
  }

  sendChat(socket, { text }) {
    const code = this.socketToRoom.get(socket.id);
    const room = this.rooms.get(code);
    if (!room) return;
    const player = room.players.find((p) => p.id === socket.id);
    if (!player) return;
    const clean = (text || '').trim().slice(0, 120);
    if (!clean) return;

    this.io.to(code).emit('room:chat', {
      playerId: player.id,
      playerName: player.name,
      avatar: player.avatar,
      text: clean,
      ts: Date.now(),
    });
  }

  clearTimers(room) {
    if (room.timer) {
      clearTimeout(room.timer);
      room.timer = null;
    }
    if (room.revealTimer) {
      clearTimeout(room.revealTimer);
      room.revealTimer = null;
    }
  }

  broadcastRoomState(room) {
    this.io.to(room.code).emit('room:state', {
      code: room.code,
      hostId: room.hostId,
      status: room.status,
      settings: room.settings,
      currentRound: room.currentRound,
      totalRounds: room.songs.length || room.settings.rounds,
      roundEndsAt: room.roundEndsAt,
      players: room.players.map((p) => ({
        id: p.id,
        name: p.name,
        avatar: p.avatar,
        score: p.score,
        streak: p.streak,
        isHost: p.isHost,
        answeredThisRound: p.answeredThisRound,
        roundPoints: p.roundPoints,
        skippedThisRound: p.skippedThisRound,
      })),
    });
  }
}
