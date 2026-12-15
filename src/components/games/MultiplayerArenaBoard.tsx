import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Coins,
  Copy,
  HelpCircle,
  Play,
  RefreshCw,
  Swords,
  Users,
} from 'lucide-react';
import { api } from '../../api/client';
import type { EduGameSessionStart } from '../../types';

interface MultiplayerArenaBoardProps {
  session: EduGameSessionStart;
  coinsBalance: number;
  defaultPlayerName?: string;
  onUnlockHint: (roundId: string) => Promise<string | null>;
  onSubmit: (answers: Record<string, unknown>) => Promise<void>;
  submitting: boolean;
  onExit: () => void;
}

interface RoomPlayer {
  clientId: string;
  name: string;
  score: number;
  answeredIndices: number[];
}

interface RoomQuestion {
  id: string;
  domain: string;
  prompt: string;
  options: string[];
  correctAnswer?: string;
  explanation?: string;
}

interface RoomState {
  code: string;
  mode: 'battle' | 'coop';
  status: 'waiting' | 'active' | 'finished';
  hostClientId: string;
  currentIndex: number;
  coopSolvedIds: string[];
  totalQuestions: number;
  players: RoomPlayer[];
  questions: RoomQuestion[];
}

interface OpenRoomSummary {
  code: string;
  mode: 'battle' | 'coop';
  playerCount: number;
  hostName: string;
  createdAt: string;
}

