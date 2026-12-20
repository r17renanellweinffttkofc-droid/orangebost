import { useRef } from 'react';
import { Download, Moon, Sun, Trash2, Upload } from 'lucide-react';
import { AppSettings, PlatformCapabilities } from '../types';
import { downloadJsonFile } from '../utils/format';
import { exportAllData, importAllData } from '../services/storage';
import { setWindowsAutoStart } from '../services/platform';

interface SettingsProps {
  settings: AppSettings;
  capabilities: PlatformCapabilities;
  onUpdateSettings: (next: AppSettings) => void;
  onClearHistory: () => void;
  onDataImported: () => void;
  onToast: (type: 'success' | 'error' | 'info' | 'warning', text: string) => void;
}

export function Settings({
  settings,
  capabilities,
  onUpdateSettings,
  onClearHistory,
  onDataImported,
  onToast,
}: SettingsProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleAutoStartToggle = async (enabled: boolean) => {
    if (!capabilities.canSetAutoStart) {
      onUpdateSettings({ ...settings, autoStartWindows: enabled });
      onToast(
        'info',
        'Preferência salva. A inicialização automática real do sistema só é aplicada no aplicativo Windows (Electron).'
      );
      return;
    }
    const applied = await setWindowsAutoStart(enabled);
    onUpdateSettings({ ...settings, autoStartWindows: applied });
    onToast(
      'success',
      applied ? 'Inicialização com Windows ativada.' : 'Inicialização com Windows desativada.'
    );
  };

  const handleExport = () => {
    downloadJsonFile('orage-boost-backup.json', exportAllData());
    onToast('success', 'Backup local exportado em JSON.');
  };

  const handleImportFile = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed: unknown = JSON.parse(text);
      const result = importAllData(parsed);
      if (result.ok) {
        onDataImported();
        onToast('success', result.message);
      } else {
        onToast('error', result.message);
      }
    } catch {
      onToast('error', 'Não foi possível ler o arquivo JSON.');
    } finally {
      event.target.value = '';
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <p className="text-xs text-[var(--text-muted)]">
          Settings · Preferências locais e privacidade
        </p>
        <h2 className="font-display text-3xl font-extrabold text-[var(--text-primary)] mt-1">
          Configurações
        </h2>
        <p className="text-sm text-[var(--text-secondary)] mt-1">
          Personalize sua experiência no ORAGE BOOST. Todos os dados ficam salvos apenas neste dispositivo.
        </p>
      </div>

      {/* General Profile & Theme */}
      <section className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-6 space-y-5">
        <h3 className="font-display text-xl font-bold text-[var(--text-primary)]">
          Aparência e perfil
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <label htmlFor="settings-name" className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              Nome exibido na saudação
            </label>
            <input
              id="settings-name"
              type="text"
              maxLength={40}
              value={settings.userName}
              onChange={(e) => onUpdateSettings({ ...settings, userName: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-lg bg-[var(--bg-surface-elevated)] border border-[var(--border-subtle)] text-sm text-[var(--text-primary)] focus:outline-none focus:border-[#FF7900]"
            />
          </div>

          <div>
            <span className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              Tema visual
            </span>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onUpdateSettings({ ...settings, theme: 'dark' })}
                className={`flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg text-xs font-semibold border cursor-pointer transition-colors ${
                  settings.theme === 'dark'
                    ? 'bg-[#FF7900] border-[#FF7900] text-[#0A0A0A]'
                    : 'bg-[var(--bg-surface-elevated)] border-[var(--border-subtle)] text-[var(--text-secondary)]'
                }`}
              >
                <Moon className="w-4 h-4" />
                <span>Escuro (Padrão)</span>
              </button>
              <button
                type="button"
                onClick={() => onUpdateSettings({ ...settings, theme: 'light' })}
                className={`flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg text-xs font-semibold border cursor-pointer transition-colors ${
                  settings.theme === 'light'
                    ? 'bg-[#FF7900] border-[#FF7900] text-[#0A0A0A]'
                    : 'bg-[var(--bg-surface-elevated)] border-[var(--border-subtle)] text-[var(--text-secondary)]'
                }`}
              >
                <Sun className="w-4 h-4" />
                <span>Claro</span>
              </button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-2">
          <div>
            <label htmlFor="settings-refresh" className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              Intervalo de atualização automática
            </label>
            <select
              id="settings-refresh"
              value={settings.autoRefreshSeconds}
              onChange={(e) =>
                onUpdateSettings({ ...settings, autoRefreshSeconds: Number(e.target.value) })
              }
              className="w-full px-3.5 py-2.5 rounded-lg bg-[var(--bg-surface-elevated)] border border-[var(--border-subtle)] text-sm text-[var(--text-primary)] focus:outline-none focus:border-[#FF7900]"
            >
              <option value={2}>A cada 2 segundos</option>
              <option value={4}>A cada 4 segundos</option>
              <option value={8}>A cada 8 segundos</option>
              <option value={15}>A cada 15 segundos</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              Idioma
            </label>
            <input
              type="text"
              readOnly
              value="Português (Brasil)"
              className="w-full px-3.5 py-2.5 rounded-lg bg-[var(--bg-surface-elevated)] border border-[var(--border-subtle)] text-sm text-[var(--text-muted)] cursor-default"
            />
          </div>
        </div>
      </section>

      {/* Behavior & Privacy toggles */}
      <section className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] divide-y divide-[var(--border-subtle)]">
        <label className="p-5 flex items-center justify-between gap-4 cursor-pointer">
          <div>
            <div className="text-sm font-semibold text-[var(--text-primary)]">
              Notificações na interface
            </div>
            <div className="text-xs text-[var(--text-muted)] mt-0.5">
              Exibe avisos discretos após ações, testes e salvamento de perfis.
            </div>
          </div>
          <input
            type="checkbox"
            checked={settings.notifications}
            onChange={(e) => onUpdateSettings({ ...settings, notifications: e.target.checked })}
            className="w-5 h-5 accent-[#FF7900] cursor-pointer"
          />
        </label>

        <label className="p-5 flex items-center justify-between gap-4 cursor-pointer">
          <div>
            <div className="text-sm font-semibold text-[var(--text-primary)]">
              Salvar histórico localmente
            </div>
            <div className="text-xs text-[var(--text-muted)] mt-0.5">
              Armazena análises, ping e treinos no navegador/dispositivo sem enviar para servidores externos.
            </div>
          </div>
          <input
            type="checkbox"
            checked={settings.saveHistoryLocally}
            onChange={(e) =>
              onUpdateSettings({ ...settings, saveHistoryLocally: e.target.checked })
            }
            className="w-5 h-5 accent-[#FF7900] cursor-pointer"
          />
        </label>

        <label className="p-5 flex items-center justify-between gap-4 cursor-pointer">
          <div>
            <div className="text-sm font-semibold text-[var(--text-primary)]">
              Iniciar com o Windows
            </div>
            <div className="text-xs text-[var(--text-muted)] mt-0.5">
              {capabilities.canSetAutoStart
                ? 'Controlado diretamente pelo Electron Main Process.'
                : 'Aplicável apenas na versão Windows Desktop (Electron).'}
            </div>
          </div>
          <input
            type="checkbox"
            checked={settings.autoStartWindows}
            onChange={(e) => void handleAutoStartToggle(e.target.checked)}
            className="w-5 h-5 accent-[#FF7900] cursor-pointer"
          />
        </label>
      </section>

      {/* Data Backup */}
      <section className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-6 space-y-4">
        <h3 className="font-display text-xl font-bold text-[var(--text-primary)]">
          Gerenciamento de dados e privacidade
        </h3>
        <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
          O ORAGE BOOST não exige conta, não armazena senhas e não envia dados pessoais para servidores externos.
        </p>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#FF7900] hover:bg-[#FF9A24] text-[#0A0A0A] text-xs font-semibold cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Exportar backup JSON</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[var(--bg-surface-elevated)] border border-[var(--border-subtle)] hover:border-[#FF7900] text-xs font-medium text-[var(--text-primary)] cursor-pointer"
          >
            <Upload className="w-4 h-4" />
            <span>Importar backup</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json"
            onChange={(e) => void handleImportFile(e)}
            className="hidden"
          />

          <button
            type="button"
            onClick={() => {
              onClearHistory();
              onToast('info', 'Histórico local apagado.');
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-red-500/35 text-red-400 hover:bg-red-500/10 text-xs font-medium cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
            <span>Limpar histórico</span>
          </button>
        </div>

        <div className="pt-3 border-t border-[var(--border-subtle)] text-xs text-[var(--text-muted)]">
          Versão do aplicativo: <span className="font-mono-tabular text-[var(--text-secondary)]">1.0.0</span> · Atualizações: verificação manual via instalador oficial.
        </div>
      </section>
    </div>
  );
}
