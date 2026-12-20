export type PageId =
  | 'dashboard'
  | 'optimizer'
  | 'antilag'
  | 'gpucooler'
  | 'ping'
  | 'fps'
  | 'aim'
  | 'sensi'
  | 'precision'
  | 'history'
  | 'partners'
  | 'settings'
  | 'about';

export type RuntimeMode = 'electron-windows' | 'capacitor-android' | 'web-server';

export interface SystemInfo {
  timestamp: string;
  source: string;
  runtimeMode: RuntimeMode;
  platform: string;
  platformRelease: string;
  arch: string;
  hostname: string;
  uptimeSeconds: number;
  cpu: {
    model: string | null;
    cores: number;
    speedMHz: number | null;
    usagePercent: number | null;
    temperatureC: number | null;
    source: string;
  };
  ram: {
    totalBytes: number;
    usedBytes: number;
    freeBytes: number;
    usedPercent: number | null;
    source: string;
  };
  disk: {
    totalBytes: number | null;
    freeBytes: number | null;
    usedBytes: number | null;
    usedPercent: number | null;
    mountPath: string;
    source: string;
  };
  gpu: {
    available: boolean;
    name: string | null;
    usagePercent: number | null;
    temperatureC: number | null;
    memoryUsedMB: number | null;
    memoryTotalMB: number | null;
    driverVersion: string | null;
    source: string;
  };
  network: {
    interfaces: Array<{ name: string; address: string; netmask: string }>;
    downloadKBps: number | null;
    uploadKBps: number | null;
    source: string;
  };
}

export interface ProcessItem {
  pid: number;
  name: string;
  cpuPercent: number | null;
  memoryMB: number | null;
  memoryPercent: number | null;
  protected: boolean;
}

export interface ProcessesResponse {
  available: boolean;
  timestamp: string;
  source: string;
  canTerminate: boolean;
  note: string;
  processes: ProcessItem[];
}

export interface CleanupItem {
  id: string;
  title: string;
  description: string;
  riskLevel: 'safe' | 'caution' | 'confirm';
  bytesReclaimable: number | null;
  filesCount: number | null;
  available: boolean;
  recommended: boolean;
  consequence: string;
}

export interface CleanupScanResponse {
  timestamp: string;
  source: string;
  runtimeMode: RuntimeMode;
  canDeleteTempFiles: boolean;
  note: string;
  items: CleanupItem[];
  snapshot?: {
    ramUsedPercent: number | null;
    diskUsedPercent: number | null;
    diskFreeBytes: number | null;
  };
}

export interface CleanupExecutionResult {
  timestamp: string;
  results: Array<{
    id: string;
    removedFiles: number;
    freedBytes: number;
    skippedFiles: number;
    message: string;
  }>;
}

export interface PingTarget {
  id: string;
  label: string;
  region: string;
  note: string;
}

export interface PingSample {
  index: number;
  latencyMs: number | null;
  ok: boolean;
}

export interface PingTestResult {
  targetId: string;
  targetLabel: string;
  targetRegion: string;
  note: string;
  timestamp: string;
  source: string;
  samples: PingSample[];
  minMs: number | null;
  maxMs: number | null;
  avgMs: number | null;
  jitterMs: number | null;
  packetLossPercent: number;
  sent: number;
  received: number;
}

export type AimMode = 'precision' | 'reflex' | 'tracking' | 'free';

export interface AimSessionRecord {
  id: string;
  timestamp: string;
  mode: AimMode;
  durationSeconds: number;
  hits: number;
  attempts: number;
  accuracyPercent: number;
  avgReactionMs: number | null;
  score: number;
  targetSize: 'small' | 'medium' | 'large';
}

export type DeviceType = 'pc' | 'notebook' | 'mobile';
export type EmulatorType = 'bluestacks' | 'ldplayer' | 'gameloop' | 'outro' | 'none';
export type PlaystyleType = 'capa' | 'precisao' | 'equilibrado' | 'agressivo' | 'controle';
export type SensiPreference = 'controlada' | 'rapida' | 'equilibrada';
export type DeviceTier = 'basico' | 'intermediario' | 'avancado';

export interface SensiConfigInput {
  deviceType: DeviceType;
  deviceModel: string;
  deviceTier: DeviceTier;
  emulator: EmulatorType;
  dpi: number;
  resolutionWidth: number;
  resolutionHeight: number;
  playstyle: PlaystyleType;
  preference: SensiPreference;
}

export interface SensiValues {
  general: number;
  redDot: number;
  scope2x: number;
  scope4x: number;
  awm: number;
  freeLook: number;
}

export interface SensiProfile {
  id: string;
  name: string;
  createdAt: string;
  input: SensiConfigInput;
  values: SensiValues;
  emulatorXY?: { x: number; y: number };
}

export type HistoryEntryType =
  | 'optimizer'
  | 'antilag'
  | 'ping'
  | 'aim'
  | 'sensi'
  | 'cleanup';

export interface HistoryEntry {
  id: string;
  timestamp: string;
  type: HistoryEntryType;
  title: string;
  summary: string;
  detail?: string;
}

export interface AppSettings {
  userName: string;
  theme: 'dark' | 'light';
  notifications: boolean;
  autoRefreshSeconds: number;
  autoStartWindows: boolean;
  language: 'pt-BR';
  saveHistoryLocally: boolean;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info' | 'warning';
  text: string;
}

export interface PlatformCapabilities {
  mode: RuntimeMode;
  label: string;
  isWindowsDesktop: boolean;
  isAndroid: boolean;
  canTerminateProcesses: boolean;
  canCleanTempFiles: boolean;
  canReadGpuTemp: boolean;
  canUseIcmpPing: boolean;
  canSetAutoStart: boolean;
}

export interface ElectronWindowBridge {
  isElectron: true;
  platform: string;
  getSystemInfo: () => Promise<SystemInfo>;
  getProcesses: () => Promise<ProcessesResponse>;
  terminateProcess: (pid: number, name: string) => Promise<{ ok: boolean; message: string }>;
  scanCleanup: () => Promise<CleanupScanResponse>;
  executeCleanup: (itemIds: string[]) => Promise<CleanupExecutionResult>;
  runPingTest: (targetId: string, samples: number) => Promise<PingTestResult>;
  getAutoStart: () => Promise<boolean>;
  setAutoStart: (enabled: boolean) => Promise<boolean>;
  getAppVersion: () => Promise<string>;
}

declare global {
  interface Window {
    orageBoost?: ElectronWindowBridge;
  }
}
