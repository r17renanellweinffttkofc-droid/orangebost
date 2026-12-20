import os from 'os';
import fs from 'fs';
import { execFile } from 'child_process';
import { promisify } from 'util';

const execFileAsync = promisify(execFile);

const PROTECTED_PROCESSES = new Set([
  'system',
  'system idle process',
  'smss.exe',
  'csrss.exe',
  'wininit.exe',
  'services.exe',
  'lsass.exe',
  'svchost.exe',
  'winlogon.exe',
  'explorer.exe',
  'dwm.exe',
  'conhost.exe',
  'fontdrvhost.exe',
  'securityhealthservice.exe',
  'msmpeng.exe',
  'orage boost.exe',
]);

let previousCpu = readCpu();

function readCpu() {
  const cpus = os.cpus();
  let idle = 0;
  let total = 0;
  for (const cpu of cpus) {
    idle += cpu.times.idle;
    total +=
      cpu.times.user +
      cpu.times.nice +
      cpu.times.sys +
      cpu.times.idle +
      cpu.times.irq;
  }
  return { idle, total };
}

function getCpuPercent(): number | null {
  const now = readCpu();
  const idleDiff = now.idle - previousCpu.idle;
  const totalDiff = now.total - previousCpu.total;
  previousCpu = now;
  if (totalDiff <= 0) return null;
  return Math.max(0, Math.min(100, Math.round(((totalDiff - idleDiff) / totalDiff) * 1000) / 10));
}

function readDisk() {
  const mountPath = process.platform === 'win32' ? 'C:\\' : '/';
  try {
    const stat = fs.statfsSync(mountPath);
    const totalBytes = Number(stat.blocks) * Number(stat.bsize);
    const freeBytes = Number(stat.bavail) * Number(stat.bsize);
    const usedBytes = Math.max(0, totalBytes - freeBytes);
    const usedPercent = totalBytes > 0 ? Math.round((usedBytes / totalBytes) * 1000) / 10 : null;
    return { totalBytes, freeBytes, usedBytes, usedPercent, mountPath, source: 'fs.statfsSync()' };
  } catch {
    return {
      totalBytes: null,
      freeBytes: null,
      usedBytes: null,
      usedPercent: null,
      mountPath,
      source: 'Indisponível',
    };
  }
}

async function readGpu() {
  try {
    const { stdout } = await execFileAsync(
      'nvidia-smi',
      [
        '--query-gpu=name,utilization.gpu,temperature.gpu,memory.used,memory.total,driver_version',
        '--format=csv,noheader,nounits',
      ],
      { timeout: 3000 }
    );
    const line = stdout.trim().split('\n')[0];
    if (!line) throw new Error('empty');
    const [name, util, temp, memUsed, memTotal, driver] = line.split(',').map((s) => s.trim());
    const num = (v?: string) => (v && Number.isFinite(Number(v)) ? Number(v) : null);
    return {
      available: true,
      name: name || null,
      usagePercent: num(util),
      temperatureC: num(temp),
      memoryUsedMB: num(memUsed),
      memoryTotalMB: num(memTotal),
      driverVersion: driver || null,
      source: 'NVIDIA SMI',
    };
  } catch {
    return {
      available: false,
      name: null,
      usagePercent: null,
      temperatureC: null,
      memoryUsedMB: null,
      memoryTotalMB: null,
      driverVersion: null,
      source: 'Sensor não disponível (requer driver NVIDIA compatível)',
    };
  }
}

export async function getSystemInfo() {
  const cpus = os.cpus();
  const totalBytes = os.totalmem();
  const freeBytes = os.freemem();
  const usedBytes = Math.max(0, totalBytes - freeBytes);
  const disk = readDisk();
  const gpu = await readGpu();

  return {
    timestamp: new Date().toISOString(),
    source: 'Electron Main Process (Node.js OS)',
    runtimeMode: 'electron-windows',
    platform: process.platform,
    platformRelease: os.release(),
    arch: os.arch(),
    hostname: os.hostname(),
    uptimeSeconds: Math.floor(os.uptime()),
    cpu: {
      model: cpus[0]?.model?.trim() || null,
      cores: cpus.length,
      speedMHz: cpus[0]?.speed || null,
      usagePercent: getCpuPercent(),
      temperatureC: null,
      source: 'Node.js os.cpus()',
    },
    ram: {
      totalBytes,
      usedBytes,
      freeBytes,
      usedPercent: totalBytes > 0 ? Math.round((usedBytes / totalBytes) * 1000) / 10 : null,
      source: 'Node.js os.totalmem()/freemem()',
    },
    disk,
    gpu,
    network: {
      interfaces: Object.entries(os.networkInterfaces()).flatMap(([name, entries]) =>
        (entries || [])
          .filter((e) => !e.internal && e.family === 'IPv4')
          .map((e) => ({ name, address: e.address, netmask: e.netmask }))
      ),
      downloadKBps: null,
      uploadKBps: null,
      source: 'Node.js os.networkInterfaces()',
    },
  };
}

export async function getProcesses() {
  const timestamp = new Date().toISOString();
  if (process.platform === 'win32') {
    const { stdout } = await execFileAsync('tasklist', ['/FO', 'CSV', '/NH'], { timeout: 4000 });
    const processes = stdout
      .trim()
      .split('\n')
      .filter(Boolean)
      .slice(0, 50)
      .map((line) => {
        const cols = line.split('","').map((c) => c.replace(/^"|"$/g, '').trim());
        const name = cols[0] || 'Desconhecido';
        const pid = Number(cols[1]) || 0;
        const memDigits = (cols[4] || '').replace(/[^\d]/g, '');
        return {
          pid,
          name,
          cpuPercent: null,
          memoryMB: memDigits ? Math.round((Number(memDigits) / 1024) * 10) / 10 : null,
          memoryPercent: null,
          protected: PROTECTED_PROCESSES.has(name.toLowerCase()),
        };
      })
      .filter((p) => p.pid > 0);

    return {
      available: true,
      timestamp,
      source: 'Windows tasklist',
      canTerminate: true,
      note: 'Processos críticos do Windows são protegidos e não podem ser encerrados pelo ORAGE BOOST.',
      processes,
    };
  }

  return {
    available: false,
    timestamp,
    source: 'Indisponível fora do Windows',
    canTerminate: false,
    note: 'Listagem e encerramento seguro via tasklist requerem Windows 10/11.',
    processes: [],
  };
}

export async function terminateUserProcess(pid: number, name: string) {
  if (!Number.isInteger(pid) || pid <= 4) {
    return { ok: false, message: 'PID inválido ou protegido pelo sistema.' };
  }
  if (PROTECTED_PROCESSES.has(name.toLowerCase().trim())) {
    return { ok: false, message: 'Processo crítico do Windows protegido contra encerramento.' };
  }
  if (process.platform !== 'win32') {
    return { ok: false, message: 'Ação disponível somente no Windows.' };
  }
  try {
    await execFileAsync('taskkill', ['/PID', String(pid), '/T'], { timeout: 4000 });
    return { ok: true, message: `Solicitação de encerramento enviada para ${name} (PID ${pid}).` };
  } catch {
    return { ok: false, message: `Não foi possível encerrar ${name}. Pode exigir permissão ou já ter sido fechado.` };
  }
}
