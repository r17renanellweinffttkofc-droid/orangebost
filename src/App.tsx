import { useCallback, useEffect, useMemo, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { BrandLogo } from './components/BrandLogo';
import { type ChartPoint } from './components/LineChart';
import { MobileNav } from './components/MobileNav';
import { Sidebar } from './components/Sidebar';
import { SplashScreen } from './components/SplashScreen';
import { ToastContainer } from './components/ToastContainer';
import { NAV_ITEMS } from './data/navItems';
import { About } from './pages/About';
import { AimCalibrator } from './pages/AimCalibrator';
import { AntiLag } from './pages/AntiLag';
import { Dashboard } from './pages/Dashboard';
import { FPSMonitor } from './pages/FPSMonitor';
import { GPUCooler } from './pages/GPUCooler';
import { History } from './pages/History';
import { Optimizer } from './pages/Optimizer';
import { Partners } from './pages/Partners';
import { PingTest } from './pages/PingTest';
import { PrecisionGuide } from './pages/PrecisionGuide';
import { SensiGenerator } from './pages/SensiGenerator';
import { Settings } from './pages/Settings';
import { fetchSystemInfo, getPlatformCapabilities } from './services/platform';
import {
  addHistoryEntry,
  clearHistory,
  deleteHistoryEntry,
  deleteSensiProfile,
  loadAimSessions,
  loadFavoriteTips,
  loadHistory,
  loadSensiProfiles,
  loadSettings,
  saveAimSession,
  saveSensiProfile,
  saveSettings,
  toggleFavoriteTip,
} from './services/storage';
import {
  AimSessionRecord,
  AppSettings,
  HistoryEntry,
  HistoryEntryType,
  PageId,
  SensiProfile,
  SystemInfo,
  ToastMessage,
} from './types';
import { createId, formatTime } from './utils/format';

export default function App() {
  const [showSplash, setShowSplash] = useState(true);
  const [activePage, setActivePage] = useState<PageId>('dashboard');

  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [history, setHistory] = useState<HistoryEntry[]>(() => loadHistory());
  const [sensiProfiles, setSensiProfiles] = useState<SensiProfile[]>(() => loadSensiProfiles());
  const [aimSessions, setAimSessions] = useState<AimSessionRecord[]>(() => loadAimSessions());
  const [favoriteTips, setFavoriteTips] = useState<string[]>(() => loadFavoriteTips());

  const [systemInfo, setSystemInfo] = useState<SystemInfo | null>(null);
  const [systemError, setSystemError] = useState<string | null>(null);
  const [loadingSystem, setLoadingSystem] = useState(false);

  const [cpuSeries, setCpuSeries] = useState<ChartPoint[]>([]);
  const [ramSeries, setRamSeries] = useState<ChartPoint[]>([]);
  const [gpuTempSeries, setGpuTempSeries] = useState<ChartPoint[]>([]);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const capabilities = useMemo(() => getPlatformCapabilities(), []);

  // Apply light/dark theme class on document root
  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'light') {
      root.classList.remove('dark');
      root.classList.add('light');
    } else {
      root.classList.remove('light');
      root.classList.add('dark');
    }
  }, [settings.theme]);

  const pushToast = useCallback(
    (type: ToastMessage['type'], text: string) => {
      if (!settings.notifications && type === 'info') return;
      const id = createId('toast');
      setToasts((prev) => [...prev.slice(-3), { id, type, text }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((item) => item.id !== id));
      }, 4200);
    },
    [settings.notifications]
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const refreshSystem = useCallback(async () => {
    setLoadingSystem(true);
    try {
      const info = await fetchSystemInfo();
      setSystemInfo(info);
      setSystemError(null);
      const label = formatTime(info.timestamp).slice(0, 5);
      if (info.cpu.usagePercent !== null) {
        setCpuSeries((prev) => [...prev.slice(-14), { label, value: info.cpu.usagePercent }]);
      }
      if (info.ram.usedPercent !== null) {
        setRamSeries((prev) => [...prev.slice(-14), { label, value: info.ram.usedPercent }]);
      }
      if (info.gpu.available && info.gpu.temperatureC !== null) {
        setGpuTempSeries((prev) => [...prev.slice(-14), { label, value: info.gpu.temperatureC }]);
      }
    } catch {
      setSystemError(
        'Leitura local de sistema indisponível neste momento. Verifique se o backend local ou Electron está em execução.'
      );
    } finally {
      setLoadingSystem(false);
    }
  }, []);

  useEffect(() => {
    void refreshSystem();
    const interval = window.setInterval(() => {
      void refreshSystem();
    }, Math.max(2, settings.autoRefreshSeconds) * 1000);
    return () => window.clearInterval(interval);
  }, [refreshSystem, settings.autoRefreshSeconds]);

  const handleLogHistory = useCallback(
    (type: HistoryEntryType, title: string, summary: string, detail?: string) => {
      const next = addHistoryEntry({ type, title, summary, detail });
      setHistory(next);
    },
    []
  );

  const handleUpdateSettings = (next: AppSettings) => {
    setSettings(next);
    saveSettings(next);
  };

  const handleDataImported = () => {
    setSettings(loadSettings());
    setHistory(loadHistory());
    setSensiProfiles(loadSensiProfiles());
    setAimSessions(loadAimSessions());
    setFavoriteTips(loadFavoriteTips());
  };

  const currentNav = NAV_ITEMS.find((item) => item.id === activePage);

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] flex">
      {showSplash && <SplashScreen onComplete={() => setShowSplash(false)} />}

      <Sidebar
        activePage={activePage}
        onSelectPage={setActivePage}
        capabilities={capabilities}
      />

      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Top bar */}
        <header className="sticky top-0 z-20 h-14 bg-[var(--bg-canvas)]/92 backdrop-blur-md border-b border-[var(--border-subtle)] px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="lg:hidden shrink-0">
              <BrandLogo size="sm" className="w-8 h-8 rounded-lg" />
            </div>
            <h1 className="font-display text-xl font-bold tracking-wide text-[var(--text-primary)] truncate">
              {currentNav?.label ?? 'ORAGE BOOST'}
            </h1>
          </div>

          <button
            type="button"
            onClick={() => void refreshSystem()}
            disabled={loadingSystem}
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:border-[#FF7900]/60 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-[#FF7900] ${loadingSystem ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">Atualizar</span>
          </button>
        </header>

        {/* Main viewport */}
        <main className="flex-1 w-full max-w-[1280px] mx-auto px-4 sm:px-6 py-6 pb-24 lg:pb-10">
          {activePage === 'dashboard' && (
            <Dashboard
              userName={settings.userName}
              systemInfo={systemInfo}
              systemError={systemError}
              loading={loadingSystem}
              cpuSeries={cpuSeries}
              ramSeries={ramSeries}
              recentHistory={history}
              capabilities={capabilities}
              onRefresh={() => void refreshSystem()}
              onNavigate={setActivePage}
            />
          )}

          {activePage === 'optimizer' && (
            <Optimizer
              systemInfo={systemInfo}
              capabilities={capabilities}
              onLogHistory={(type, title, summary, detail) =>
                handleLogHistory(type, title, summary, detail)
              }
              onToast={pushToast}
            />
          )}

          {activePage === 'antilag' && (
            <AntiLag
              systemInfo={systemInfo}
              capabilities={capabilities}
              onLogHistory={(type, title, summary) =>
                handleLogHistory(type, title, summary)
              }
              onToast={pushToast}
            />
          )}

          {activePage === 'gpucooler' && (
            <GPUCooler
              systemInfo={systemInfo}
              gpuTempSeries={gpuTempSeries}
              loading={loadingSystem}
              onRefresh={() => void refreshSystem()}
            />
          )}

          {activePage === 'ping' && (
            <PingTest
              onLogHistory={(type, title, summary, detail) =>
                handleLogHistory(type, title, summary, detail)
              }
              onToast={pushToast}
            />
          )}

          {activePage === 'fps' && <FPSMonitor systemInfo={systemInfo} />}

          {activePage === 'aim' && (
            <AimCalibrator
              sessions={aimSessions}
              onSaveSession={(session) => setAimSessions(saveAimSession(session))}
              onLogHistory={(type, title, summary) =>
                handleLogHistory(type, title, summary)
              }
              onToast={pushToast}
            />
          )}

          {activePage === 'sensi' && (
            <SensiGenerator
              profiles={sensiProfiles}
              onSaveProfile={(profile) => setSensiProfiles(saveSensiProfile(profile))}
              onDeleteProfile={(id) => setSensiProfiles(deleteSensiProfile(id))}
              onLogHistory={(type, title, summary) =>
                handleLogHistory(type, title, summary)
              }
              onToast={pushToast}
            />
          )}

          {activePage === 'precision' && (
            <PrecisionGuide
              favoriteIds={favoriteTips}
              onToggleFavorite={(tipId) => setFavoriteTips(toggleFavoriteTip(tipId))}
            />
          )}

          {activePage === 'history' && (
            <History
              entries={history}
              onDeleteEntry={(id) => setHistory(deleteHistoryEntry(id))}
              onClearAll={() => {
                clearHistory();
                setHistory([]);
                pushToast('info', 'Histórico apagado.');
              }}
            />
          )}

          {activePage === 'partners' && <Partners />}

          {activePage === 'settings' && (
            <Settings
              settings={settings}
              capabilities={capabilities}
              onUpdateSettings={handleUpdateSettings}
              onClearHistory={() => {
                clearHistory();
                setHistory([]);
              }}
              onDataImported={handleDataImported}
              onToast={pushToast}
            />
          )}

          {activePage === 'about' && <About capabilities={capabilities} />}
        </main>
      </div>

      <MobileNav activePage={activePage} onSelectPage={setActivePage} />
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
