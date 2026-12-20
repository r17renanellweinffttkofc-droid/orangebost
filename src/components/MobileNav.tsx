import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { NAV_ITEMS } from '../data/navItems';
import { PageId } from '../types';

interface MobileNavProps {
  activePage: PageId;
  onSelectPage: (page: PageId) => void;
}

const PRIMARY_MOBILE_IDS: PageId[] = ['dashboard', 'ping', 'aim', 'sensi'];

export function MobileNav({ activePage, onSelectPage }: MobileNavProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const primaryItems = NAV_ITEMS.filter((item) => PRIMARY_MOBILE_IDS.includes(item.id));
  const isSecondaryActive = !PRIMARY_MOBILE_IDS.includes(activePage);

  const handlePick = (id: PageId) => {
    onSelectPage(id);
    setDrawerOpen(false);
  };

  return (
    <>
      <nav
        aria-label="Navegação móvel"
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-[var(--bg-surface)]/95 backdrop-blur-md border-t border-[var(--border-subtle)] pb-safe"
      >
        <div className="grid grid-cols-5 h-15">
          {primaryItems.map((item) => {
            const Icon = item.icon;
            const active = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handlePick(item.id)}
                className={`flex flex-col items-center justify-center gap-1 min-h-[48px] text-[11px] font-medium transition-colors cursor-pointer ${
                  active ? 'text-[#FF7900]' : 'text-[var(--text-muted)]'
                }`}
              >
                <Icon className="w-5 h-5" strokeWidth={active ? 2.4 : 1.9} />
                <span className="whitespace-nowrap">{item.shortLabel}</span>
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className={`flex flex-col items-center justify-center gap-1 min-h-[48px] text-[11px] font-medium transition-colors cursor-pointer ${
              isSecondaryActive || drawerOpen ? 'text-[#FF7900]' : 'text-[var(--text-muted)]'
            }`}
            aria-label="Abrir todos os módulos"
          >
            <Menu className="w-5 h-5" strokeWidth={isSecondaryActive ? 2.4 : 1.9} />
            <span className="whitespace-nowrap">Mais</span>
          </button>
        </div>
      </nav>

      {drawerOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex flex-col justify-end bg-black/70 backdrop-blur-sm">
          <div
            className="flex-1"
            onClick={() => setDrawerOpen(false)}
            aria-hidden="true"
          />
          <div className="bg-[var(--bg-surface)] border-t border-[var(--border-subtle)] rounded-t-3xl max-h-[82vh] flex flex-col animate-fade-in">
            <div className="w-10 h-1 rounded-full bg-white/20 mx-auto mt-3" />
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-[var(--border-subtle)]">
              <h2 className="font-display text-xl font-bold tracking-wide text-[var(--text-primary)]">
                Todos os módulos
              </h2>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="w-10 h-10 flex items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-white/5 cursor-pointer"
                aria-label="Fechar menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2.5 p-4 overflow-y-auto pb-safe">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activePage === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handlePick(item.id)}
                    className={`flex items-center gap-3 px-4 py-3.5 rounded-xl text-left text-sm font-medium min-h-[48px] transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#FF7900] text-[#0A0A0A] font-semibold'
                        : 'bg-[var(--bg-surface-elevated)] text-[var(--text-secondary)] border border-[var(--border-subtle)]'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
