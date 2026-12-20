import { useEffect, useMemo, useState } from 'react';
import { Activity, AlertTriangle, Lock, RefreshCw, XCircle } from 'lucide-react';
import { ConfirmModal } from '../components/ConfirmModal';
import { fetchProcesses, terminateProcessSafe } from '../services/platform';
import { PlatformCapabilities, ProcessesResponse, ProcessItem, SystemInfo } from '../types';
import { formatTime } from '../utils/format';

interface AntiLagProps {
  systemInfo: SystemInfo | null;
  capabilities: PlatformCapabilities;
  onLogHistory: (type: 'antilag', title: string, summary: string) => void;
  onToast: (type: 'success' | 'error' | 'info' | 'warning', text: string) => void;
}

export function AntiLag({
  systemInfo,
  capabilities,
  onLogHistory,
  onToast,
}: AntiLagProps) {
  const [data, setData] = useState<ProcessesResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [targetProc, setTargetProc] = useState<ProcessItem | null>(null);

  const runAnalysis = async (log = false) => {
    setLoading(true);
    try {
      const res = await fetchProcesses();
      setData(res);
      if (log) {
        onLogHistory(
          'antilag',
          'Análise Anti-Lag concluída',
          `${res.processes.length} processo(s) inspecionado(s) · RAM em ${systemInfo?.ram.usedPercent ?? '—'}%`
        );
        onToast('success', 'Lista de processos atualizada.');
      }
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Erro ao listar processos.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void runAnalysis(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const recommendations = useMemo(() => {
    const items: Array<{ title: string; detail: string; priority: string }> = [];
    const ramPct = systemInfo?.ram.usedPercent ?? null;
    const cpuPct = systemInfo?.cpu.usagePercent ?? null;

    if (ramPct !== null && ramPct >= 75) {
      items.push({
        title: 'Uso elevado de memória RAM',
        detail: `RAM em ${ramPct}%. Feche abas extras de navegador e launchers em segundo plano antes de iniciar a partida.`,
        priority: 'Alta',
      });
    }
    if (cpuPct !== null && cpuPct >= 70) {
      items.push({
        title: 'Carga significativa na CPU',
        detail: `CPU em ${cpuPct}%. Pause downloads, atualizações e gravações de tela enquanto joga.`,
        priority: 'Alta',
      });
    }
    items.push({
      title: 'Modo de Energia Equilibrado ou Alto Desempenho',
      detail: 'No Windows, evite o modo Economia de Energia durante partidas competitivas para reduzir quedas de clock.',
      priority: 'Recomendação',
    });
    items.push({
      title: 'Sem alterações arriscadas no Registro',
      detail: 'O ORAGE BOOST não altera chaves críticas do Registro, antivírus ou Windows Defender.',
      priority: 'Segurança',
    });
    return items;
  }, [systemInfo]);

  const handleConfirmTerminate = async () => {
    if (!targetProc) return;
    const proc = targetProc;
    setTargetProc(null);
    const res = await terminateProcessSafe(proc.pid, proc.name);
    if (res.ok) {
      onToast('success', res.message);
      onLogHistory('antilag', 'Processo encerrado', `${proc.name} (PID ${proc.pid})`);
      void runAnalysis(false);
    } else {
      onToast('warning', res.message);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs text-[var(--text-muted)]">
            Anti-Lag · Análise de processos e gargalos
          </p>
          <h2 className="font-display text-3xl font-extrabold text-[var(--text-primary)] mt-1">
            Monitor Anti-Lag
          </h2>
          <p className="text-sm text-[var(--text-secondary)] mt-1 max-w-2xl">
            Identifique aplicativos que consomem memória ou CPU. Processos essenciais do Windows nunca são encerrados automaticamente.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void runAnalysis(true)}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#FF7900] hover:bg-[#FF9A24] disabled:opacity-60 text-[#0A0A0A] text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          <span>{loading ? 'Analisando...' : 'ANALISAR'}</span>
        </button>
      </div>

      {/* Recommendations */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {recommendations.map((rec) => (
          <div
            key={rec.title}
            className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-5 flex items-start gap-3"
          >
            {rec.priority === 'Alta' ? (
              <AlertTriangle className="w-5 h-5 text-[#FF9A24] shrink-0 mt-0.5" />
            ) : (
              <Activity className="w-5 h-5 text-[#FF7900] shrink-0 mt-0.5" />
            )}
            <div>
              <div className="text-xs text-[#FF9A24] font-medium">{rec.priority}</div>
              <h3 className="text-sm font-semibold text-[var(--text-primary)] mt-0.5">
                {rec.title}
              </h3>
              <p className="text-xs text-[var(--text-secondary)] mt-1 leading-relaxed">
                {rec.detail}
              </p>
            </div>
          </div>
        ))}
      </section>

      {/* Process Table */}
      <section className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] overflow-hidden">
        <div className="p-5 border-b border-[var(--border-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-xl font-bold text-[var(--text-primary)]">
              Processos ativos
            </h3>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">
              {data
                ? `Fonte: ${data.source} · Atualizado às ${formatTime(data.timestamp)}`
                : 'Aguardando leitura...'}
            </p>
          </div>
          {!capabilities.canTerminateProcesses && (
            <span className="text-xs text-[var(--text-muted)]">
              Encerramento disponível somente no Windows Desktop (Electron)
            </span>
          )}
        </div>

        {data?.note && (
          <div className="px-5 py-3 bg-[#FF7900]/6 border-b border-[var(--border-subtle)] text-xs text-[var(--text-secondary)]">
            {data.note}
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[var(--border-subtle)] text-[var(--text-muted)]">
                <th className="py-3 px-5 font-medium">Processo</th>
                <th className="py-3 px-4 font-medium text-right">PID</th>
                <th className="py-3 px-4 font-medium text-right">CPU</th>
                <th className="py-3 px-4 font-medium text-right">Memória</th>
                <th className="py-3 px-5 font-medium text-right">Ação</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {!data || data.processes.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-[var(--text-muted)]">
                    {loading ? 'Carregando processos...' : 'Lista de processos indisponível neste ambiente.'}
                  </td>
                </tr>
              ) : (
                data.processes.map((proc) => (
                  <tr
                    key={`${proc.pid}-${proc.name}`}
                    className="hover:bg-white/[0.025] transition-colors"
                  >
                    <td className="py-3 px-5 font-medium text-[var(--text-primary)] whitespace-nowrap">
                      {proc.name}
                    </td>
                    <td className="py-3 px-4 font-mono-tabular text-[var(--text-muted)] text-right">
                      {proc.pid}
                    </td>
                    <td className="py-3 px-4 font-mono-tabular text-[var(--text-secondary)] text-right">
                      {proc.cpuPercent !== null ? `${proc.cpuPercent.toFixed(1)}%` : 'INDISPONÍVEL'}
                    </td>
                    <td className="py-3 px-4 font-mono-tabular text-[var(--text-secondary)] text-right">
                      {proc.memoryMB !== null ? `${proc.memoryMB.toFixed(1)} MB` : 'INDISPONÍVEL'}
                    </td>
                    <td className="py-3 px-5 text-right whitespace-nowrap">
                      {proc.protected ? (
                        <span className="inline-flex items-center gap-1 text-[var(--text-muted)]">
                          <Lock className="w-3.5 h-3.5" />
                          <span>Protegido</span>
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setTargetProc(proc)}
                          className="inline-flex items-center gap-1 text-red-400 hover:text-red-300 font-medium cursor-pointer"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          <span>Fechar</span>
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      <ConfirmModal
        open={targetProc !== null}
        title="Encerrar aplicativo?"
        description={
          targetProc
            ? `Deseja solicitar o encerramento de "${targetProc.name}" (PID ${targetProc.pid})?`
            : ''
        }
        bullets={[
          'Alterações não salvas nesse programa podem ser perdidas.',
          'Processos críticos do Windows permanecem bloqueados por segurança.',
        ]}
        confirmLabel="Solicitar encerramento"
        destructive
        onConfirm={handleConfirmTerminate}
        onCancel={() => setTargetProc(null)}
      />
    </div>
  );
}
