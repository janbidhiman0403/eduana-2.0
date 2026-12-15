import crypto from 'crypto';
import type { Server as HttpServer } from 'http';
import { WebSocket, WebSocketServer } from 'ws';

export type MultiplayerMode = 'battle' | 'coop';

interface MultiplayerQuestion {
  id: string;
  domain: string;
  prompt: string;
  options: string[];
  correctAnswer: string;
  explanation: string;
}

interface RoomPlayer {
  clientId: string;
  name: string;
  score: number;
  answeredIndices: number[];
}

interface MultiplayerRoom {
  code: string;
  mode: MultiplayerMode;
  status: 'waiting' | 'active' | 'finished';
  hostClientId: string;
  players: Map<string, RoomPlayer>;
  sockets: Map<string, WebSocket>;
  questions: MultiplayerQuestion[];
  currentIndex: number;
  coopSolvedIds: string[];
  createdAt: string;
}

const BATTLE_BANK: MultiplayerQuestion[] = [
  {
    id: 'mp_b1',
    domain: 'Mathematics',
    prompt: 'What is the value of 14 × 15 − 10?',
    options: ['200', '210', '190', '220'],
    correctAnswer: '200',
    explanation: '14 × 15 = 210, minus 10 equals 200.',
  },
  {
    id: 'mp_b2',
    domain: 'Science',
    prompt: 'Which organelle produces ATP energy inside eukaryotic cells?',
    options: ['Mitochondria', 'Golgi body', 'Ribosome', 'Vacuole'],
    correctAnswer: 'Mitochondria',
    explanation: 'Mitochondria carry out aerobic respiration to generate ATP.',
  },
  {
    id: 'mp_b3',
    domain: 'Computer Science',
    prompt: 'What is the binary representation of decimal 19?',
    options: ['10011', '10101', '11001', '10001'],
    correctAnswer: '10011',
    explanation: '16 + 2 + 1 = 19, written as 10011 in binary.',
  },
  {
    id: 'mp_b4',
    domain: 'Logic',
    prompt: 'Next number in sequence 5, 11, 19, 29, 41, ?',
    options: ['55', '53', '57', '51'],
    correctAnswer: '55',
    explanation: 'Differences increase by 2 each step: +6, +8, +10, +12, +14 → 41 + 14 = 55.',
  },
];

const COOP_BANK: MultiplayerQuestion[] = [
  {
    id: 'mp_c1',
    domain: 'Math Module',
    prompt: 'Mission Calibration: Solve 3(x − 4) = 21 for x.',
    options: ['11', '7', '9', '13'],
    correctAnswer: '11',
    explanation: 'x − 4 = 7, so x = 11.',
  },
  {
    id: 'mp_c2',
    domain: 'Science Module',
    prompt: 'Life Support Check: Which gas makes up ~78% of Earth’s atmosphere?',
    options: ['Nitrogen', 'Oxygen', 'Carbon Dioxide', 'Argon'],
    correctAnswer: 'Nitrogen',
    explanation: 'Dry air is roughly 78% nitrogen and 21% oxygen.',
  },
  {
    id: 'mp_c3',
    domain: 'Coding Module',
    prompt: 'Navigation Patch: Which time complexity describes looking up a key in a Hash Map on average?',
    options: ['O(1)', 'O(n²)', 'O(n log n)', 'O(2^n)'],
    correctAnswer: 'O(1)',
    explanation: 'Hash maps achieve constant O(1) average lookup time.',
  },
];

const rooms = new Map<string, MultiplayerRoom>();

function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 5; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return rooms.has(code) ? generateRoomCode() : code;
}

function serializeRoom(room: MultiplayerRoom) {
  return {
    code: room.code,
    mode: room.mode,
    status: room.status,
    hostClientId: room.hostClientId,
    currentIndex: room.currentIndex,
    coopSolvedIds: room.coopSolvedIds,
    totalQuestions: room.questions.length,
    players: Array.from(room.players.values()),
    questions: room.questions.map((q) => ({
      id: q.id,
      domain: q.domain,
      prompt: q.prompt,
      options: q.options,
      ...(room.status === 'finished'
        ? { correctAnswer: q.correctAnswer, explanation: q.explanation }
        : {}),
    })),
  };
}

function broadcastRoom(room: MultiplayerRoom, extra?: Record<string, unknown>) {
  const payload = JSON.stringify({
    type: 'room_state',
    room: serializeRoom(room),
    ...extra,
  });
  for (const ws of room.sockets.values()) {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(payload);
    }
  }
}

export function getOpenMultiplayerRooms(mode?: MultiplayerMode) {
  return Array.from(rooms.values())
    .filter((r) => (!mode || r.mode === mode) && r.status === 'waiting')
    .map((r) => ({
      code: r.code,
      mode: r.mode,
      playerCount: r.players.size,
      hostName: r.players.get(r.hostClientId)?.name || 'Host',
      createdAt: r.createdAt,
    }))
    .slice(0, 10);
}

