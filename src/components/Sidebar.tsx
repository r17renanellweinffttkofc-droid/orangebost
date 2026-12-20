import { NAV_ITEMS } from '../data/navItems';
import { PageId, PlatformCapabilities } from '../types';
import { BrandLogo } from './BrandLogo';

interface SidebarProps {
  activePage: PageId;
  onSelectPage: (page: PageId) => void;
  capabilities: PlatformCapabilities;
}

const SECTION_LABELS: Record<'main' | 'tools' | 'system', string> = {
  main: 'Desempenho',
  tools: 'Precisão & Sensi',
  system: 'Sistema',
};

export function Sidebar({ activePage, onSelectPage, capabilities }: SidebarProps) {
  const sections: Array<'main' | 'tools' | 'system'> = ['main', 'tools', 'system'];

  return (
    <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 lg:fixed lg:inset-y-0 lg:left-0 bg-[var(--bg-surface)] border-r border-[var(--border-subtle)] z-30">
      <div className="flex items-center gap-3 px-5 py-5 border-b border-[var(--border-subtle)]">
        <BrandLogo size="sm" className="rounded-lg" />
        <div className="min-w-0">
          <div className="font-display text-xl font-extrabold tracking-wide leading-none text-[var(--text-primary)] whitespace-nowrap">
            ORAGE <span className="text-[#FF7900]">BOOST</span>
          </div>
          <div className="text-[11px] text-[var(--text-muted)] mt-1 truncate">
            Gaming Performance
          </div>
        </div>
      </div>

      <nav
        aria-label="Navegação principal"
        className="flex-1 overflow-y-auto px-3 py-4 space-y-5"
      >
        {sections.map((section) => {
          const items = NAV_ITEMS.filter((item) => item.section === section);
          return (
            <div key={section} className="space-y-1">
              <div className="px-3 pb-1 text-[11px] font-semibold tracking-wider text-[var(--text-muted)]">
                {SECTION_LABELS[section]}
              </div>
              {items.map((item) => {
                const Icon = item.icon;
                const isActive = activePage === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onSelectPage(item.id)}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors duration-150 whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF7900] ${
                      isActive
                        ? 'bg-[#FF7900] text-[#0A0A0A] font-semibold shadow-sm'
                        : 'text-[var(--text-secondary)] hover:bg-black/5 dark:hover:bg-white/5 hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        isActive ? 'text-[#0A0A0A]' : 'text-[var(--text-muted)]'
                      }`}
                      strokeWidth={isActive ? 2.4 : 1.9}
                    />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>
          );
        })}
      </nav>

      <div className="px-5 py-3.5 border-t border-[var(--border-subtle)] text-[11px] text-[var(--text-muted)] space-y-0.5">
        <div className="truncate text-[var(--text-secondary)] font-medium">
          {capabilities.label}
        </div>
        <div>Versão 1.0.0 · × Laranja Sensi</div>
      </div>
    </aside>
  );
}