export function MultiplayerArenaBoard({
  session,
  coinsBalance,
  defaultPlayerName,
  onUnlockHint,
  onSubmit,
  submitting,
  onExit,
}: MultiplayerArenaBoardProps) {
  const round = session.rounds[0];
  const mode: 'battle' | 'coop' = round?.config?.mode === 'coop' ? 'coop' : 'battle';

  const wsRef = useRef<WebSocket | null>(null);
  const [wsStatus, setWsStatus] = useState<'connecting' | 'open' | 'closed'>('connecting');
  const [clientId, setClientId] = useState('');
  const [room, setRoom] = useState<RoomState | null>(null);
  const [playerName, setPlayerName] = useState(defaultPlayerName || 'Scholar');
  const [joinCode, setJoinCode] = useState('');
  const [openRooms, setOpenRooms] = useState<OpenRoomSummary[]>([]);
  const [loadingRooms, setLoadingRooms] = useState(false);
  const [wsError, setWsError] = useState('');
  const [copiedCode, setCopiedCode] = useState(false);
  const [lastFeedback, setLastFeedback] = useState<{
    playerName: string;
    isCorrect: boolean;
  } | null>(null);

  const [hintText, setHintText] = useState('');
  const [hintLoading, setHintLoading] = useState(false);

  const loadOpenRooms = useCallback(async () => {
    setLoadingRooms(true);
    try {
      const res = await api.get<{ rooms: OpenRoomSummary[] }>(
        `/api/edugames/rooms?mode=${mode}`
      );
      setOpenRooms(res.rooms);
    } catch {
      // ignore fetch error during offline/reconnect
    } finally {
      setLoadingRooms(false);
    }
  }, [mode]);

  useEffect(() => {
    void loadOpenRooms();
  }, [loadOpenRooms]);

  useEffect(() => {
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const ws = new WebSocket(`${proto}//${window.location.host}/ws/edugames`);
    wsRef.current = ws;
    setWsStatus('connecting');

    ws.onopen = () => {
      setWsStatus('open');
      setWsError('');
    };
    ws.onclose = () => {
      setWsStatus('closed');
    };
    ws.onerror = () => {
      setWsError('Live WebSocket connection interrupted. Please reload or try again.');
    };
    ws.onmessage = (evt) => {
      try {
        const msg = JSON.parse(String(evt.data)) as {
          type?: string;
          clientId?: string;
          room?: RoomState;
          message?: string;
          lastFeedback?: { playerName: string; isCorrect: boolean };
        };
        if (msg.type === 'connected' && msg.clientId) {
          setClientId(msg.clientId);
        } else if (msg.type === 'room_state' && msg.room) {
          setRoom(msg.room);
          setWsError('');
          if (msg.lastFeedback) {
            setLastFeedback(msg.lastFeedback);
          }
        } else if (msg.type === 'error' && msg.message) {
          setWsError(msg.message);
        }
      } catch {
        // ignore invalid frames
      }
    };

    return () => {
      ws.close();
      wsRef.current = null;
    };
  }, []);

  if (!round) return null;

  function sendWs(payload: Record<string, unknown>) {
    const ws = wsRef.current;
    if (!ws || ws.readyState !== WebSocket.OPEN) {
      setWsError('Waiting for live server connection...');
      return;
    }
    ws.send(JSON.stringify(payload));
  }

  function handleCreateRoom() {
    setWsError('');
    sendWs({
      type: 'create_room',
      mode,
      playerName: playerName.trim() || 'Scholar',
    });
  }

  function handleJoinRoom(codeToJoin?: string) {
    const code = (codeToJoin || joinCode).trim().toUpperCase();
    if (!code) {
      setWsError('Enter a 5-character room code.');
      return;
    }
    setWsError('');
    sendWs({
      type: 'join_room',
      code,
      playerName: playerName.trim() || 'Scholar',
    });
  }

  function handleCopyCode() {
    if (!room) return;
    navigator.clipboard
      ?.writeText(room.code)
      .then(() => {
        setCopiedCode(true);
        setTimeout(() => setCopiedCode(false), 1800);
      })
      .catch(() => {});
  }

  async function handleHintClick() {
    if (hintText || hintLoading) return;
    setHintLoading(true);
    try {
      const h = await onUnlockHint(round.id);
      if (h) setHintText(h);
    } catch (err) {
      setWsError(err instanceof Error ? err.message : 'Unable to unlock hint.');
    } finally {
      setHintLoading(false);
    }
  }

  const me = room?.players.find((p) => p.clientId === clientId) || null;
  const isHost = room ? room.hostClientId === clientId : false;

  return (
    <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
      <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onExit}
            className="p-2 -ml-2 rounded-lg text-slate-600 hover:bg-slate-100 cursor-pointer"
            aria-label="Back to games library"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <p className="text-xs text-slate-500">
              {session.game.category} · Live WebSocket{' '}
              {mode === 'battle' ? '2-Player Duel' : 'Co-op Mission'}
            </p>
            <h2 className="text-base font-semibold text-slate-900">{session.game.title}</h2>
          </div>
        </div>

        <div className="flex items-center gap-3 text-xs tabular-nums">
          <span
            className={`px-2.5 py-1 rounded-lg border font-medium ${
              wsStatus === 'open'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-slate-100 border-slate-200 text-slate-600'
            }`}
          >
            {wsStatus === 'open' ? 'Socket connected' : 'Connecting...'}
          </span>
          <span className="inline-flex items-center gap-1 text-amber-800 font-medium">
            <Coins className="w-3.5 h-3.5 text-amber-600" />
            {coinsBalance} coins
          </span>
          <button
            type="button"
            onClick={handleHintClick}
            disabled={hintLoading || Boolean(hintText)}
            className="px-3 py-1.5 font-medium text-amber-900 bg-amber-50 border border-amber-200 hover:bg-amber-100 disabled:opacity-60 rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
          >
            <HelpCircle className="w-3.5 h-3.5 text-amber-700" />
            {hintText ? 'Hint unlocked' : hintLoading ? 'Unlocking...' : 'Hint (10 coins)'}
          </button>
        </div>
      </div>

      <div className="p-6 space-y-5">
        {wsError && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700">
            {wsError}
          </div>
        )}
        {hintText && (
          <div className="p-4 bg-amber-50/70 border border-amber-200 rounded-xl text-xs text-amber-950">
            <span className="font-semibold">Hint: </span>
            {hintText}
          </div>
        )}

        {/* LOBBY VIEW */}
        {!room && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-7 p-5 bg-slate-50 border border-slate-200 rounded-xl space-y-4">
              <div className="flex items-center gap-2 text-slate-900 font-semibold text-sm">
                {mode === 'battle' ? (
                  <Swords className="w-4 h-4 text-blue-700" />
                ) : (
                  <Users className="w-4 h-4 text-blue-700" />
                )}
                <span>
                  {mode === 'battle' ? 'Create or Join a Live Duel' : 'Create or Join a Team Room'}
                </span>
              </div>
              <p className="text-xs text-slate-600">{round.prompt}</p>

              <div className="space-y-1.5">
                <label htmlFor="mp-name" className="block text-xs font-medium text-slate-700">
                  Display name
                </label>
                <input
                  id="mp-name"
                  type="text"
                  maxLength={28}
                  value={playerName}
                  onChange={(e) => setPlayerName(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
                />
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={handleCreateRoom}
                  disabled={wsStatus !== 'open'}
                  className="px-4 py-2.5 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-50 rounded-lg inline-flex items-center gap-2 cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5" />
                  Create Live Room
                </button>

                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    maxLength={5}
                    value={joinCode}
                    onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                    placeholder="ROOM CODE"
                    className="w-32 px-3 py-2 text-xs font-mono uppercase bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
                  />
                  <button
                    type="button"
                    onClick={() => handleJoinRoom()}
                    disabled={wsStatus !== 'open'}
                    className="px-3.5 py-2 text-xs font-medium text-slate-800 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg cursor-pointer"
                  >
                    Join Room
                  </button>
                </div>
              </div>
            </div>

            <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-900">Open Waiting Rooms</span>
                <button
                  type="button"
                  onClick={() => void loadOpenRooms()}
                  className="text-xs text-blue-700 hover:text-blue-900 inline-flex items-center gap-1 cursor-pointer"
                >
                  <RefreshCw className={`w-3 h-3 ${loadingRooms ? 'animate-spin' : ''}`} />
                  Refresh
                </button>
              </div>
              {openRooms.length === 0 ? (
                <div className="p-4 text-xs text-slate-500">
                  No open rooms right now. Create a room and share the 5-letter code with a friend or open a second tab.
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {openRooms.map((r) => (
                    <div
                      key={r.code}
                      className="px-4 py-3 flex items-center justify-between gap-2 text-xs"
                    >
                      <div>
                        <p className="font-mono font-semibold text-slate-900">{r.code}</p>
                        <p className="text-slate-500">
                          Host: {r.hostName} · {r.playerCount} player{r.playerCount === 1 ? '' : 's'}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleJoinRoom(r.code)}
                        className="px-3 py-1.5 font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg cursor-pointer"
                      >
                        Join
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* WAITING ROOM */}
        {room && room.status === 'waiting' && (
          <div className="space-y-5">
            <div className="p-5 bg-slate-50 border border-slate-200 rounded-xl flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-xs text-slate-500">Shareable Room Code</p>
                <div className="flex items-center gap-2.5 mt-1">
                  <span className="font-mono text-2xl font-semibold tracking-widest text-slate-900">
                    {room.code}
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyCode}
                    className="px-2.5 py-1.5 text-xs font-medium bg-white border border-slate-300 hover:bg-slate-100 rounded-lg inline-flex items-center gap-1 cursor-pointer"
                  >
                    {copiedCode ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        Copy
                      </>
                    )}
                  </button>
                </div>
              </div>

              {isHost ? (
                <button
                  type="button"
                  onClick={() => sendWs({ type: 'start_match', code: room.code })}
                  className="px-5 py-2.5 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg inline-flex items-center gap-2 cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5" />
                  Start Live Match
                </button>
              ) : (
                <span className="text-xs font-medium text-slate-600">
                  Waiting for host to start the match...
                </span>
              )}
            </div>

            <div className="space-y-2">
              <p className="text-xs font-semibold text-slate-700">
                Connected Players ({room.players.length})
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {room.players.map((p) => (
                  <div
                    key={p.clientId}
                    className="px-4 py-3 bg-white border border-slate-200 rounded-xl flex items-center justify-between text-xs"
                  >
                    <span className="font-medium text-slate-900">
                      {p.name} {p.clientId === clientId ? '(You)' : ''}
                    </span>
                    <span className="text-slate-500">
                      {p.clientId === room.hostClientId ? 'Host' : 'Ready'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ACTIVE MATCH */}
        {room && room.status === 'active' && (
          <div className="space-y-5">
            {/* Live Scoreboard */}
            <div className="flex flex-wrap items-center justify-between gap-3 p-4 bg-slate-50 border border-slate-200 rounded-xl">
              <div className="flex flex-wrap items-center gap-3">
                {room.players.map((p) => (
                  <div
                    key={p.clientId}
                    className={`px-3 py-1.5 rounded-lg border text-xs tabular-nums ${
                      p.clientId === clientId
                        ? 'bg-blue-50 border-blue-300 text-blue-900 font-semibold'
                        : 'bg-white border-slate-200 text-slate-700'
                    }`}
                  >
                    {p.name}: {p.score}/{room.totalQuestions}
                  </div>
                ))}
              </div>
              {lastFeedback && (
                <span
                  className={`text-xs font-medium ${
                    lastFeedback.isCorrect ? 'text-emerald-700' : 'text-amber-700'
                  }`}
                >
                  {lastFeedback.playerName}{' '}
                  {lastFeedback.isCorrect ? 'scored!' : 'submitted an answer'}
                </span>
              )}
            </div>

            {room.mode === 'battle' ? (
              (() => {
                const qn = room.questions[room.currentIndex];
                if (!qn) return null;
                const alreadyAnswered = me?.answeredIndices.includes(room.currentIndex);

                return (
                  <div className="space-y-4">
                    <p className="text-xs font-medium text-blue-700">
                      {qn.domain} · Question {room.currentIndex + 1} of {room.totalQuestions}
                    </p>
                    <h3 className="text-base font-semibold text-slate-900">{qn.prompt}</h3>

                    {alreadyAnswered ? (
                      <div className="p-4 bg-blue-50 border border-blue-200 rounded-xl text-xs text-blue-900">
                        Answer locked in. Advancing automatically once all connected players submit...
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {qn.options.map((opt) => (
                          <button
                            key={opt}
                            type="button"
                            onClick={() =>
                              sendWs({
                                type: 'submit_answer',
                                code: room.code,
                                questionId: qn.id,
                                answer: opt,
                              })
                            }
                            className="p-4 rounded-xl border border-slate-200 bg-white hover:border-blue-600 hover:bg-blue-50/60 text-left text-sm font-medium text-slate-800 transition-colors cursor-pointer"
                          >
                            {opt}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })()
            ) : (
              <div className="space-y-4">
                <div>
                  <div className="flex items-center justify-between text-xs text-slate-600 mb-1.5 tabular-nums">
                    <span className="font-semibold text-slate-900">Shared Team Readiness</span>
                    <span>
                      {room.coopSolvedIds.length}/{room.totalQuestions} modules solved
                    </span>
                  </div>
                  <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-emerald-600 transition-all duration-300"
                      style={{
                        width: `${
                          (room.coopSolvedIds.length / Math.max(1, room.totalQuestions)) * 100
                        }%`,
                      }}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4">
                  {room.questions.map((qn) => {
                    const solved = room.coopSolvedIds.includes(qn.id);
                    return (
                      <div
                        key={qn.id}
                        className={`p-4 rounded-xl border space-y-3 ${
                          solved
                            ? 'bg-emerald-50/60 border-emerald-200'
                            : 'bg-white border-slate-200'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-blue-700">{qn.domain}</span>
                          {solved && (
                            <span className="text-xs font-semibold text-emerald-700 inline-flex items-center gap-1">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Solved by team
                            </span>
                          )}
                        </div>
                        <p className="text-sm font-semibold text-slate-900">{qn.prompt}</p>
                        {!solved && (
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                            {qn.options.map((opt) => (
                              <button
                                key={opt}
                                type="button"
                                onClick={() =>
                                  sendWs({
                                    type: 'submit_answer',
                                    code: room.code,
                                    questionId: qn.id,
                                    answer: opt,
                                  })
                                }
                                className="px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 hover:bg-blue-50 hover:border-blue-500 text-xs font-medium text-slate-800 cursor-pointer"
                              >
                                {opt}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {/* FINISHED VIEW */}
        {room && room.status === 'finished' && (
          <div className="space-y-5">
            <div className="p-5 bg-emerald-50 border border-emerald-200 rounded-xl flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-xs font-semibold text-emerald-800">
                  Live {room.mode === 'battle' ? 'Knowledge Battle' : 'Team Mission'} Complete
                </p>
                <p className="text-base font-semibold text-slate-900 mt-0.5 tabular-nums">
                  Your Score: {me?.score ?? 0}/{room.totalQuestions}
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  onSubmit({
                    [round.id]: {
                      completed: true,
                      score: me?.score ?? 0,
                      total: room.totalQuestions,
                    },
                  })
                }
                disabled={submitting}
                className="px-5 py-2.5 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-50 rounded-lg cursor-pointer"
              >
                {submitting ? 'Saving match rewards...' : 'Record match & claim XP/Coins'}
              </button>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-semibold text-slate-700">Final Room Standings</p>
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
                {[...room.players]
                  .sort((a, b) => b.score - a.score)
                  .map((p, idx) => (
                    <div
                      key={p.clientId}
                      className="px-4 py-3 flex items-center justify-between text-xs tabular-nums bg-white"
                    >
                      <span className="font-medium text-slate-900">
                        #{idx + 1} {p.name} {p.clientId === clientId ? '(You)' : ''}
                      </span>
                      <span className="font-mono font-semibold text-slate-800">
                        {p.score}/{room.totalQuestions}
                      </span>
                    </div>
                  ))}
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-semibold text-slate-700">Match Answer Key</p>
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
                {room.questions.map((q) => (
                  <div key={q.id} className="p-4 bg-white text-xs space-y-1">
                    <p className="font-semibold text-slate-900">{q.prompt}</p>
                    <p className="text-emerald-700 font-medium">Answer: {q.correctAnswer}</p>
                    {q.explanation && <p className="text-slate-600">{q.explanation}</p>}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
