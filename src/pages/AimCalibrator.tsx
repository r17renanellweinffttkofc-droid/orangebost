import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Crosshair,
  Pause,
  Play,
  RotateCcw,
  Square,
  Trophy,
} from 'lucide-react';
import { AimMode, AimSessionRecord } from '../types';
import { createId, formatDateTime } from '../utils/format';

interface AimCalibratorProps {
  sessions: AimSessionRecord[];
  onSaveSession: (session: AimSessionRecord) => void;
  onLogHistory: (type: 'aim', title: string, summary: string) => void;
  onToast: (type: 'success' | 'error' | 'info' | 'warning', text: string) => void;
}

interface TargetState {
  id: number;
  xPct: number;
  yPct: number;
  sizePx: number;
  vx: number;
  vy: number;
  spawnedAt: number;
}

const MODE_LABELS: Record<AimMode, string> = {
  precision: 'Precisão',
  reflex: 'Reflexo',
  tracking: 'Rastreamento',
  free: 'Treino livre',
};

const BG_OPTIONS = [
  { id: 'obsidian', label: 'Preto fosco', style: 'bg-[#0C0C0C]' },
  { id: 'grid', label: 'Grade tática', style: 'bg-[#0E0E0E] bg-[radial-gradient(#2A2A2A_1px,transparent_1px)] [background-size:22px_22px]' },
  { id: 'slate', label: 'Grafite suave', style: 'bg-[#17191C]' },
];

const SIZE_MAP = {
  small: 34,
  medium: 48,
  large: 64,
};

