import { Flame, Handshake, Megaphone, Link2 } from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';

export function Partners() {
  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <p className="text-xs text-[var(--text-muted)]">
          Official Partners · Colaboração oficial
        </p>
        <h2 className="font-display text-3xl font-extrabold text-[var(--text-primary)] mt-1">
          Parceria Oficial
        </h2>
        <p className="text-sm text-[var(--text-secondary)] mt-1">
          Apresentação oficial das marcas integradas ao ecossistema ORAGE BOOST.
        </p>
      </div>

      {/* Hero Collaboration Banner */}
      <section className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-6 sm:p-10 relative overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 -top-24 h-64 bg-[#FF7900]/10 blur-[100px]"
        />
        <div className="relative flex flex-col items-center text-center gap-6">
          <div className="flex flex-wrap items-center justify-center gap-5 sm:gap-8">
            <div className="flex flex-col items-center gap-2">
              <BrandLogo size="lg" className="rounded-2xl border border-[#FF7900]/40" />
              <span className="font-display text-lg font-extrabold tracking-wide text-[var(--text-primary)]">
                ORAGE <span className="text-[#FF7900]">BOOST</span>
              </span>
            </div>

            <div className="flex flex-col items-center justify-center">
              <span className="font-display text-3xl font-extrabold text-[#FF7900]">×</span>
              <Handshake className="w-4 h-4 text-[var(--text-muted)] mt-1" />
            </div>

            <div className="flex flex-col items-center gap-2">
              <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-[#FF9A24] to-[#D95500] border border-white/15 flex items-center justify-center shadow-lg">
                <Flame className="w-9 h-9 text-[#0A0A0A]" strokeWidth={2.4} />
              </div>
              <span className="font-display text-lg font-extrabold tracking-wide text-[var(--text-primary)]">
                LARANJA <span className="text-[#FF9A24]">SENSI</span>
              </span>
            </div>
          </div>

          <div className="max-w-2xl">
            <h3 className="font-display text-2xl sm:text-3xl font-extrabold text-[var(--text-primary)]">
              ORAGE BOOST × LARANJA SENSI
            </h3>
            <p className="text-sm text-[var(--text-secondary)] mt-2 leading-relaxed">
              União focada em diagnóstico transparente, organização de desempenho para computador e celular e recomendações legítimas de sensibilidade para a comunidade gamer.
            </p>
          </div>
        </div>
      </section>

      {/* Partner Descriptions */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <article className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-6 space-y-3">
          <div className="text-xs text-[#FF9A24] font-medium">Plataforma de Desempenho</div>
          <h3 className="font-display text-2xl font-bold text-[var(--text-primary)]">
            ORAGE BOOST
          </h3>
          <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
            Plataforma multiplataforma de otimização segura, monitoramento de recursos de hardware, diagnóstico de conexão, monitor de tela/Hz e treinamento de mira para Windows e Android.
          </p>
        </article>

        <article className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-6 space-y-3">
          <div className="text-xs text-[#FF9A24] font-medium">Conteúdo &amp; Sensibilidade</div>
          <h3 className="font-display text-2xl font-bold text-[var(--text-primary)]">
            LARANJA SENSI
          </h3>
          <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
            Parceiro oficial de ferramentas e conteúdos educativos de sensibilidade para Free Fire, ajudando jogadores a encontrar ajustes confortáveis sem modificações indevidas no jogo.
          </p>
        </article>
      </div>

      {/* Reserved areas (honest placeholders without fabricated URLs) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <section className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-6 space-y-3">
          <div className="flex items-center gap-2 text-[var(--text-primary)] font-semibold text-sm">
            <Link2 className="w-4 h-4 text-[#FF7900]" />
            <span>Links oficiais</span>
          </div>
          <p className="text-xs text-[var(--text-muted)] leading-relaxed">
            Nenhum link comercial ou rede social externa foi configurado nesta versão local. Os canais oficiais poderão ser adicionados quando divulgados pelas marcas.
          </p>
        </section>

        <section className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-6 space-y-3">
          <div className="flex items-center gap-2 text-[var(--text-primary)] font-semibold text-sm">
            <Megaphone className="w-4 h-4 text-[#FF7900]" />
            <span>Novidades da parceria</span>
          </div>
          <p className="text-xs text-[var(--text-muted)] leading-relaxed">
            Área reservada para comunicados oficiais, atualizações conjuntas e novos conteúdos educativos de sensibilidade e desempenho.
          </p>
        </section>
      </div>
    </div>
  );
}
