import { useEffect, useState } from 'react';
import { Info, Play, Wifi } from 'lucide-react';
import { LineChart, type ChartPoint } from '../components/LineChart';
import { fetchPingTargets, runPingDiagnostic } from '../services/platform';
import { PingTarget, PingTestResult } from '../types';
import { formatDateTime } from '../utils/format';

interface PingTestProps {
  onLogHistory: (type: 'ping', title: string, summary: string, detail?: string) => void;
  onToast: (type: 'success' | 'error' | 'info' | 'warning', text: string) => void;
}

export function PingTest({ onLogHistory, onToast }: PingTestProps) {
  const [targets, setTargets] = useState<PingTarget[]>([]);
  const [selectedTarget, setSelectedTarget] = useState('cloudflare');
  const [sampleCount, setSampleCount] = useState(6);
  const [running, setRunning] = useState(false);
  const [latest, setLatest] = useState<PingTestResult | null>(null);
  const [history, setHistory] = useState<PingTestResult[]>([]);

  useEffect(() => {
    void fetchPingTargets().then((list) => {
      setTargets(list);
      if (list.length > 0 && !list.some((t) => t.id === selectedTarget)) {
        setSelectedTarget(list[0].id);
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleStart = async () => {
    setRunning(true);
    try {
      const result = await runPingDiagnostic(selectedTarget, sampleCount);
      setLatest(result);
      setHistory((prev) => [result, ...prev].slice(0, 12));
      const summary =
        result.avgMs !== null
          ? `Média ${result.avgMs} ms · Perda ${result.packetLossPercent}% · Jitter ${result.jitterMs ?? 0} ms`
          : 'Sem resposta do servidor de teste';
      onLogHistory(
        'ping',
        `Ping Test — ${result.targetLabel}`,
        summary,
        `Fonte: ${result.source}`
      );
      onToast(
        result.avgMs !== null ? 'success' : 'warning',
        result.avgMs !== null
          ? `Teste concluído: média de ${result.avgMs} ms.`
          : 'O servidor de teste não respondeu dentro do tempo limite.'
      );
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Erro ao executar o teste.');
    } finally {
      setRunning(false);
    }
  };

  const chartData: ChartPoint[] = latest
    ? latest.samples.map((s) => ({
        label: `#${s.index}`,
        value: s.latencyMs,
      }))
    : [];

  const selectedObj = targets.find((t) => t.id === selectedTarget);

  const stabilityLabel = (res: PingTestResult | null) => {
    if (!res || res.avgMs === null) return 'Sem leitura';
    if (res.packetLossPercent > 0) return 'Com perda de pacotes';
    if ((res.jitterMs ?? 0) <= 12) return 'Estável';
    if ((res.jitterMs ?? 0) <= 30) return 'Oscilação moderada';
    return 'Instável';
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs text-[var(--text-muted)]">
            Diagnóstico de rede · Medição real de latência
          </p>
          <h2 className="font-display text-3xl font-extrabold text-[var(--text-primary)] mt-1">
            Ping Test
          </h2>
          <p className="text-sm text-[var(--text-secondary)] mt-1 max-w-2xl">
            Meça latência, variação (jitter) e perda de pacotes até servidores de teste selecionáveis.
          </p>
        </div>

        <button
          type="button"
          onClick={handleStart}
          disabled={running}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#FF7900] hover:bg-[#FF9A24] disabled:opacity-60 text-[#0A0A0A] text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Play className="w-4 h-4 fill-current" />
          <span>{running ? 'Testando...' : 'INICIAR TESTE'}</span>
        </button>
      </div>

      {/* Controls */}
      <section className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-5">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
          <div className="md:col-span-2">
            <label htmlFor="ping-server" className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              Servidor de teste
            </label>
            <select
              id="ping-server"
              value={selectedTarget}
              onChange={(e) => setSelectedTarget(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg bg-[var(--bg-surface-elevated)] border border-[var(--border-subtle)] text-sm text-[var(--text-primary)] focus:outline-none focus:border-[#FF7900]"
            >
              {targets.map((target) => (
                <option key={target.id} value={target.id}>
                  {target.label} — {target.region}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="ping-samples" className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              Amostras
            </label>
            <select
              id="ping-samples"
              value={sampleCount}
              onChange={(e) => setSampleCount(Number(e.target.value))}
              className="w-full px-3.5 py-2.5 rounded-lg bg-[var(--bg-surface-elevated)] border border-[var(--border-subtle)] text-sm text-[var(--text-primary)] focus:outline-none focus:border-[#FF7900]"
            >
              <option value={4}>4 amostras</option>
              <option value={6}>6 amostras</option>
              <option value={8}>8 amostras</option>
              <option value={10}>10 amostras</option>
            </select>
          </div>
        </div>
        {selectedObj && (
          <p className="mt-3 text-xs text-[var(--text-muted)] flex items-start gap-2">
            <Info className="w-3.5 h-3.5 mt-0.5 text-[#FF7900] shrink-0" />
            <span>
              {selectedObj.note} O ORAGE BOOST não promete reduzir o ping automaticamente — o resultado depende da sua operadora, Wi-Fi/cabo e rota.
            </span>
          </p>
        )}
      </section>

      {/* Metrics cards inspired by Speedtest Tracker */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-5">
          <div className="text-xs text-[var(--text-muted)]">Média</div>
          <div className="font-mono-tabular text-2xl sm:text-3xl font-bold text-[#FF7900] mt-1">
            {latest?.avgMs !== null && latest?.avgMs !== undefined ? `${latest.avgMs} ms` : '—'}
          </div>
          <div className="text-[11px] text-[var(--text-muted)] mt-1">
            {stabilityLabel(latest)}
          </div>
        </div>
        <div className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-5">
          <div className="text-xs text-[var(--text-muted)]">Mínimo / Máximo</div>
          <div className="font-mono-tabular text-xl sm:text-2xl font-bold text-[var(--text-primary)] mt-1">
            {latest?.minMs !== null && latest?.minMs !== undefined
              ? `${latest.minMs} / ${latest.maxMs} ms`
              : '—'}
          </div>
          <div className="text-[11px] text-[var(--text-muted)] mt-1">
            Amplitude de resposta
          </div>
        </div>
        <div className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-5">
          <div className="text-xs text-[var(--text-muted)]">Perda de pacotes</div>
          <div className="font-mono-tabular text-2xl sm:text-3xl font-bold text-[var(--text-primary)] mt-1">
            {latest ? `${latest.packetLossPercent}%` : '—'}
          </div>
          <div className="text-[11px] text-[var(--text-muted)] mt-1">
            {latest ? `${latest.received}/${latest.sent} recebidos` : 'Aguardando teste'}
          </div>
        </div>
        <div className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-5">
          <div className="text-xs text-[var(--text-muted)]">Jitter</div>
          <div className="font-mono-tabular text-2xl sm:text-3xl font-bold text-[var(--text-primary)] mt-1">
            {latest?.jitterMs !== null && latest?.jitterMs !== undefined
              ? `${latest.jitterMs} ms`
              : '—'}
          </div>
          <div className="text-[11px] text-[var(--text-muted)] mt-1">
            Variação entre amostras
          </div>
        </div>
      </div>

      {/* Latency chart */}
      <section className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 mb-3">
          <h3 className="font-display text-xl font-bold text-[var(--text-primary)]">
            Latência por amostra (ms)
          </h3>
          {latest && (
            <span className="text-xs text-[var(--text-muted)]">
              {latest.source} · {formatDateTime(latest.timestamp)}
            </span>
          )}
        </div>
        <LineChart
          data={chartData}
          unit=" ms"
          color="#FF7900"
          height={210}
          emptyMessage="Clique em INICIAR TESTE para medir a latência real até o servidor escolhido."
        />
      </section>

      {/* Session history */}
      <section className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] overflow-hidden">
        <div className="p-5 border-b border-[var(--border-subtle)] flex items-center gap-2">
          <Wifi className="w-4 h-4 text-[#FF7900]" />
          <h3 className="font-display text-xl font-bold text-[var(--text-primary)]">
            Testes recentes desta sessão
          </h3>
        </div>
        {history.length === 0 ? (
          <div className="py-10 text-center text-xs text-[var(--text-muted)]">
            Nenhum teste executado nesta sessão ainda.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[var(--border-subtle)] text-[var(--text-muted)]">
                  <th className="py-3 px-5 font-medium">Servidor</th>
                  <th className="py-3 px-4 font-medium text-right">Média</th>
                  <th className="py-3 px-4 font-medium text-right">Mín / Máx</th>
                  <th className="py-3 px-4 font-medium text-right">Perda</th>
                  <th className="py-3 px-5 font-medium text-right">Horário</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {history.map((item, i) => (
                  <tr key={`${item.timestamp}-${i}`} className="hover:bg-white/[0.02]">
                    <td className="py-3 px-5 font-medium text-[var(--text-primary)]">
                      {item.targetLabel}
                    </td>
                    <td className="py-3 px-4 font-mono-tabular text-[#FF9A24] text-right">
                      {item.avgMs !== null ? `${item.avgMs} ms` : 'Falha'}
                    </td>
                    <td className="py-3 px-4 font-mono-tabular text-[var(--text-secondary)] text-right">
                      {item.minMs !== null ? `${item.minMs} / ${item.maxMs} ms` : '—'}
                    </td>
                    <td className="py-3 px-4 font-mono-tabular text-[var(--text-secondary)] text-right">
                      {item.packetLossPercent}%
                    </td>
                    <td className="py-3 px-5 font-mono-tabular text-[var(--text-muted)] text-right">
                      {formatDateTime(item.timestamp)}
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
