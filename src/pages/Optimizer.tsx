import { useState } from 'react';
import {
  CheckSquare,
  HardDrive,
  Search,
  ShieldAlert,
  ShieldCheck,
  Square,
  Trash2,
} from 'lucide-react';
import { ConfirmModal } from '../components/ConfirmModal';
import {
  executeSystemCleanup,
  scanSystemCleanup,
} from '../services/platform';
import {
  CleanupExecutionResult,
  CleanupScanResponse,
  PlatformCapabilities,
  SystemInfo,
} from '../types';
import { formatBytes, formatDateTime } from '../utils/format';

interface OptimizerProps {
  systemInfo: SystemInfo | null;
  capabilities: PlatformCapabilities;
  onLogHistory: (type: 'optimizer' | 'cleanup', title: string, summary: string, detail?: string) => void;
  onToast: (type: 'success' | 'error' | 'info' | 'warning', text: string) => void;
}

export function Optimizer({
  systemInfo,
  capabilities,
  onLogHistory,
  onToast,
}: OptimizerProps) {
  const [scanning, setScanning] = useState(false);
  const [cleaning, setCleaning] = useState(false);
  const [scanResult, setScanResult] = useState<CleanupScanResponse | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [executionReport, setExecutionReport] = useState<CleanupExecutionResult | null>(null);

  const handleScan = async () => {
    setScanning(true);
    setExecutionReport(null);
    try {
      const data = await scanSystemCleanup();
      setScanResult(data);
      const recommended = data.items
        .filter((i) => i.available && i.recommended)
        .map((i) => i.id);
      setSelectedIds(recommended);

      const totalReclaimable = data.items.reduce(
        (sum, item) => sum + (item.bytesReclaimable ?? 0),
        0
      );
      onLogHistory(
        'optimizer',
        'Análise do computador concluída',
        `Espaço potencial identificado: ${formatBytes(totalReclaimable)}`,
        `Fonte: ${data.source}`
      );
      onToast('success', 'Análise concluída com segurança.');
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Falha ao analisar o computador.');
    } finally {
      setScanning(false);
    }
  };

  const toggleItem = (id: string, available: boolean) => {
    if (!available) return;
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const selectedItems = (scanResult?.items ?? []).filter((item) =>
    selectedIds.includes(item.id)
  );
  const totalSelectedBytes = selectedItems.reduce(
    (sum, item) => sum + (item.bytesReclaimable ?? 0),
    0
  );

  const handleExecuteCleanup = async () => {
    setConfirmOpen(false);
    if (!scanResult?.canDeleteTempFiles) {
      onToast(
        'info',
        'A limpeza direta requer o aplicativo desktop Windows (Electron) instalado localmente.'
      );
      return;
    }
    setCleaning(true);
    try {
      const report = await executeSystemCleanup(selectedIds);
      setExecutionReport(report);
      const totalFreed = report.results.reduce((sum, r) => sum + r.freedBytes, 0);
      const totalRemoved = report.results.reduce((sum, r) => sum + r.removedFiles, 0);
      onLogHistory(
        'cleanup',
        'Limpeza segura executada',
        `${totalRemoved} arquivo(s) removido(s) · ${formatBytes(totalFreed)} liberado(s)`
      );
      onToast('success', `Limpeza finalizada: ${totalRemoved} arquivo(s) removido(s).`);
      const refreshed = await scanSystemCleanup();
      setScanResult(refreshed);
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Falha durante a limpeza.');
    } finally {
      setCleaning(false);
    }
  };

  const riskLabel = (risk: 'safe' | 'caution' | 'confirm') => {
    if (risk === 'safe') return 'Risco baixo';
    if (risk === 'caution') return 'Requer permissão';
    return 'Confirmação obrigatória';
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs text-[var(--text-muted)]">
            PC Optimizer · Diagnóstico e limpeza segura
          </p>
          <h2 className="font-display text-3xl font-extrabold text-[var(--text-primary)] mt-1">
            Otimização do Windows
          </h2>
          <p className="text-sm text-[var(--text-secondary)] mt-1 max-w-2xl">
            Identifique uso de recursos e arquivos temporários. O ORAGE BOOST nunca exclui documentos, fotos, vídeos, downloads ou arquivos do Free Fire.
          </p>
        </div>
        <button
          type="button"
          onClick={handleScan}
          disabled={scanning}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#FF7900] hover:bg-[#FF9A24] disabled:opacity-60 text-[#0A0A0A] text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Search className="w-4 h-4" />
          <span>{scanning ? 'Analisando...' : 'ANALISAR COMPUTADOR'}</span>
        </button>
      </div>

      {/* Live system summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-5">
          <div className="text-xs text-[var(--text-muted)]">Uso atual de CPU</div>
          <div className="font-mono-tabular text-2xl font-bold text-[var(--text-primary)] mt-1">
            {systemInfo?.cpu.usagePercent !== null && systemInfo?.cpu.usagePercent !== undefined
              ? `${systemInfo.cpu.usagePercent}%`
              : 'INDISPONÍVEL'}
          </div>
          <div className="text-xs text-[var(--text-muted)] mt-1 truncate">
            {systemInfo?.cpu.model ?? 'Sem leitura'}
          </div>
        </div>
        <div className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-5">
          <div className="text-xs text-[var(--text-muted)]">Memória RAM em uso</div>
          <div className="font-mono-tabular text-2xl font-bold text-[var(--text-primary)] mt-1">
            {systemInfo?.ram.usedPercent !== null && systemInfo?.ram.usedPercent !== undefined
              ? `${systemInfo.ram.usedPercent}%`
              : 'INDISPONÍVEL'}
          </div>
          <div className="text-xs text-[var(--text-muted)] mt-1 font-mono-tabular">
            {systemInfo
              ? `${formatBytes(systemInfo.ram.usedBytes)} / ${formatBytes(systemInfo.ram.totalBytes)}`
              : 'INDISPONÍVEL'}
          </div>
        </div>
        <div className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-5">
          <div className="text-xs text-[var(--text-muted)]">Espaço livre em disco</div>
          <div className="font-mono-tabular text-2xl font-bold text-[var(--text-primary)] mt-1">
            {formatBytes(systemInfo?.disk.freeBytes ?? null)}
          </div>
          <div className="text-xs text-[var(--text-muted)] mt-1 font-mono-tabular">
            Total: {formatBytes(systemInfo?.disk.totalBytes ?? null)}
          </div>
        </div>
      </div>

      {/* Safety Guarantee Banner */}
      <div className="rounded-xl border border-[#FF7900]/30 bg-[#FF7900]/8 p-4 flex items-start gap-3">
        <ShieldCheck className="w-5 h-5 text-[#FF7900] shrink-0 mt-0.5" />
        <div className="text-xs text-[var(--text-secondary)] leading-relaxed">
          <strong className="text-[var(--text-primary)]">Proteção ativa:</strong>{' '}
          {capabilities.canCleanTempFiles
            ? 'Todas as limpezas passam por validação de diretório e pedem sua confirmação antes de apagar qualquer arquivo.'
            : 'Você está executando no modo ' +
              capabilities.label +
              '. A análise funciona normalmente, mas a exclusão real de arquivos temporários do PC só é habilitada no instalador Windows (Electron) para garantir segurança.'}
        </div>
      </div>

      {/* Scan results */}
      <section className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[var(--border-subtle)]">
          <div>
            <h3 className="font-display text-xl font-bold text-[var(--text-primary)]">
              Itens analisados
            </h3>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">
              {scanResult
                ? `Última análise: ${formatDateTime(scanResult.timestamp)} · ${scanResult.source}`
                : 'Clique em "Analisar Computador" para inspecionar áreas seguras.'}
            </p>
          </div>
          {scanResult && (
            <button
              type="button"
              disabled={selectedIds.length === 0 || cleaning}
              onClick={() => setConfirmOpen(true)}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#FF7900] hover:bg-[#FF9A24] disabled:opacity-45 text-[#0A0A0A] text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
              <span>{cleaning ? 'Limpando...' : 'OTIMIZAR AGORA'}</span>
            </button>
          )}
        </div>

        {!scanResult ? (
          <div className="py-12 flex flex-col items-center justify-center text-center gap-3">
            <HardDrive className="w-10 h-10 text-[var(--text-muted)]" />
            <p className="text-sm text-[var(--text-secondary)]">
              Nenhuma análise executada nesta sessão.
            </p>
            <p className="text-xs text-[var(--text-muted)] max-w-md">
              Não prometemos aumento fixo de FPS. A limpeza ajuda a liberar espaço e manter o sistema organizado.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[var(--border-subtle)]">
            {scanResult.items.map((item) => {
              const checked = selectedIds.includes(item.id);
              return (
                <div
                  key={item.id}
                  onClick={() => toggleItem(item.id, item.available)}
                  className={`py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors ${
                    item.available ? 'cursor-pointer hover:bg-white/[0.02] px-2 -mx-2 rounded-lg' : 'opacity-60'
                  }`}
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="mt-0.5 text-[#FF7900] shrink-0">
                      {checked ? (
                        <CheckSquare className="w-5 h-5" />
                      ) : (
                        <Square className="w-5 h-5 text-[var(--text-muted)]" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-[var(--text-primary)]">
                          {item.title}
                        </span>
                        <span className="text-xs text-[var(--text-muted)]">
                          · {riskLabel(item.riskLevel)}
                        </span>
                      </div>
                      <p className="text-xs text-[var(--text-muted)] mt-1 break-all">
                        {item.description}
                      </p>
                      <p className="text-xs text-[var(--text-secondary)] mt-1">
                        Consequência: {item.consequence}
                      </p>
                    </div>
                  </div>
                  <div className="sm:text-right shrink-0 pl-8 sm:pl-0">
                    <div className="font-mono-tabular text-sm font-semibold text-[#FF9A24]">
                      {item.available ? formatBytes(item.bytesReclaimable) : 'INDISPONÍVEL'}
                    </div>
                    <div className="text-[11px] font-mono-tabular text-[var(--text-muted)]">
                      {item.filesCount !== null ? `${item.filesCount} arquivo(s)` : 'Sem acesso direto'}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {scanResult && (
          <div className="mt-4 pt-4 border-t border-[var(--border-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
            <span>{scanResult.note}</span>
            <span className="font-mono-tabular text-[var(--text-primary)] font-semibold shrink-0">
              Selecionado: {formatBytes(totalSelectedBytes)}
            </span>
          </div>
        )}
      </section>

      {executionReport && (
        <section className="rounded-2xl bg-[var(--bg-surface)] border border-emerald-500/30 p-5">
          <div className="flex items-center gap-2 text-emerald-400 font-semibold text-sm mb-3">
            <ShieldAlert className="w-4 h-4" />
            <span>Relatório pós-limpeza · {formatDateTime(executionReport.timestamp)}</span>
          </div>
          <ul className="space-y-2 text-xs text-[var(--text-secondary)]">
            {executionReport.results.map((r) => (
              <li key={r.id} className="flex items-center justify-between gap-2">
                <span>{r.message}</span>
                <span className="font-mono-tabular text-[var(--text-primary)]">
                  {formatBytes(r.freedBytes)}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <ConfirmModal
        open={confirmOpen}
        title="Confirmar limpeza selecionada"
        description={
          scanResult?.canDeleteTempFiles
            ? `Você está prestes a limpar ${selectedItems.length} categoria(s), liberando aproximadamente ${formatBytes(totalSelectedBytes)}.`
            : 'No modo atual (navegador/servidor), não realizamos exclusões diretas no seu computador. Esta confirmação demonstra o fluxo de segurança do aplicativo Windows (Electron).'
        }
        bullets={selectedItems.map((i) => `${i.title}: ${i.consequence}`)}
        confirmLabel={scanResult?.canDeleteTempFiles ? 'Confirmar limpeza' : 'Entendi'}
        cancelLabel="Cancelar"
        onConfirm={handleExecuteCleanup}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}
