import { useMemo, useState } from 'react';
import { Bookmark, BookmarkCheck, Search } from 'lucide-react';
import { PRECISION_TIPS, type PrecisionTip } from '../data/precisionTips';

interface PrecisionGuideProps {
  favoriteIds: string[];
  onToggleFavorite: (tipId: string) => void;
}

const CATEGORIES: Array<'Todas' | 'Favoritas' | PrecisionTip['category']> = [
  'Todas',
  'Favoritas',
  'Sensibilidade',
  'Mouse & DPI',
  'Windows',
  'Treino',
  'Mobile',
];

export function PrecisionGuide({ favoriteIds, onToggleFavorite }: PrecisionGuideProps) {
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>('Todas');
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return PRECISION_TIPS.filter((tip) => {
      if (category === 'Favoritas' && !favoriteIds.includes(tip.id)) return false;
      if (
        category !== 'Todas' &&
        category !== 'Favoritas' &&
        tip.category !== category
      ) {
        return false;
      }
      if (!q) return true;
      return (
        tip.title.toLowerCase().includes(q) ||
        tip.summary.toLowerCase().includes(q) ||
        tip.steps.some((s) => s.toLowerCase().includes(q))
      );
    });
  }, [category, favoriteIds, query]);

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <p className="text-xs text-[var(--text-muted)]">
          Precision Guide · Conteúdo educativo e legítimo
        </p>
        <h2 className="font-display text-3xl font-extrabold text-[var(--text-primary)] mt-1">
          Guia de Precisão
        </h2>
        <p className="text-sm text-[var(--text-secondary)] mt-1 max-w-2xl">
          Aprenda a configurar mouse, DPI, ponteiro do Windows e treinar consistência real. Favorite as dicas que você consulta com mais frequência.
        </p>
      </div>

      {/* Filters */}
      <div className="flex flex-col md:flex-row gap-3 md:items-center justify-between">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer transition-colors ${
                category === cat
                  ? 'bg-[#FF7900] text-[#0A0A0A] font-semibold'
                  : 'bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {cat}
              {cat === 'Favoritas' ? ` (${favoriteIds.length})` : ''}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-64 shrink-0">
          <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar dica..."
            className="w-full pl-9 pr-3 py-2 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[#FF7900]"
          />
        </div>
      </div>

      {/* Tip cards */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] py-14 text-center text-sm text-[var(--text-muted)]">
          Nenhuma dica encontrada para este filtro.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filtered.map((tip) => {
            const isFav = favoriteIds.includes(tip.id);
            return (
              <article
                key={tip.id}
                className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-5 flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="text-xs text-[var(--text-muted)]">
                        {tip.category} · {tip.level}
                      </div>
                      <h3 className="font-display text-xl font-bold text-[var(--text-primary)] mt-1">
                        {tip.title}
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => onToggleFavorite(tip.id)}
                      className={`p-2 rounded-lg transition-colors cursor-pointer shrink-0 ${
                        isFav
                          ? 'text-[#FF7900] bg-[#FF7900]/12'
                          : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-white/5'
                      }`}
                      aria-label={isFav ? 'Remover dos favoritos' : 'Favoritar dica'}
                    >
                      {isFav ? (
                        <BookmarkCheck className="w-4 h-4" />
                      ) : (
                        <Bookmark className="w-4 h-4" />
                      )}
                    </button>
                  </div>

                  <p className="text-xs text-[var(--text-secondary)] mt-2 leading-relaxed">
                    {tip.summary}
                  </p>

                  <ol className="mt-4 space-y-2 text-xs text-[var(--text-secondary)] list-decimal list-inside leading-relaxed">
                    {tip.steps.map((step, idx) => (
                      <li key={idx}>{step}</li>
                    ))}
                  </ol>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
