import {
  CleanupExecutionResult,
  CleanupScanResponse,
  PingTarget,
  PingTestResult,
  PlatformCapabilities,
  ProcessesResponse,
  SystemInfo,
} from '../types';

function detectAndroidCapacitor(): boolean {
  const win = window as unknown as { Capacitor?: { isNativePlatform?: () => boolean; getPlatform?: () => string } };
  if (win.Capacitor?.isNativePlatform?.() && win.Capacitor.getPlatform?.() === 'android') {
    return true;
  }
  return false;
}

export function getPlatformCapabilities(): PlatformCapabilities {
  if (window.orageBoost?.isElectron) {
    return {
      mode: 'electron-windows',
      label: 'Windows Desktop (Electron)',
      isWindowsDesktop: true,
      isAndroid: false,
      canTerminateProcesses: window.orageBoost.platform === 'win32',
      canCleanTempFiles: true,
      canReadGpuTemp: true,
      canUseIcmpPing: true,
      canSetAutoStart: true,
    };
  }

  if (detectAndroidCapacitor()) {
    return {
      mode: 'capacitor-android',
      label: 'Android (Capacitor)',
      isWindowsDesktop: false,
      isAndroid: true,
      canTerminateProcesses: false,
      canCleanTempFiles: false,
      canReadGpuTemp: false,
      canUseIcmpPing: false,
      canSetAutoStart: false,
    };
  }

  return {
    mode: 'web-server',
    label: 'Web + API Local',
    isWindowsDesktop: false,
    isAndroid: false,
    canTerminateProcesses: false,
    canCleanTempFiles: false,
    canReadGpuTemp: false,
    canUseIcmpPing: false,
    canSetAutoStart: false,
  };
}

export async function fetchSystemInfo(): Promise<SystemInfo> {
  if (window.orageBoost?.isElectron) {
    return window.orageBoost.getSystemInfo();
  }
  const response = await fetch('/api/system/info', { cache: 'no-store' });
  if (!response.ok) {
    throw new Error('Não foi possível obter informações do sistema.');
  }
  return (await response.json()) as SystemInfo;
}

export async function fetchProcesses(): Promise<ProcessesResponse> {
  if (window.orageBoost?.isElectron) {
    return window.orageBoost.getProcesses();
  }
  const response = await fetch('/api/system/processes', { cache: 'no-store' });
  if (!response.ok) {
    throw new Error('Falha ao consultar processos ativos.');
  }
  return (await response.json()) as ProcessesResponse;
}

export async function terminateProcessSafe(
  pid: number,
  name: string
): Promise<{ ok: boolean; message: string }> {
  if (window.orageBoost?.isElectron) {
    return window.orageBoost.terminateProcess(pid, name);
  }
  return {
    ok: false,
    message:
      'O encerramento de processos exige o aplicativo Windows (Electron) instalado localmente.',
  };
}

export async function scanSystemCleanup(): Promise<CleanupScanResponse> {
  if (window.orageBoost?.isElectron) {
    return window.orageBoost.scanCleanup();
  }
  const response = await fetch('/api/optimizer/scan', { cache: 'no-store' });
  if (!response.ok) {
    throw new Error('Falha ao analisar arquivos temporários.');
  }
  return (await response.json()) as CleanupScanResponse;
}

export async function executeSystemCleanup(
  itemIds: string[]
): Promise<CleanupExecutionResult> {
  if (window.orageBoost?.isElectron) {
    return window.orageBoost.executeCleanup(itemIds);
  }
  throw new Error(
    'A limpeza de arquivos temporários só pode ser executada no aplicativo desktop Windows (Electron).'
  );
}

export const DEFAULT_PING_TARGETS: PingTarget[] = [
  {
    id: 'cloudflare',
    label: 'Cloudflare DNS',
    region: 'Global Anycast',
    note: 'Servidor de referência de baixa latência (não é servidor do Free Fire).',
  },
  {
    id: 'google',
    label: 'Google DNS / Edge',
    region: 'Global',
    note: 'Ponto de borda HTTP global para diagnóstico de estabilidade.',
  },
  {
    id: 'gstatic',
    label: 'Google Connectivity',
    region: 'América / Global',
    note: 'Teste de resposta HTTP rápida (não representa o ping interno do jogo).',
  },
  {
    id: 'cloudflare_br',
    label: 'Cloudflare Trace',
    region: 'Rota mais próxima',
    note: 'Amostra leve de latência HTTP pela rota do provedor.',
  },
];

export async function fetchPingTargets(): Promise<PingTarget[]> {
  if (window.orageBoost?.isElectron) {
    return DEFAULT_PING_TARGETS;
  }
  try {
    const response = await fetch('/api/network/targets');
    if (!response.ok) return DEFAULT_PING_TARGETS;
    const data = (await response.json()) as { targets?: PingTarget[] };
    return data.targets && data.targets.length > 0 ? data.targets : DEFAULT_PING_TARGETS;
  } catch {
    return DEFAULT_PING_TARGETS;
  }
}

export async function runPingDiagnostic(
  targetId: string,
  samples = 6
): Promise<PingTestResult> {
  if (window.orageBoost?.isElectron) {
    return window.orageBoost.runPingTest(targetId, samples);
  }
  const response = await fetch('/api/network/ping', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ targetId, samples }),
  });
  if (!response.ok) {
    throw new Error('Falha ao executar o teste de latência.');
  }
  return (await response.json()) as PingTestResult;
}

export async function setWindowsAutoStart(enabled: boolean): Promise<boolean> {
  if (window.orageBoost?.isElectron) {
    return window.orageBoost.setAutoStart(enabled);
  }
  return enabled;
}

export async function getWindowsAutoStart(): Promise<boolean> {
  if (window.orageBoost?.isElectron) {
    return window.orageBoost.getAutoStart();
  }
  return false;
}
