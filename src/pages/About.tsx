import { CheckCircle2, MinusCircle, ShieldCheck } from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { PlatformCapabilities } from '../types';

interface AboutProps {
  capabilities: PlatformCapabilities;
}

const PLATFORM_MATRIX = [
  { feature: 'Dashboard com CPU, RAM e Disco', win: true, android: false, web: true },
  { feature: 'Temperatura da GPU (quando suportada)', win: true, android: false, web: true },
  { feature: 'Limpeza segura de temporários (%TEMP%)', win: true, android: false, web: false },
  { feature: 'Encerramento seguro de processos', win: true, android: false, web: false },
  { feature: 'Ping Test real (latência / perda)', win: true, android: true, web: true },
  { feature: 'FPS Monitor (explicação FPS vs Hz)', win: true, android: true, web: true },
  { feature: 'Calibrar Mira (4 modos)', win: true, android: true, web: true },
  { feature: 'Gerador de Sensi + Perfis salvos', win: true, android: true, web: true },
  { feature: 'Guia de Precisão e Histórico local', win: true, android: true, web: true },
];

export function About({ capabilities }: AboutProps) {
  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <p className="text-xs text-[var(--text-muted)]">
          About · Informações do projeto
        </p>
        <h2 className="font-display text-3xl font-extrabold text-[var(--text-primary)] mt-1">
          Sobre o ORAGE BOOST
        </h2>
      </div>

      {/* Hero Info Card */}
      <section className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-6 flex flex-col sm:flex-row items-center sm:items-start gap-6">
        <BrandLogo size="lg" className="rounded-2xl" />
        <div className="text-center sm:text-left space-y-2">
          <h3 className="font-display text-3xl font-extrabold text-[var(--text-primary)]">
            ORAGE <span className="text-[#FF7900]">BOOST</span>
          </h3>
          <p className="text-xs font-mono-tabular text-[var(--text-muted)]">
            Versão 1.0.0 · Parceria oficial: LARANJA SENSI · Ambiente atual: {capabilities.label}
          </p>
          <p className="text-sm text-[var(--text-secondary)] max-w-2xl leading-relaxed">
            Software multiplataforma desenvolvido com React, TypeScript, Vite, Electron (Windows 10/11 64 bits) e Capacitor (Android). Focado em diagnóstico honesto, segurança operacional e treinamento legítimo de mira e sensibilidade.
          </p>
        </div>
      </section>

      {/* Platform Capability Matrix */}
      <section className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] overflow-hidden">
        <div className="p-5 border-b border-[var(--border-subtle)]">
          <h3 className="font-display text-xl font-bold text-[var(--text-primary)]">
            Disponibilidade real por plataforma
          </h3>
          <p className="text-xs text-[var(--text-muted)] mt-0.5">
            Recursos protegidos pelo sistema operacional não são simulados em plataformas sem suporte.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[var(--border-subtle)] text-[var(--text-muted)]">
                <th className="py-3 px-5 font-medium">Funcionalidade</th>
                <th className="py-3 px-4 font-medium text-center">Windows (EXE)</th>
                <th className="py-3 px-4 font-medium text-center">Android (APK)</th>
                <th className="py-3 px-5 font-medium text-center">Web Preview</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {PLATFORM_MATRIX.map((row) => (
                <tr key={row.feature} className="hover:bg-white/[0.02]">
                  <td className="py-3 px-5 text-[var(--text-primary)]">{row.feature}</td>
                  <td className="py-3 px-4 text-center">
                    {row.win ? (
                      <CheckCircle2 className="w-4 h-4 text-[#FF7900] mx-auto" />
                    ) : (
                      <MinusCircle className="w-4 h-4 text-[var(--text-muted)] mx-auto" />
                    )}
                  </td>
                  <td className="py-3 px-4 text-center">
                    {row.android ? (
                      <CheckCircle2 className="w-4 h-4 text-[#FF7900] mx-auto" />
                    ) : (
                      <MinusCircle className="w-4 h-4 text-[var(--text-muted)] mx-auto" />
                    )}
                  </td>
                  <td className="py-3 px-5 text-center">
                    {row.web ? (
                      <CheckCircle2 className="w-4 h-4 text-[#FF9A24] mx-auto" />
                    ) : (
                      <MinusCircle className="w-4 h-4 text-[var(--text-muted)] mx-auto" />
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Fair Play & Security Statement */}
      <section className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-6 space-y-3">
        <div className="flex items-center gap-2 text-[#FF7900] font-semibold text-sm">
          <ShieldCheck className="w-5 h-5" />
          <span>Compromisso com Jogo Limpo e Segurança</span>
        </div>
        <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
          O ORAGE BOOST não contém aimbot, mira automática, boneco lento, FOV externo, desbloqueio artificial de 240 FPS, manipulação de memória, injeção de código ou bypass de anticheat. Também nunca desativa antivírus, firewall ou Windows Defender.
        </p>
      </section>
    </div>
  );
}
