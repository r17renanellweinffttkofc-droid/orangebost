import {
  Activity,
  ArrowRight,
  Crosshair,
  RefreshCw,
  ShieldCheck,
  Sliders,
  Thermometer,
  Wifi,
} from 'lucide-react';
import { LineChart, type ChartPoint } from '../components/LineChart';
import { RadialGauge } from '../components/RadialGauge';
import { HistoryEntry, PageId, PlatformCapabilities, SystemInfo } from '../types';
import { formatBytes, formatDateTime, formatTime, formatUptime } from '../utils/format';

interface DashboardProps {
  userName: string;
  systemInfo: SystemInfo | null;
  systemError: string | null;
  loading: boolean;
  cpuSeries: ChartPoint[];
  ramSeries: ChartPoint[];
  recentHistory: HistoryEntry[];
  capabilities: PlatformCapabilities;
  onRefresh: () => void;
  onNavigate: (page: PageId) => void;
}

export function Dashboard({
  userName,
  systemInfo,
  systemError,
  loading,
  cpuSeries,
  ramSeries,
  recentHistory,
  capabilities,
  onRefresh,
  onNavigate,
}: DashboardProps) {
  const cpuUsage = systemInfo?.cpu.usagePercent ?? null;
  const ramUsage = systemInfo?.ram.usedPercent ?? null;
  const gpuUsage = systemInfo?.gpu.available ? systemInfo.gpu.usagePercent : null;
  const diskUsage = systemInfo?.disk.usedPercent ?? null;

  const ramSubtitle = systemInfo
    ? `${formatBytes(systemInfo.ram.usedBytes)} / ${formatBytes(systemInfo.ram.totalBytes)}`
    : undefined;
  const diskSubtitle = systemInfo?.disk.totalBytes
    ? `${formatBytes(systemInfo.disk.usedBytes)} / ${formatBytes(systemInfo.disk.totalBytes)}`
    : 'INDISPONÍVEL';

  const quickActions: Array<{
    id: PageId;
    title: string;
    desc: string;
    icon: typeof ShieldCheck;
  }> = [
    {
      id: 'optimizer',
      title: 'PC Optimizer',
      desc: 'Analisar CPU, RAM e temporários',
      icon: ShieldCheck,
    },
    {
      id: 'antilag',
      title: 'Anti-Lag',
      desc: 'Inspecionar processos ativos',
      icon: Activity,
    },
    {
      id: 'ping',
      title: 'Ping Test',
      desc: 'Medir latência e estabilidade',
      icon: Wifi,
    },
    {
      id: 'aim',
      title: 'Calibrar Mira',
      desc: 'Treinar reflexo e precisão',
      icon: Crosshair,
    },
    {
      id: 'sensi',
      title: 'Gerador de Sensi',
      desc: 'Perfis para PC e celular',
      icon: Sliders,
    },
    {
      id: 'gpucooler',
      title: 'GPU Cooler',
      desc: 'Monitorar placa de vídeo',
      icon: Thermometer,
    },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Greeting row */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs text-[var(--text-muted)]">
            {capabilities.label} · Atualizado às {formatTime(systemInfo?.timestamp)}
          </p>
          <h2 className="font-display text-3xl sm:text-4xl font-extrabold tracking-wide text-[var(--text-primary)] mt-1">
            Olá, <span className="text-[#FF7900]">{userName}</span>
          </h2>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            Diagnóstico local do ORAGE BOOST. Valores indisponíveis não são simulados.
          </p>
        </div>

        <button
          type="button"
          onClick={onRefresh}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#FF7900] hover:bg-[#FF9A24] disabled:opacity-60 text-[#0A0A0A] text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          <span>Atualizar leituras</span>
        </button>
      </div>

      {systemError && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
          {systemError}
        </div>
      )}

      {/* Main radial gauge cluster inspired by hardware monitor reference */}
      <section className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-5 sm:p-7 relative overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[520px] h-[220px] bg-[#FF7900]/8 blur-[95px] rounded-full"
        />

        <div className="relative grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
          {/* CPU Gauge */}
          <div className="flex flex-col items-center">
            <RadialGauge
              label="Uso de CPU"
              value={cpuUsage}
              subtitle={systemInfo ? `${systemInfo.cpu.cores} núcleo(s)` : undefined}
              size={196}
            />
            <div className="w-full max-w-[260px] mt-3 space-y-2.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[var(--text-muted)]">Temperatura CPU</span>
                <span className="font-mono-tabular text-[var(--text-secondary)]">
                  {systemInfo?.cpu.temperatureC !== null && systemInfo?.cpu.temperatureC !== undefined
                    ? `${systemInfo.cpu.temperatureC} °C`
                    : 'INDISPONÍVEL'}
                </span>
              </div>
              <div className="h-1 w-full rounded-full bg-white/8 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-[#FF7900] to-[#FF9A24] rounded-full"
                  style={{ width: `${Math.min(100, cpuUsage ?? 0)}%` }}
                />
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[var(--text-muted)]">Clock base</span>
                <span className="font-mono-tabular text-[var(--text-secondary)]">
                  {systemInfo?.cpu.speedMHz ? `${systemInfo.cpu.speedMHz} MHz` : 'INDISPONÍVEL'}
                </span>
              </div>
              <p className="text-[11px] text-[var(--text-muted)] truncate">
                Fonte: {systemInfo?.cpu.source ?? 'Aguardando leitura'}
              </p>
            </div>
          </div>

          {/* Center Memory + Disk Panel */}
          <div className="flex flex-col items-center justify-between rounded-2xl bg-[var(--bg-surface-elevated)] border border-[var(--border-subtle)] px-5 py-6 h-full">
            <RadialGauge
              label="Memória RAM"
              value={ramUsage}
              subtitle={ramSubtitle}
              size={172}
            />

            <div className="w-full mt-5 pt-4 border-t border-[var(--border-subtle)] space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[#FF9A24] font-medium">Armazenamento</span>
                <span className="font-mono-tabular text-[var(--text-secondary)]">
                  {diskSubtitle}
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-white/10 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#FF7900] to-[#FF9A24] transition-all duration-300"
                  style={{ width: `${diskUsage !== null ? Math.min(100, diskUsage) : 0}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-[11px] text-[var(--text-muted)]">
                <span>
                  Livre: {formatBytes(systemInfo?.disk.freeBytes ?? null)}
                </span>
                <span className="font-mono-tabular">
                  {diskUsage !== null ? `${diskUsage}%` : 'INDISPONÍVEL'}
                </span>
              </div>
            </div>
          </div>

          {/* GPU Gauge */}
          <div className="flex flex-col items-center">
            <RadialGauge
              label="Uso de GPU"
              value={gpuUsage}
              subtitle={systemInfo?.gpu.name || 'Sem sensor compatível'}
              size={196}
            />
            <div className="w-full max-w-[260px] mt-3 space-y-2.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[var(--text-muted)]">Temperatura GPU</span>
                <span className="font-mono-tabular text-[var(--text-secondary)]">
                  {systemInfo?.gpu.temperatureC !== null && systemInfo?.gpu.temperatureC !== undefined
                    ? `${systemInfo.gpu.temperatureC} °C`
                    : 'INDISPONÍVEL'}
                </span>
              </div>
              <div className="h-1 w-full rounded-full bg-white/8 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-[#FF7900] to-[#FF9A24] rounded-full"
                  style={{
                    width: `${Math.min(100, systemInfo?.gpu.temperatureC ?? 0)}%`,
                  }}
                />
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[var(--text-muted)]">VRAM utilizada</span>
                <span className="font-mono-tabular text-[var(--text-secondary)]">
                  {systemInfo?.gpu.memoryUsedMB !== null &&
                  systemInfo?.gpu.memoryUsedMB !== undefined &&
                  systemInfo?.gpu.memoryTotalMB
                    ? `${systemInfo.gpu.memoryUsedMB} / ${systemInfo.gpu.memoryTotalMB} MB`
                    : 'INDISPONÍVEL'}
                </span>
              </div>
              <p className="text-[11px] text-[var(--text-muted)] truncate">
                Fonte: {systemInfo?.gpu.source ?? 'Aguardando leitura'}
              </p>
            </div>
          </div>
        </div>

        {/* Hardware specification strip */}
        <div className="relative mt-6 pt-5 border-t border-[var(--border-subtle)] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
          <div>
            <div className="text-[var(--text-muted)]">Processador</div>
            <div className="text-[var(--text-primary)] font-medium mt-0.5 truncate" title={systemInfo?.cpu.model ?? ''}>
              {systemInfo?.cpu.model || 'INDISPONÍVEL'}
            </div>
          </div>
          <div>
            <div className="text-[var(--text-muted)]">Sistema / Arquitetura</div>
            <div className="text-[var(--text-primary)] font-medium mt-0.5 font-mono-tabular">
              {systemInfo ? `${systemInfo.platform} · ${systemInfo.arch}` : 'INDISPONÍVEL'}
            </div>
          </div>
          <div>
            <div className="text-[var(--text-muted)]">Tempo ligado</div>
            <div className="text-[var(--text-primary)] font-medium mt-0.5 font-mono-tabular">
              {formatUptime(systemInfo?.uptimeSeconds ?? null)}
            </div>
          </div>
          <div>
            <div className="text-[var(--text-muted)]">Rede local (IPv4)</div>
            <div className="text-[var(--text-primary)] font-medium mt-0.5 font-mono-tabular truncate">
              {systemInfo?.network.interfaces[0]
                ? `${systemInfo.network.interfaces[0].name} · ${systemInfo.network.interfaces[0].address}`
                : 'INDISPONÍVEL'}
            </div>
          </div>
        </div>
      </section>

      {/* Live Usage Charts */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <section className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-5">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="font-display text-xl font-bold text-[var(--text-primary)]">
                Histórico de CPU (%)
              </h3>
              <p className="text-xs text-[var(--text-muted)]">
                Amostras reais desta sessão · Fonte: {systemInfo?.cpu.source ?? 'API local'}
              </p>
            </div>
            <span className="font-mono-tabular text-sm font-semibold text-[#FF9A24]">
              {cpuUsage !== null ? `${cpuUsage}%` : 'INDISPONÍVEL'}
            </span>
          </div>
          <LineChart
            data={cpuSeries}
            unit="%"
            color="#FF7900"
            emptyMessage="Aguardando amostras de CPU..."
          />
        </section>

        <section className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-5">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="font-display text-xl font-bold text-[var(--text-primary)]">
                Histórico de Memória RAM (%)
              </h3>
              <p className="text-xs text-[var(--text-muted)]">
                Amostras reais desta sessão · Fonte: {systemInfo?.ram.source ?? 'API local'}
              </p>
            </div>
            <span className="font-mono-tabular text-sm font-semibold text-[#FF9A24]">
              {ramUsage !== null ? `${ramUsage}%` : 'INDISPONÍVEL'}
            </span>
          </div>
          <LineChart
            data={ramSeries}
            unit="%"
            color="#FF9A24"
            emptyMessage="Aguardando amostras de memória..."
          />
        </section>
      </div>

      {/* Shortcuts & Recent Activity */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <section className="xl:col-span-2 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display text-xl font-bold text-[var(--text-primary)]">
              Atalhos de ferramentas
            </h3>
            <span className="text-xs text-[var(--text-muted)]">Acesso direto</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {quickActions.map((action) => {
              const Icon = action.icon;
              return (
                <button
                  key={action.id}
                  type="button"
                  onClick={() => onNavigate(action.id)}
                  className="group flex flex-col items-start gap-2.5 p-4 rounded-xl bg-[var(--bg-surface-elevated)] border border-[var(--border-subtle)] hover:border-[#FF7900]/60 transition-colors text-left cursor-pointer"
                >
                  <div className="w-9 h-9 rounded-lg bg-[#FF7900]/12 text-[#FF7900] flex items-center justify-center">
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="w-full">
                    <div className="flex items-center justify-between text-sm font-semibold text-[var(--text-primary)]">
                      <span>{action.title}</span>
                      <ArrowRight className="w-3.5 h-3.5 text-[var(--text-muted)] group-hover:text-[#FF7900] group-hover:translate-x-0.5 transition-all" />
                    </div>
                    <p className="text-xs text-[var(--text-muted)] mt-0.5">
                      {action.desc}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        <section className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-5 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display text-xl font-bold text-[var(--text-primary)]">
              Atividade recente
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('history')}
              className="text-xs font-medium text-[#FF9A24] hover:underline cursor-pointer"
            >
              Ver tudo
            </button>
          </div>
          {recentHistory.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-8 text-xs text-[var(--text-muted)]">
              <p>Nenhuma atividade registrada ainda.</p>
              <button
                type="button"
                onClick={() => onNavigate('ping')}
                className="mt-3 text-[#FF9A24] font-medium hover:underline cursor-pointer"
              >
                Executar primeiro teste de ping
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-[var(--border-subtle)] text-xs">
              {recentHistory.slice(0, 5).map((entry) => (
                <li key={entry.id} className="py-3 first:pt-0 last:pb-0">
                  <div className="font-medium text-[var(--text-primary)] truncate">
                    {entry.title}
                  </div>
                  <div className="text-[var(--text-muted)] mt-0.5 truncate">
                    {entry.summary}
                  </div>
                  <div className="text-[11px] font-mono-tabular text-[var(--text-muted)] mt-1">
                    {formatDateTime(entry.timestamp)}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