export function attachMultiplayerWs(httpServer: HttpServer): WebSocketServer {
  const wss = new WebSocketServer({ server: httpServer, path: '/ws/edugames' });

  wss.on('connection', (ws) => {
    const clientId = `cli_${crypto.randomUUID().slice(0, 8)}`;
    let activeRoomCode: string | null = null;

    ws.send(JSON.stringify({ type: 'connected', clientId }));

    ws.on('message', (raw) => {
      try {
        const msg = JSON.parse(raw.toString()) as {
          type?: string;
          mode?: MultiplayerMode;
          playerName?: string;
          code?: string;
          questionId?: string;
          answer?: string;
        };

        const playerName =
          typeof msg.playerName === 'string' && msg.playerName.trim()
            ? msg.playerName.trim().slice(0, 28)
            : 'Scholar';

        if (msg.type === 'create_room') {
          const mode: MultiplayerMode = msg.mode === 'coop' ? 'coop' : 'battle';
          const code = generateRoomCode();
          const questions = mode === 'coop' ? COOP_BANK : BATTLE_BANK;
          const room: MultiplayerRoom = {
            code,
            mode,
            status: 'waiting',
            hostClientId: clientId,
            players: new Map([
              [
                clientId,
                { clientId, name: playerName, score: 0, answeredIndices: [] },
              ],
            ]),
            sockets: new Map([[clientId, ws]]),
            questions,
            currentIndex: 0,
            coopSolvedIds: [],
            createdAt: new Date().toISOString(),
          };
          rooms.set(code, room);
          activeRoomCode = code;
          broadcastRoom(room);
          return;
        }

        if (msg.type === 'join_room') {
          const code = typeof msg.code === 'string' ? msg.code.trim().toUpperCase() : '';
          const room = rooms.get(code);
          if (!room) {
            ws.send(JSON.stringify({ type: 'error', message: 'Room code not found.' }));
            return;
          }
          if (!room.players.has(clientId)) {
            room.players.set(clientId, {
              clientId,
              name: playerName,
              score: 0,
              answeredIndices: [],
            });
          }
          room.sockets.set(clientId, ws);
          activeRoomCode = code;
          broadcastRoom(room);
          return;
        }

        if (msg.type === 'start_match') {
          const code = activeRoomCode || (typeof msg.code === 'string' ? msg.code.trim().toUpperCase() : '');
          const room = rooms.get(code);
          if (!room) return;
          if (room.hostClientId !== clientId) {
            ws.send(JSON.stringify({ type: 'error', message: 'Only the room host can start the match.' }));
            return;
          }
          room.status = 'active';
          room.currentIndex = 0;
          broadcastRoom(room);
          return;
        }

        if (msg.type === 'submit_answer') {
          const code = activeRoomCode || (typeof msg.code === 'string' ? msg.code.trim().toUpperCase() : '');
          const room = rooms.get(code);
          if (!room || room.status !== 'active') return;
          const player = room.players.get(clientId);
          if (!player) return;

          const qIdx = room.questions.findIndex((q) => q.id === msg.questionId);
          if (qIdx < 0) return;
          const qn = room.questions[qIdx];
          const isCorrect = msg.answer === qn.correctAnswer;

          if (room.mode === 'coop') {
            if (isCorrect && !room.coopSolvedIds.includes(qn.id)) {
              room.coopSolvedIds.push(qn.id);
              player.score += 1;
            }
            if (room.coopSolvedIds.length >= room.questions.length) {
              room.status = 'finished';
            }
            broadcastRoom(room, {
              lastFeedback: {
                clientId,
                playerName: player.name,
                questionId: qn.id,
                isCorrect,
              },
            });
            return;
          }

          // Battle mode: each player answers each question once
          if (!player.answeredIndices.includes(qIdx)) {
            player.answeredIndices.push(qIdx);
            if (isCorrect) {
              player.score += 1;
            }
          }

          const allAnsweredCurrent = Array.from(room.players.values()).every((p) =>
            p.answeredIndices.includes(room.currentIndex)
          );
          if (allAnsweredCurrent) {
            if (room.currentIndex + 1 >= room.questions.length) {
              room.status = 'finished';
            } else {
              room.currentIndex += 1;
            }
          }
          broadcastRoom(room, {
            lastFeedback: {
              clientId,
              playerName: player.name,
              questionId: qn.id,
              isCorrect,
            },
          });
        }
      } catch {
        // Ignore malformed socket payloads
      }
    });

    ws.on('close', () => {
      if (!activeRoomCode) return;
      const room = rooms.get(activeRoomCode);
      if (!room) return;
      room.sockets.delete(clientId);
      if (room.sockets.size === 0) {
        rooms.delete(activeRoomCode);
      } else {
        broadcastRoom(room);
      }
    });
  });

  return wss;
}
