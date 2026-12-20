import { app, ipcMain } from 'electron';
import { getSystemInfo, getProcesses, terminateUserProcess } from '../services/systemService';
import { scanCleanup, executeCleanup } from '../services/optimizerService';
import { runPingTest } from '../services/networkService';

const VALID_PING_TARGETS = new Set(['cloudflare', 'google', 'gstatic', 'cloudflare_br']);

export function registerIpcHandlers(): void {
  ipcMain.handle('system:info', async () => getSystemInfo());
  ipcMain.handle('system:processes', async () => getProcesses());

  ipcMain.handle('system:terminate-process', async (_event, payload: unknown) => {
    const data = payload as { pid?: unknown; name?: unknown } | null;
    if (!data || typeof data.pid !== 'number' || typeof data.name !== 'string') {
      return { ok: false, message: 'Parâmetros inválidos.' };
    }
    return terminateUserProcess(data.pid, data.name);
  });

  ipcMain.handle('optimizer:scan', async () => scanCleanup());

  ipcMain.handle('optimizer:execute', async (_event, payload: unknown) => {
    const data = payload as { itemIds?: unknown } | null;
    if (!data || !Array.isArray(data.itemIds)) {
      return { timestamp: new Date().toISOString(), results: [] };
    }
    const cleanIds = data.itemIds.filter((v): v is string => typeof v === 'string');
    return executeCleanup(cleanIds);
  });

  ipcMain.handle('network:ping', async (_event, payload: unknown) => {
    const data = payload as { targetId?: unknown; samples?: unknown } | null;
    const targetId =
      data && typeof data.targetId === 'string' && VALID_PING_TARGETS.has(data.targetId)
        ? data.targetId
        : 'cloudflare';
    const samples =
      data && typeof data.samples === 'number' && Number.isFinite(data.samples)
        ? data.samples
        : 5;
    return runPingTest(targetId, samples);
  });

  ipcMain.handle('settings:get-autostart', () => app.getLoginItemSettings().openAtLogin);

  ipcMain.handle('settings:set-autostart', (_event, payload: unknown) => {
    const data = payload as { enabled?: unknown } | null;
    const enabled = Boolean(data?.enabled);
    app.setLoginItemSettings({ openAtLogin: enabled });
    return app.getLoginItemSettings().openAtLogin;
  });

  ipcMain.handle('app:version', () => app.getVersion());
}