export function AimCalibrator({
  sessions,
  onSaveSession,
  onLogHistory,
  onToast,
}: AimCalibratorProps) {
  const [mode, setMode] = useState<AimMode>('precision');
  const [duration, setDuration] = useState(30);
  const [targetSize, setTargetSize] = useState<'small' | 'medium' | 'large'>('medium');
  const [arenaBg, setArenaBg] = useState(BG_OPTIONS[1].id);

  const [status, setStatus] = useState<'idle' | 'running' | 'paused' | 'finished'>('idle');
  const [timeLeft, setTimeLeft] = useState(30);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [hits, setHits] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [score, setScore] = useState(0);
  const [reactionTimes, setReactionTimes] = useState<number[]>([]);
  const [target, setTarget] = useState<TargetState | null>(null);
  const [lastResult, setLastResult] = useState<AimSessionRecord | null>(null);

  const nextIdRef = useRef(1);
  const rafRef = useRef<number | null>(null);

  const spawnTarget = useCallback(
    (selectedMode: AimMode, sizeKey: 'small' | 'medium' | 'large') => {
      const sizePx =
        selectedMode === 'precision'
          ? SIZE_MAP[sizeKey] - 6
          : selectedMode === 'reflex'
            ? SIZE_MAP[sizeKey]
            : SIZE_MAP[sizeKey] + 2;
      const xPct = 12 + Math.random() * 76;
      const yPct = 16 + Math.random() * 68;
      const speed = selectedMode === 'tracking' ? 0.36 : 0;
      const angle = Math.random() * Math.PI * 2;

      setTarget({
        id: nextIdRef.current++,
        xPct,
        yPct,
        sizePx: Math.max(26, sizePx),
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        spawnedAt: performance.now(),
      });
    },
    []
  );

  const finishSession = useCallback(() => {
    setStatus('finished');
    setTarget(null);
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    const accuracyPercent = attempts > 0 ? Math.round((hits / attempts) * 1000) / 10 : 0;
    const avgReactionMs =
      reactionTimes.length > 0
        ? Math.round(reactionTimes.reduce((a, b) => a + b, 0) / reactionTimes.length)
        : null;
    const effectiveDuration = mode === 'free' ? Math.max(1, elapsedSec) : duration;

    const record: AimSessionRecord = {
      id: createId('aim'),
      timestamp: new Date().toISOString(),
      mode,
      durationSeconds: effectiveDuration,
      hits,
      attempts,
      accuracyPercent,
      avgReactionMs,
      score,
      targetSize,
    };

    setLastResult(record);
    if (attempts > 0) {
      onSaveSession(record);
      onLogHistory(
        'aim',
        `Calibrar Mira — ${MODE_LABELS[mode]}`,
        `${hits}/${attempts} acertos (${accuracyPercent}%) · Pontuação: ${score}`
      );
      onToast('success', `Sessão finalizada: ${accuracyPercent}% de precisão.`);
    }
  }, [attempts, duration, elapsedSec, hits, mode, onLogHistory, onSaveSession, onToast, reactionTimes, score, targetSize]);

  // Session timer
  useEffect(() => {
    if (status !== 'running') return;
    const interval = window.setInterval(() => {
      setElapsedSec((prev) => prev + 1);
      if (mode !== 'free') {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            window.clearInterval(interval);
            return 0;
          }
          return prev - 1;
        });
      }
    }, 1000);
    return () => window.clearInterval(interval);
  }, [mode, status]);

  useEffect(() => {
    if (status === 'running' && mode !== 'free' && timeLeft === 0) {
      finishSession();
    }
  }, [finishSession, mode, status, timeLeft]);

  // Reflex mode auto-respawn if player takes too long
  useEffect(() => {
    if (status !== 'running' || mode !== 'reflex' || !target) return;
    const timeout = window.setTimeout(() => {
      setAttempts((prev) => prev + 1);
      spawnTarget(mode, targetSize);
    }, 1450);
    return () => window.clearTimeout(timeout);
  }, [mode, spawnTarget, status, target, targetSize]);

  // Tracking mode smooth movement
  useEffect(() => {
    if (status !== 'running' || mode !== 'tracking') return;

    const animate = () => {
      setTarget((prev) => {
        if (!prev) return prev;
        let nextX = prev.xPct + prev.vx;
        let nextY = prev.yPct + prev.vy;
        let nextVx = prev.vx;
        let nextVy = prev.vy;
        if (nextX <= 10 || nextX >= 90) {
          nextVx = -nextVx;
          nextX = Math.max(10, Math.min(90, nextX));
        }
        if (nextY <= 14 || nextY >= 86) {
          nextVy = -nextVy;
          nextY = Math.max(14, Math.min(86, nextY));
        }
        return { ...prev, xPct: nextX, yPct: nextY, vx: nextVx, vy: nextVy };
      });
      rafRef.current = requestAnimationFrame(animate);
    };

    rafRef.current = requestAnimationFrame(animate);
    return () => {
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [mode, status]);

  const startSession = () => {
    setHits(0);
    setAttempts(0);
    setScore(0);
    setReactionTimes([]);
    setElapsedSec(0);
    setTimeLeft(duration);
    setLastResult(null);
    setStatus('running');
    spawnTarget(mode, targetSize);
  };

  const resetSession = () => {
    setStatus('idle');
    setTarget(null);
    setHits(0);
    setAttempts(0);
    setScore(0);
    setReactionTimes([]);
    setElapsedSec(0);
    setTimeLeft(duration);
  };

  const handleArenaClick = () => {
    if (status !== 'running') return;
    setAttempts((prev) => prev + 1);
  };

  const handleTargetClick = (e: React.MouseEvent | React.TouchEvent) => {
    e.stopPropagation();
    if (status !== 'running' || !target) return;
    const reaction = Math.round(performance.now() - target.spawnedAt);
    setHits((prev) => prev + 1);
    setAttempts((prev) => prev + 1);
    setReactionTimes((prev) => [...prev, reaction]);
    const reactionBonus = reaction < 450 ? 25 : reaction < 700 ? 15 : 5;
    setScore((prev) => prev + 100 + reactionBonus);
    spawnTarget(mode, targetSize);
  };

  const currentAccuracy =
    attempts > 0 ? Math.round((hits / attempts) * 1000) / 10 : 0;
  const avgReaction =
    reactionTimes.length > 0
      ? Math.round(reactionTimes.reduce((a, b) => a + b, 0) / reactionTimes.length)
      : null;
  const selectedBgClass = BG_OPTIONS.find((b) => b.id === arenaBg)?.style ?? BG_OPTIONS[0].style;

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs text-[var(--text-muted)]">
            Aim Calibrator · Treinamento manual de reflexo e precisão
          </p>
          <h2 className="font-display text-3xl font-extrabold text-[var(--text-primary)] mt-1">
            Calibrar Mira
          </h2>
          <p className="text-sm text-[var(--text-secondary)] mt-1 max-w-2xl">
            Pratique controle de mouse ou toque em quatro modos reais. Nenhum disparo ou movimento é automatizado em jogos.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {status === 'idle' || status === 'finished' ? (
            <button
              type="button"
              onClick={startSession}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#FF7900] hover:bg-[#FF9A24] text-[#0A0A0A] text-sm font-semibold cursor-pointer whitespace-nowrap"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>Iniciar treino</span>
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={() => setStatus(status === 'running' ? 'paused' : 'running')}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-primary)] text-sm font-medium hover:border-[#FF7900] cursor-pointer whitespace-nowrap"
              >
                {status === 'running' ? (
                  <>
                    <Pause className="w-4 h-4" />
                    <span>Pausar</span>
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4" />
                    <span>Retomar</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={finishSession}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#FF7900] hover:bg-[#FF9A24] text-[#0A0A0A] text-sm font-semibold cursor-pointer whitespace-nowrap"
              >
                <Square className="w-3.5 h-3.5 fill-current" />
                <span>Finalizar</span>
              </button>
            </>
          )}
          <button
            type="button"
            onClick={resetSession}
            className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] text-sm cursor-pointer"
            title="Reiniciar"
            aria-label="Reiniciar"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Controls row */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-3 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-4">
        <div>
          <label className="block text-[11px] text-[var(--text-muted)] mb-1">Modo</label>
          <select
            value={mode}
            disabled={status === 'running'}
            onChange={(e) => setMode(e.target.value as AimMode)}
            className="w-full px-3 py-2 rounded-lg bg-[var(--bg-surface-elevated)] border border-[var(--border-subtle)] text-xs text-[var(--text-primary)] focus:outline-none focus:border-[#FF7900]"
          >
            {Object.entries(MODE_LABELS).map(([id, label]) => (
              <option key={id} value={id}>
                {label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-[11px] text-[var(--text-muted)] mb-1">Duração</label>
          <select
            value={duration}
            disabled={status === 'running' || mode === 'free'}
            onChange={(e) => {
              const v = Number(e.target.value);
              setDuration(v);
              setTimeLeft(v);
            }}
            className="w-full px-3 py-2 rounded-lg bg-[var(--bg-surface-elevated)] border border-[var(--border-subtle)] text-xs text-[var(--text-primary)] focus:outline-none focus:border-[#FF7900]"
          >
            <option value={15}>15 segundos</option>
            <option value={30}>30 segundos</option>
            <option value={60}>60 segundos</option>
          </select>
        </div>
        <div>
          <label className="block text-[11px] text-[var(--text-muted)] mb-1">Tamanho do alvo</label>
          <select
            value={targetSize}
            disabled={status === 'running'}
            onChange={(e) => setTargetSize(e.target.value as 'small' | 'medium' | 'large')}
            className="w-full px-3 py-2 rounded-lg bg-[var(--bg-surface-elevated)] border border-[var(--border-subtle)] text-xs text-[var(--text-primary)] focus:outline-none focus:border-[#FF7900]"
          >
            <option value="small">Pequeno</option>
            <option value="medium">Médio</option>
            <option value="large">Grande</option>
          </select>
        </div>
        <div>
          <label className="block text-[11px] text-[var(--text-muted)] mb-1">Fundo da arena</label>
          <select
            value={arenaBg}
            onChange={(e) => setArenaBg(e.target.value)}
            className="w-full px-3 py-2 rounded-lg bg-[var(--bg-surface-elevated)] border border-[var(--border-subtle)] text-xs text-[var(--text-primary)] focus:outline-none focus:border-[#FF7900]"
          >
            {BG_OPTIONS.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Live HUD */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        <div className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-3.5 text-center">
          <div className="text-[11px] text-[var(--text-muted)]">Tempo</div>
          <div className="font-mono-tabular text-xl font-bold text-[#FF9A24] mt-0.5">
            {mode === 'free' ? `${elapsedSec}s` : `${timeLeft}s`}
          </div>
        </div>
        <div className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-3.5 text-center">
          <div className="text-[11px] text-[var(--text-muted)]">Acertos</div>
          <div className="font-mono-tabular text-xl font-bold text-[var(--text-primary)] mt-0.5">
            {hits}
          </div>
        </div>
        <div className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-3.5 text-center">
          <div className="text-[11px] text-[var(--text-muted)]">Tentativas</div>
          <div className="font-mono-tabular text-xl font-bold text-[var(--text-primary)] mt-0.5">
            {attempts}
          </div>
        </div>
        <div className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-3.5 text-center">
          <div className="text-[11px] text-[var(--text-muted)]">Precisão</div>
          <div className="font-mono-tabular text-xl font-bold text-[#FF7900] mt-0.5">
            {currentAccuracy}%
          </div>
        </div>
        <div className="col-span-2 sm:col-span-1 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-3.5 text-center">
          <div className="text-[11px] text-[var(--text-muted)]">Reação média</div>
          <div className="font-mono-tabular text-xl font-bold text-[var(--text-primary)] mt-0.5">
            {avgReaction !== null ? `${avgReaction} ms` : '—'}
          </div>
        </div>
      </div>

      {/* Arena */}
      <div
        onClick={handleArenaClick}
        className={`relative w-full h-[380px] sm:h-[440px] rounded-2xl border border-[var(--border-subtle)] overflow-hidden select-none touch-manipulation ${selectedBgClass} ${
          status === 'running' ? 'cursor-crosshair' : ''
        }`}
      >
        {status === 'idle' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 text-center px-6">
            <div className="w-16 h-16 rounded-2xl bg-[#FF7900]/12 text-[#FF7900] flex items-center justify-center">
              <Crosshair className="w-8 h-8" />
            </div>
            <div>
              <h3 className="font-display text-2xl font-bold text-white">
                Área de treinamento — {MODE_LABELS[mode]}
              </h3>
              <p className="text-xs text-[#BDBDBD] mt-1 max-w-md">
                Clique ou toque nos alvos laranja o mais rápido e preciso que conseguir. Cada clique fora conta como tentativa errada.
              </p>
            </div>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                startSession();
              }}
              className="px-6 py-2.5 rounded-lg bg-[#FF7900] hover:bg-[#FF9A24] text-[#0A0A0A] text-sm font-semibold cursor-pointer"
            >
              Começar agora
            </button>
          </div>
        )}

        {status === 'paused' && (
          <div className="absolute inset-0 bg-black/70 backdrop-blur-xs flex flex-col items-center justify-center gap-3 z-10">
            <h3 className="font-display text-3xl font-bold text-white">Treino pausado</h3>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setStatus('running');
              }}
              className="px-6 py-2.5 rounded-lg bg-[#FF7900] text-[#0A0A0A] text-sm font-semibold cursor-pointer"
            >
              Retomar
            </button>
          </div>
        )}

        {status === 'finished' && lastResult && (
          <div className="absolute inset-0 bg-black/80 flex flex-col items-center justify-center gap-4 p-6 text-center z-10">
            <Trophy className="w-10 h-10 text-[#FF9A24]" />
            <div>
              <h3 className="font-display text-3xl font-bold text-white">
                Sessão concluída
              </h3>
              <p className="font-mono-tabular text-sm text-[#BDBDBD] mt-2">
                {lastResult.hits}/{lastResult.attempts} acertos · {lastResult.accuracyPercent}% precisão · {lastResult.score} pts
              </p>
              {lastResult.avgReactionMs !== null && (
                <p className="font-mono-tabular text-xs text-[#FF9A24] mt-1">
                  Tempo de reação médio: {lastResult.avgReactionMs} ms
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                startSession();
              }}
              className="px-6 py-2.5 rounded-lg bg-[#FF7900] hover:bg-[#FF9A24] text-[#0A0A0A] text-sm font-semibold cursor-pointer"
            >
              Treinar novamente
            </button>
          </div>
        )}

        {status === 'running' && target && (
          <button
            key={target.id}
            type="button"
            onClick={handleTargetClick}
            onTouchStart={(e) => {
              e.preventDefault();
              handleTargetClick(e);
            }}
            aria-label="Alvo"
            style={{
              left: `${target.xPct}%`,
              top: `${target.yPct}%`,
              width: `${target.sizePx}px`,
              height: `${target.sizePx}px`,
              transform: 'translate(-50%, -50%)',
            }}
            className="absolute rounded-full bg-[#FF7900] border-[3px] border-white shadow-[0_0_24px_rgba(255,121,0,0.65)] flex items-center justify-center cursor-crosshair active:scale-90 transition-transform"
          >
            <span className="w-2.5 h-2.5 rounded-full bg-[#0A0A0A]" />
          </button>
        )}
      </div>

      {/* Session history */}
      <section className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] overflow-hidden">
        <div className="p-5 border-b border-[var(--border-subtle)]">
          <h3 className="font-display text-xl font-bold text-[var(--text-primary)]">
            Histórico de sessões
          </h3>
        </div>
        {sessions.length === 0 ? (
          <div className="py-10 text-center text-xs text-[var(--text-muted)]">
            Complete uma rodada acima para registrar suas estatísticas de evolução.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[var(--border-subtle)] text-[var(--text-muted)]">
                  <th className="py-3 px-5 font-medium">Modo</th>
                  <th className="py-3 px-4 font-medium text-right">Acertos</th>
                  <th className="py-3 px-4 font-medium text-right">Precisão</th>
                  <th className="py-3 px-4 font-medium text-right">Reação</th>
                  <th className="py-3 px-4 font-medium text-right">Pontuação</th>
                  <th className="py-3 px-5 font-medium text-right">Data</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {sessions.slice(0, 10).map((s) => (
                  <tr key={s.id} className="hover:bg-white/[0.02]">
                    <td className="py-3 px-5 font-medium text-[var(--text-primary)]">
                      {MODE_LABELS[s.mode]}
                    </td>
                    <td className="py-3 px-4 font-mono-tabular text-[var(--text-secondary)] text-right">
                      {s.hits}/{s.attempts}
                    </td>
                    <td className="py-3 px-4 font-mono-tabular text-[#FF9A24] text-right">
                      {s.accuracyPercent}%
                    </td>
                    <td className="py-3 px-4 font-mono-tabular text-[var(--text-secondary)] text-right">
                      {s.avgReactionMs !== null ? `${s.avgReactionMs} ms` : '—'}
                    </td>
                    <td className="py-3 px-4 font-mono-tabular text-[var(--text-primary)] font-semibold text-right">
                      {s.score}
                    </td>
                    <td className="py-3 px-5 font-mono-tabular text-[var(--text-muted)] text-right">
                      {formatDateTime(s.timestamp)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
