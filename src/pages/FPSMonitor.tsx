import { useEffect, useState } from 'react';
import { Gauge, Info, Monitor } from 'lucide-react';
import { LineChart, type ChartPoint } from '../components/LineChart';
import { SystemInfo } from '../types';

interface FPSMonitorProps {
  systemInfo: SystemInfo | null;
}

const REFRESH_GUIDE = [
  {
    rate: '60 FPS / 60 Hz',
    desc: 'Padrão de monitores e celulares básicos. Bom para jogos casuais, mas apresenta maior tempo entre quadros (16,7 ms).',
  },
  {
    rate: '120 FPS / 120 Hz',
    desc: 'Metade do tempo entre quadros (8,3 ms). Muito comum em celulares intermediários/avançados e monitores gamer de entrada.',
  },
  {
    rate: '144 FPS / 144 Hz',
    desc: 'Referência popular no PC (6,9 ms). Melhora fluidez visual e clareza em movimentos rápidos da mira.',
  },
  {
    rate: '165 FPS / 165 Hz',
    desc: 'Pequeno ganho adicional sobre 144 Hz (6,0 ms), útil quando o hardware sustenta quadros estáveis.',
  },
  {
    rate: '240 FPS / 240 Hz',
    desc: 'Alto nível competitivo (4,2 ms). Exige monitor realmente de 240 Hz e GPU/CPU capazes de entregar essa taxa.',
  },
];

