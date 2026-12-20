import { contextBridge, ipcRenderer } from 'electron';

export interface ElectronBridge {
  isElectron: true;
  platform: string;
  getSystemInfo: () => Promise<unknown>;
  getProcesses: () => Promise<unknown>;
  terminateProcess: (pid: number, name: string) => Promise<{ ok: boolean; message: string }>;
  scanCleanup: () => Promise<unknown>;
  executeCleanup: (itemIds: string[]) => Promise<unknown>;
  runPingTest: (targetId: string, samples: number) => Promise<unknown>;
  getAutoStart: () => Promise<boolean>;
  setAutoStart: (enabled: boolean) => Promise<boolean>;
  getAppVersion: () => Promise<string>;
}

const bridge: ElectronBridge = {
  isElectron: true,
  platform: process.platform,
  getSystemInfo: () => ipcRenderer.invoke('system:info'),
  getProcesses: () => ipcRenderer.invoke('system:processes'),
  terminateProcess: (pid: number, name: string) =>
    ipcRenderer.invoke('system:terminate-process', { pid, name }),
  scanCleanup: () => ipcRenderer.invoke('optimizer:scan'),
  executeCleanup: (itemIds: string[]) =>
    ipcRenderer.invoke('optimizer:execute', { itemIds }),
  runPingTest: (targetId: string, samples: number) =>
    ipcRenderer.invoke('network:ping', { targetId, samples }),
  getAutoStart: () => ipcRenderer.invoke('settings:get-autostart'),
  setAutoStart: (enabled: boolean) =>
    ipcRenderer.invoke('settings:set-autostart', { enabled }),
  getAppVersion: () => ipcRenderer.invoke('app:version'),
};

contextBridge.exposeInMainWorld('orageBoost', bridge);
