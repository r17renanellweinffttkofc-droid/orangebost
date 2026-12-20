import { useMemo, useState } from 'react';
import { History as HistoryIcon, Trash2 } from 'lucide-react';
import { ConfirmModal } from '../components/ConfirmModal';
import { HistoryEntry, HistoryEntryType } from '../types';
import { formatDateTime } from '../utils/format';

interface HistoryProps {
  entries: HistoryEntry[];
  onDeleteEntry: (id: string) => void;
  onClearAll: () => void;
}

const TYPE_LABELS: Record<'all' | HistoryEntryType, string> = {
  all: 'Todos',
  optimizer: 'Otimização',
  cleanup: 'Limpeza',
  antilag: 'Anti-Lag',
  ping: 'Ping Test',
  aim: 'Calibrar Mira',
  sensi: 'Sensi',
};

export function History({ entries, onDeleteEntry, onClearAll }: HistoryProps) {
  const [filter, setFilter] = useState<'all' | HistoryEntryType>('all');
  const [confirmClear, setConfirmClear] = useState(false);

  const filtered = useMemo(() => {
    if (filter === 'all') return entries;
    return entries.filter((entry) => entry.type === filter);
  }, [entries, filter]);

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs text-[var(--text-muted)]">
            History · Armazenamento 100% local
          </p>
          <h2 className="font-display text-3xl font-extrabold text-[var(--text-primary)] mt-1">
            Histórico de Atividades
          </h2>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            Registros de análises, testes de ping, sessões de mira, limpezas e perfis salvos neste dispositivo.
          </p>
        </div>

        <button
          type="button"
          disabled={entries.length === 0}
          onClick={() => setConfirmClear(true)}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-red-500/35 text-red-400 hover:bg-red-500/10 disabled:opacity-40 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
        >
          <Trash2 className="w-3.5 h-3.5" />
          <span>Limpar histórico</span>
        </button>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {(Object.keys(TYPE_LABELS) as Array<'all' | HistoryEntryType>).map((key) => (
          <button
            key={key}
            type="button"
            onClick={() => setFilter(key)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer transition-colors ${
              filter === key
                ? 'bg-[#FF7900] text-[#0A0A0A] font-semibold'
                : 'bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            {TYPE_LABELS[key]}
          </button>
        ))}
      </div>

      <section className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] overflow-hidden">
        {filtered.length === 0 ? (
          <div className="py-16 flex flex-col items-center justify-center text-center gap-2 px-4">
            <HistoryIcon className="w-9 h-9 text-[var(--text-muted)]" />
            <p className="text-sm text-[var(--text-secondary)]">
              Nenhum registro encontrado.
            </p>
            <p className="text-xs text-[var(--text-muted)]">
              Execute uma análise, teste de ping, treino de mira ou salve uma sensibilidade para acompanhar sua evolução.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[var(--border-subtle)]">
            {filtered.map((entry) => (
              <div
                key={entry.id}
                className="p-4 px-5 flex items-start justify-between gap-4 hover:bg-white/[0.02]"
              >
                <div className="min-w-0">
                  <div className="text-xs text-[#FF9A24] font-medium">
                    {TYPE_LABELS[entry.type]} · {formatDateTime(entry.timestamp)}
                  </div>
                  <div className="text-sm font-semibold text-[var(--text-primary)] mt-0.5">
                    {entry.title}
                  </div>
                  <div className="text-xs text-[var(--text-secondary)] mt-0.5">
                    {entry.summary}
                  </div>
                  {entry.detail && (
                    <div className="text-[11px] text-[var(--text-muted)] mt-1">
                      {entry.detail}
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => onDeleteEntry(entry.id)}
                  className="p-2 rounded-lg text-[var(--text-muted)] hover:text-red-400 hover:bg-red-500/10 cursor-pointer shrink-0"
                  aria-label="Excluir registro"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      <ConfirmModal
        open={confirmClear}
        title="Limpar todo o histórico?"
        description="Todos os registros exibidos nesta tela serão apagados permanentemente do armazenamento local deste dispositivo."
        confirmLabel="Apagar tudo"
        destructive
        onConfirm={() => {
          onClearAll();
          setConfirmClear(false);
        }}
        onCancel={() => setConfirmClear(false)}
      />
    </div>
  );
}