export function FPSMonitor({ systemInfo }: FPSMonitorProps) {
  const [measuredHz, setMeasuredHz] = useState<number | null>(null);
  const [hzHistory, setHzHistory] = useState<ChartPoint[]>([]);

  // Real browser requestAnimationFrame refresh rate measurement (screen cadence, NOT in-game FPS)
  useEffect(() => {
    let rafId = 0;
    let frames = 0;
    let start = performance.now();

    const tick = (now: number) => {
      frames += 1;
      const elapsed = now - start;
      if (elapsed >= 1000) {
        const fps = Math.round((frames * 1000) / elapsed);
        setMeasuredHz(fps);
        const timeLabel = new Date().toLocaleTimeString('pt-BR', {
          minute: '2-digit',
          second: '2-digit',
        });
        setHzHistory((prev) => [...prev.slice(-14), { label: timeLabel, value: fps }]);
        frames = 0;
        start = now;
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const screenRes = `${window.screen.width} × ${window.screen.height}`;
  const pixelRatio = window.devicePixelRatio || 1;

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <p className="text-xs text-[var(--text-muted)]">
          FPS Monitor · Tela, Hz e desempenho real
        </p>
        <h2 className="font-display text-3xl font-extrabold text-[var(--text-primary)] mt-1">
          FPS Monitor &amp; Display
        </h2>
        <p className="text-sm text-[var(--text-secondary)] mt-1 max-w-2xl">
          Entenda a diferença entre quadros renderizados (FPS) e a taxa de atualização física da sua tela (Hz).
        </p>
      </div>

      {/* Honest Disclaimer */}
      <div className="rounded-xl border border-[#FF7900]/30 bg-[#FF7900]/8 p-4 flex items-start gap-3">
        <Info className="w-5 h-5 text-[#FF7900] shrink-0 mt-0.5" />
        <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
          <strong className="text-[var(--text-primary)]">Transparência total:</strong> O ORAGE BOOST não desbloqueia 240 FPS artificialmente, não altera arquivos do Free Fire e não afirma que uma tela de 60 Hz exibe 240 Hz. O FPS interno do jogo está <strong className="text-[var(--text-primary)]">INDISPONÍVEL</strong> sem overlay/captura externa compatível.
        </p>
      </div>

      {/* Telemetry cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-5">
          <div className="text-xs text-[var(--text-muted)]">FPS do jogo</div>
          <div className="font-mono-tabular text-xl font-bold text-[var(--text-muted)] mt-1.5">
            INDISPONÍVEL
          </div>
          <div className="text-[11px] text-[var(--text-muted)] mt-1">
            Sem fonte de leitura do jogo
          </div>
        </div>
        <div className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-5">
          <div className="text-xs text-[var(--text-muted)]">Cadência da tela (rAF)</div>
          <div className="font-mono-tabular text-2xl font-bold text-[#FF7900] mt-1">
            {measuredHz !== null ? `${measuredHz} Hz` : 'Medindo...'}
          </div>
          <div className="text-[11px] text-[var(--text-muted)] mt-1">
            Estimativa real via navegador
          </div>
        </div>
        <div className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-5">
          <div className="text-xs text-[var(--text-muted)]">Resolução da tela</div>
          <div className="font-mono-tabular text-xl font-bold text-[var(--text-primary)] mt-1.5">
            {screenRes}
          </div>
          <div className="text-[11px] text-[var(--text-muted)] mt-1">
            Escala DPR: {pixelRatio.toFixed(2)}×
          </div>
        </div>
        <div className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-5">
          <div className="text-xs text-[var(--text-muted)]">CPU / RAM / GPU</div>
          <div className="font-mono-tabular text-sm font-semibold text-[var(--text-primary)] mt-2">
            {systemInfo?.cpu.usagePercent !== null && systemInfo?.cpu.usagePercent !== undefined
              ? `${systemInfo.cpu.usagePercent}%`
              : '—'}{' '}
            / {systemInfo?.ram.usedPercent ?? '—'}% /{' '}
            {systemInfo?.gpu.available && systemInfo.gpu.usagePercent !== null
              ? `${systemInfo.gpu.usagePercent}%`
              : 'N/D'}
          </div>
          <div className="text-[11px] text-[var(--text-muted)] mt-1">
            Temp GPU:{' '}
            {systemInfo?.gpu.available && systemInfo.gpu.temperatureC !== null
              ? `${systemInfo.gpu.temperatureC} °C`
              : 'INDISPONÍVEL'}
          </div>
        </div>
      </div>

      {/* Refresh cadence chart */}
      <section className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-5">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Gauge className="w-4 h-4 text-[#FF7900]" />
            <h3 className="font-display text-xl font-bold text-[var(--text-primary)]">
              Estabilidade da taxa de atualização da janela (Hz)
            </h3>
          </div>
          <span className="text-xs text-[var(--text-muted)]">requestAnimationFrame</span>
        </div>
        <LineChart
          data={hzHistory}
          unit=" Hz"
          color="#FF9A24"
          emptyMessage="Coletando amostras da taxa de atualização do seu monitor..."
        />
      </section>

      {/* FPS vs Hz explanation */}
      <section className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Monitor className="w-5 h-5 text-[#FF7900]" />
          <h3 className="font-display text-2xl font-bold text-[var(--text-primary)]">
            Qual a diferença entre FPS e Hz?
          </h3>
        </div>
        <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
          <strong className="text-[var(--text-primary)]">FPS (Frames Per Second)</strong> é quantas imagens seu computador ou celular consegue desenhar por segundo.{' '}
          <strong className="text-[var(--text-primary)]">Hz (Hertz)</strong> é quantas vezes por segundo sua tela consegue atualizar fisicamente a imagem. Se o jogo roda a 240 FPS em uma tela de 60 Hz, você continua vendo no máximo 60 atualizações reais por segundo.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 pt-2">
          {REFRESH_GUIDE.map((item) => (
            <div
              key={item.rate}
              className="rounded-xl bg-[var(--bg-surface-elevated)] border border-[var(--border-subtle)] p-4"
            >
              <div className="font-mono-tabular text-sm font-semibold text-[#FF9A24]">
                {item.rate}
              </div>
              <p className="text-xs text-[var(--text-secondary)] mt-1.5 leading-relaxed">
                {item.desc}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
