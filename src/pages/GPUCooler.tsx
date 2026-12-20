import { Fan, Info, RefreshCw, Thermometer } from 'lucide-react';
import { LineChart, type ChartPoint } from '../components/LineChart';
import { RadialGauge } from '../components/RadialGauge';
import { SystemInfo } from '../types';
import { formatTime } from '../utils/format';

interface GPUCoolerProps {
  systemInfo: SystemInfo | null;
  gpuTempSeries: ChartPoint[];
  loading: boolean;
  onRefresh: () => void;
}

const COOLING_TIPS = [
  {
    title: 'Reduzir qualidade gráfica pesada',
    desc: 'Sombras ultra, anti-aliasing alto e pós-processamento elevam a carga e temperatura da GPU durante partidas longas.',
  },
  {
    title: 'Fechar aplicativos com aceleração gráfica',
    desc: 'Abas com vídeo, overlays e gravadores em segundo plano mantêm a GPU ocupada mesmo fora do jogo.',
  },
  {
    title: 'Melhorar ventilação e fluxo de ar',
    desc: 'Mantenha o gabinete ou notebook em superfície rígida e evite obstruir entradas e saídas de ar.',
  },
  {
    title: 'Verificar ventoinhas e poeira',
    desc: 'Inspecione regularmente filtros de poeira e verifique se as ventoinhas giram livremente sob carga.',
  },
];

export function GPUCooler({
  systemInfo,
  gpuTempSeries,
  loading,
  onRefresh,
}: GPUCoolerProps) {
  const gpu = systemInfo?.gpu;
  const hasTemp = gpu?.available && gpu.temperatureC !== null;
  const hasVram = gpu?.available && gpu.memoryUsedMB !== null && gpu.memoryTotalMB !== null;

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs text-[var(--text-muted)]">
            GPU Cooler · Monitoramento térmico e boas práticas
          </p>
          <h2 className="font-display text-3xl font-extrabold text-[var(--text-primary)] mt-1">
            Monitoramento da GPU
          </h2>
          <p className="text-sm text-[var(--text-secondary)] mt-1 max-w-2xl">
            Acompanhe temperatura, uso e memória de vídeo quando o hardware e os drivers expõem essas leituras.
          </p>
        </div>
        <button
          type="button"
          onClick={onRefresh}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#FF7900] hover:bg-[#FF9A24] disabled:opacity-60 text-[#0A0A0A] text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          <span>Atualizar GPU</span>
        </button>
      </div>

      {/* Transparency notice */}
      <div className="rounded-xl border border-[#FF7900]/30 bg-[#FF7900]/8 p-4 flex items-start gap-3">
        <Info className="w-5 h-5 text-[#FF7900] shrink-0 mt-0.5" />
        <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
          <strong className="text-[var(--text-primary)]">Aviso importante:</strong> Nenhum software consegue resfriar fisicamente uma placa de vídeo. O ORAGE BOOST não altera voltagem, clock ou configurações de overclock automaticamente.
        </p>
      </div>

      {/* GPU Gauges & Specs */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 items-center">
            <RadialGauge
              label="Temperatura"
              value={hasTemp ? gpu!.temperatureC : null}
              unit="°C"
              subtitle={hasTemp ? 'Leitura real do sensor' : 'Sensor não disponível'}
              size={190}
            />
            <RadialGauge
              label="Utilização GPU"
              value={gpu?.available ? gpu.usagePercent : null}
              unit="%"
              subtitle={gpu?.name || 'Sem GPU detectada'}
              size={190}
            />
          </div>

          <div className="mt-6 pt-5 border-t border-[var(--border-subtle)] grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <div className="text-[var(--text-muted)]">Placa de vídeo</div>
              <div className="text-[var(--text-primary)] font-medium mt-0.5">
                {gpu?.name || 'INDISPONÍVEL'}
              </div>
            </div>
            <div>
              <div className="text-[var(--text-muted)]">Driver gráfico</div>
              <div className="text-[var(--text-primary)] font-mono-tabular font-medium mt-0.5">
                {gpu?.driverVersion || 'INDISPONÍVEL'}
              </div>
            </div>
            <div>
              <div className="text-[var(--text-muted)]">Memória gráfica (VRAM)</div>
              <div className="text-[var(--text-primary)] font-mono-tabular font-medium mt-0.5">
                {hasVram ? `${gpu!.memoryUsedMB} / ${gpu!.memoryTotalMB} MB` : 'INDISPONÍVEL'}
              </div>
            </div>
            <div>
              <div className="text-[var(--text-muted)]">Fonte / Horário</div>
              <div className="text-[var(--text-primary)] font-medium mt-0.5">
                {gpu?.source ?? 'Aguardando'} · {formatTime(systemInfo?.timestamp)}
              </div>
            </div>
          </div>
        </div>

        <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 text-[#FF9A24] text-sm font-semibold">
              <Thermometer className="w-4 h-4" />
              <span>Estado da leitura</span>
            </div>
            <p className="text-sm text-[var(--text-primary)] font-semibold mt-3">
              {hasTemp ? 'Sensor NVIDIA ativo' : 'Temperatura indisponível neste ambiente'}
            </p>
            <p className="text-xs text-[var(--text-secondary)] mt-2 leading-relaxed">
              {hasTemp
                ? 'Os dados abaixo refletem diretamente a saída do utilitário oficial nvidia-smi.'
                : 'No navegador, em Android ou em máquinas sem driver NVIDIA (nvidia-smi), não há acesso seguro ao sensor térmico da GPU. Por transparência, nenhum valor é inventado.'}
            </p>
          </div>

          <div className="mt-6 pt-4 border-t border-[var(--border-subtle)] flex items-center gap-2 text-xs text-[var(--text-muted)]">
            <Fan className="w-4 h-4 text-[#FF7900]" />
            <span>No Windows com NVIDIA, instale o app desktop EXE para leituras locais.</span>
          </div>
        </div>
      </div>

      {/* Temperature Chart */}
      <section className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-5">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-display text-xl font-bold text-[var(--text-primary)]">
            Gráfico de temperatura (°C)
          </h3>
          <span className="font-mono-tabular text-xs text-[var(--text-muted)]">
            {hasTemp ? `${gpu!.temperatureC} °C atual` : 'INDISPONÍVEL'}
          </span>
        </div>
        <LineChart
          data={gpuTempSeries}
          unit="°C"
          color="#FF7900"
          emptyMessage="Temperatura indisponível neste dispositivo — nenhuma curva simulada é exibida."
        />
      </section>

      {/* Recommendations */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {COOLING_TIPS.map((tip, i) => (
          <div
            key={tip.title}
            className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-5"
          >
            <div className="text-xs font-mono-tabular text-[#FF9A24]">0{i + 1}</div>
            <h4 className="text-sm font-semibold text-[var(--text-primary)] mt-1">
              {tip.title}
            </h4>
            <p className="text-xs text-[var(--text-secondary)] mt-1.5 leading-relaxed">
              {tip.desc}
            </p>
          </div>
        ))}
      </section>
    </div>
  );
}
