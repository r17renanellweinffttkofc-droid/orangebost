import express, { Request, Response } from 'express';
import os from 'os';
import fs from 'fs';
import path from 'path';
import { execFile } from 'child_process';
import { promisify } from 'util';
import dotenv from 'dotenv';

dotenv.config();

const execFileAsync = promisify(execFile);
const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '64kb' }));

// Track CPU usage across samples using real os.cpus() counters
interface CpuTimesSnapshot {
  idle: number;
  total: number;
}

function readCpuSnapshot(): CpuTimesSnapshot {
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

let lastCpuSnapshot: CpuTimesSnapshot = readCpuSnapshot();

function getCpuUsagePercent(): number | null {
  const current = readCpuSnapshot();
  const idleDiff = current.idle - lastCpuSnapshot.idle;
  const totalDiff = current.total - lastCpuSnapshot.total;
  lastCpuSnapshot = current;
  if (totalDiff <= 0) {
    return null;
  }
  const usage = ((totalDiff - idleDiff) / totalDiff) * 100;
  return Math.max(0, Math.min(100, Math.round(usage * 10) / 10));
}

function getDiskInfo(): {
  totalBytes: number | null;
  freeBytes: number | null;
  usedBytes: number | null;
  usedPercent: number | null;
  mountPath: string;
} {
  const target = process.platform === 'win32' ? 'C:\\' : '/';
  try {
    const stats = fs.statfsSync(target);
    const totalBytes = Number(stats.blocks) * Number(stats.bsize);
    const freeBytes = Number(stats.bavail) * Number(stats.bsize);
    if (!Number.isFinite(totalBytes) || totalBytes <= 0) {
      return {
        totalBytes: null,
        freeBytes: null,
        usedBytes: null,
        usedPercent: null,
        mountPath: target,
      };
    }
    const usedBytes = Math.max(0, totalBytes - freeBytes);
    const usedPercent = Math.round((usedBytes / totalBytes) * 1000) / 10;
    return { totalBytes, freeBytes, usedBytes, usedPercent, mountPath: target };
  } catch {
    return {
      totalBytes: null,
      freeBytes: null,
      usedBytes: null,
      usedPercent: null,
      mountPath: target,
    };
  }
}

async function queryGpuInfo(): Promise<{
  available: boolean;
  name: string | null;
  usagePercent: number | null;
  temperatureC: number | null;
  memoryUsedMB: number | null;
  memoryTotalMB: number | null;
  driverVersion: string | null;
  source: string;
}> {
  try {
    const { stdout } = await execFileAsync(
      'nvidia-smi',
      [
        '--query-gpu=name,utilization.gpu,temperature.gpu,memory.used,memory.total,driver_version',
        '--format=csv,noheader,nounits',
      ],
      { timeout: 2500 }
    );
    const line = stdout.trim().split('\n')[0];
    if (!line) {
      throw new Error('empty output');
    }
    const parts = line.split(',').map((part) => part.trim());
    const parseNum = (value: string | undefined): number | null => {
      if (!value) return null;
      const n = Number(value);
      return Number.isFinite(n) ? n : null;
    };
    return {
      available: true,
      name: parts[0] || null,
      usagePercent: parseNum(parts[1]),
      temperatureC: parseNum(parts[2]),
      memoryUsedMB: parseNum(parts[3]),
      memoryTotalMB: parseNum(parts[4]),
      driverVersion: parts[5] || null,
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
      source: 'Indisponível neste ambiente',
    };
  }
}

// Strict allowlist for network ping targets — zero arbitrary host input
const PING_TARGETS: Record<
  string,
  { id: string; label: string; region: string; url: string; note: string }
> = {
  cloudflare: {
    id: 'cloudflare',
    label: 'Cloudflare DNS',
    region: 'Global Anycast',
    url: 'https://1.1.1.1/cdn-cgi/trace',
    note: 'Servidor de referência de baixa latência (não é servidor do Free Fire).',
  },
  google: {
    id: 'google',
    label: 'Google DNS / Edge',
    region: 'Global',
    url: 'https://www.google.com/generate_204',
    note: 'Ponto de borda HTTP global para diagnóstico de estabilidade.',
  },
  gstatic: {
    id: 'gstatic',
    label: 'Google Connectivity',
    region: 'América / Global',
    url: 'https://connectivitycheck.gstatic.com/generate_204',
    note: 'Teste de resposta HTTP rápida (não representa o ping interno do jogo).',
  },
  cloudflare_br: {
    id: 'cloudflare_br',
    label: 'Cloudflare Trace',
    region: 'Rota mais próxima',
    url: 'https://speed.cloudflare.com/__down?bytes=1024',
    note: 'Amostra leve de latência HTTP pela rota do provedor.',
  },
};

const CRITICAL_SYSTEM_PROCESSES = new Set([
  'systemd',
  'init',
  'kthreadd',
  'csrss.exe',
  'wininit.exe',
  'services.exe',
  'lsass.exe',
  'smss.exe',
  'svchost.exe',
  'explorer.exe',
  'dwm.exe',
  'system',
  'node',
]);

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({
    ok: true,
    platform: process.platform,
    arch: os.arch(),
    timestamp: new Date().toISOString(),
  });
});

app.get('/api/system/info', async (_req: Request, res: Response) => {
  const cpus = os.cpus();
  const cpuModel = cpus[0]?.model?.trim() || null;
  const cpuSpeedMHz = cpus[0]?.speed || null;
  const cpuUsage = getCpuUsagePercent();
  const totalMem = os.totalmem();
  const freeMem = os.freemem();
  const usedMem = Math.max(0, totalMem - freeMem);
  const ramPercent =
    totalMem > 0 ? Math.round((usedMem / totalMem) * 1000) / 10 : null;
  const disk = getDiskInfo();
  const gpu = await queryGpuInfo();
  const now = new Date().toISOString();

  res.json({
    timestamp: now,
    source: 'API Local do Servidor (Node.js OS)',
    runtimeMode: 'web-server',
    platform: process.platform,
    platformRelease: os.release(),
    arch: os.arch(),
    hostname: os.hostname(),
    uptimeSeconds: Math.floor(os.uptime()),
    cpu: {
      model: cpuModel,
      cores: cpus.length,
      speedMHz: cpuSpeedMHz,
      usagePercent: cpuUsage,
      temperatureC: null,
      source: 'Node.js os.cpus()',
    },
    ram: {
      totalBytes: totalMem,
      usedBytes: usedMem,
      freeBytes: freeMem,
      usedPercent: ramPercent,
      source: 'Node.js os.totalmem()/freemem()',
    },
    disk: {
      ...disk,
      source: 'fs.statfsSync()',
    },
    gpu,
    network: {
      interfaces: Object.entries(os.networkInterfaces())
        .flatMap(([name, entries]) =>
          (entries || [])
            .filter((entry) => !entry.internal && entry.family === 'IPv4')
            .map((entry) => ({
              name,
              address: entry.address,
              netmask: entry.netmask,
            }))
        ),
      downloadKBps: null,
      uploadKBps: null,
      source: 'Node.js os.networkInterfaces()',
    },
  });
});

app.get('/api/system/processes', async (_req: Request, res: Response) => {
  const now = new Date().toISOString();
  try {
    if (process.platform === 'win32') {
      const { stdout } = await execFileAsync(
        'tasklist',
        ['/FO', 'CSV', '/NH'],
        { timeout: 3000 }
      );
      const processes = stdout
        .trim()
        .split('\n')
        .filter(Boolean)
        .slice(0, 30)
        .map((line) => {
          const cols = line
            .split('","')
            .map((c) => c.replace(/^"|"$/g, '').trim());
          const name = cols[0] || 'Desconhecido';
          const pid = Number(cols[1]) || 0;
          const memRaw = (cols[4] || '').replace(/[^\d]/g, '');
          const memoryMB = memRaw ? Math.round((Number(memRaw) / 1024) * 10) / 10 : null;
          return {
            pid,
            name,
            cpuPercent: null,
            memoryMB,
            memoryPercent: null,
            protected: CRITICAL_SYSTEM_PROCESSES.has(name.toLowerCase()),
          };
        })
        .filter((p) => p.pid > 0);
      res.json({
        available: true,
        timestamp: now,
        source: 'Windows tasklist',
        canTerminate: false,
        note: 'O encerramento de processos está habilitado somente no aplicativo Windows (Electron) mediante confirmação.',
        processes,
      });
      return;
    }

    const { stdout } = await execFileAsync(
      'ps',
      ['-eo', 'pid,pcpu,pmem,rss,comm', '--sort=-pmem'],
      { timeout: 3000 }
    );
    const lines = stdout.trim().split('\n').slice(1, 26);
    const processes = lines
      .map((line) => {
        const parts = line.trim().split(/\s+/);
        if (parts.length < 5) return null;
        const pid = Number(parts[0]);
        const cpuPercent = Number(parts[1]);
        const memoryPercent = Number(parts[2]);
        const rssKB = Number(parts[3]);
        const name = parts.slice(4).join(' ');
        if (!Number.isFinite(pid) || pid <= 0) return null;
        return {
          pid,
          name,
          cpuPercent: Number.isFinite(cpuPercent) ? cpuPercent : null,
          memoryMB: Number.isFinite(rssKB)
            ? Math.round((rssKB / 1024) * 10) / 10
            : null,
          memoryPercent: Number.isFinite(memoryPercent) ? memoryPercent : null,
          protected:
            pid < 100 || CRITICAL_SYSTEM_PROCESSES.has(name.toLowerCase()),
        };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null);

    res.json({
      available: true,
      timestamp: now,
      source: 'Sistema Operacional (ps)',
      canTerminate: false,
      note: 'Modo diagnóstico: nenhum processo é encerrado automaticamente fora do app desktop Windows.',
      processes,
    });
  } catch {
    res.json({
      available: false,
      timestamp: now,
      source: 'Indisponível',
      canTerminate: false,
      note: 'Não foi possível listar processos neste ambiente.',
      processes: [],
    });
  }
});

app.get('/api/network/targets', (_req: Request, res: Response) => {
  res.json({
    targets: Object.values(PING_TARGETS).map(({ id, label, region, note }) => ({
      id,
      label,
      region,
      note,
    })),
  });
});

app.post('/api/network/ping', async (req: Request, res: Response) => {
  const targetId =
    typeof req.body?.targetId === 'string' ? req.body.targetId : 'cloudflare';
  const rawSamples = Number(req.body?.samples);
  const sampleCount = Number.isFinite(rawSamples)
    ? Math.max(3, Math.min(10, Math.floor(rawSamples)))
    : 5;

  const target = PING_TARGETS[targetId];
  if (!target) {
    res.status(400).json({ error: 'Servidor de teste inválido.' });
    return;
  }

  const samples: Array<{ index: number; latencyMs: number | null; ok: boolean }> = [];

  for (let i = 0; i < sampleCount; i++) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3500);
    const start = performance.now();
    try {
      const response = await fetch(target.url, {
        method: 'GET',
        signal: controller.signal,
        cache: 'no-store',
      });
      await response.arrayBuffer();
      const elapsed = Math.round((performance.now() - start) * 10) / 10;
      samples.push({ index: i + 1, latencyMs: elapsed, ok: true });
    } catch {
      samples.push({ index: i + 1, latencyMs: null, ok: false });
    } finally {
      clearTimeout(timeout);
    }
  }

  const successful = samples
    .map((s) => s.latencyMs)
    .filter((v): v is number => v !== null);
  const lost = samples.length - successful.length;
  const packetLossPercent = Math.round((lost / samples.length) * 1000) / 10;

  let minMs: number | null = null;
  let maxMs: number | null = null;
  let avgMs: number | null = null;
  let jitterMs: number | null = null;

  if (successful.length > 0) {
    minMs = Math.round(Math.min(...successful) * 10) / 10;
    maxMs = Math.round(Math.max(...successful) * 10) / 10;
    avgMs =
      Math.round(
        (successful.reduce((acc, v) => acc + v, 0) / successful.length) * 10
      ) / 10;
    if (successful.length > 1) {
      let diffSum = 0;
      for (let i = 1; i < successful.length; i++) {
        diffSum += Math.abs(successful[i] - successful[i - 1]);
      }
      jitterMs = Math.round((diffSum / (successful.length - 1)) * 10) / 10;
    } else {
      jitterMs = 0;
    }
  }

  res.json({
    targetId: target.id,
    targetLabel: target.label,
    targetRegion: target.region,
    note: target.note,
    timestamp: new Date().toISOString(),
    source: 'Medição HTTP real via servidor local',
    samples,
    minMs,
    maxMs,
    avgMs,
    jitterMs,
    packetLossPercent,
    sent: samples.length,
    received: successful.length,
  });
});

app.get('/api/optimizer/scan', (_req: Request, res: Response) => {
  // Inspect only safe, explicit temporary directory stats on the current host (never personal folders)
  const now = new Date().toISOString();
  const tempDir = os.tmpdir();
  let tempFilesCount = 0;
  let tempSizeBytes = 0;
  let accessible = false;

  try {
    const entries = fs.readdirSync(tempDir, { withFileTypes: true });
    accessible = true;
    const limit = Math.min(entries.length, 300);
    for (let i = 0; i < limit; i++) {
      const entry = entries[i];
      if (!entry.isFile()) continue;
      try {
        const stat = fs.statSync(path.join(tempDir, entry.name));
        tempFilesCount++;
        tempSizeBytes += stat.size;
      } catch {
        // Ignore unreadable locked temp files
      }
    }
  } catch {
    accessible = false;
  }

  const disk = getDiskInfo();
  const totalMem = os.totalmem();
  const freeMem = os.freemem();
  const usedPercent =
    totalMem > 0 ? Math.round(((totalMem - freeMem) / totalMem) * 1000) / 10 : null;

  res.json({
    timestamp: now,
    source: 'Análise do sistema hospedeiro (Node.js)',
    runtimeMode: 'web-server',
    canDeleteTempFiles: false,
    note: 'No modo navegador/servidor, a exclusão automática é desativada por segurança. Utilize o instalador Windows (Electron) para limpar arquivos temporários do seu PC.',
    items: [
      {
        id: 'user-temp',
        title: 'Arquivos temporários do sistema',
        description: `Diretório temporário analisado: ${tempDir}`,
        riskLevel: 'safe',
        bytesReclaimable: accessible ? tempSizeBytes : null,
        filesCount: accessible ? tempFilesCount : null,
        available: accessible,
        recommended: accessible && tempFilesCount > 0,
        consequence:
          'Remove apenas arquivos temporários sem uso. Arquivos bloqueados por programas abertos são preservados.',
      },
      {
        id: 'app-cache',
        title: 'Cache seguro de aplicativos',
        description: 'Disponível na versão desktop Windows (Electron).',
        riskLevel: 'safe',
        bytesReclaimable: null,
        filesCount: null,
        available: false,
        recommended: false,
        consequence:
          'Pode exigir novo login ou recarregamento inicial em navegadores.',
      },
      {
        id: 'windows-temp',
        title: 'Pasta Temp do Windows',
        description: 'Disponível somente no Windows com permissão adequada.',
        riskLevel: 'caution',
        bytesReclaimable: null,
        filesCount: null,
        available: false,
        recommended: false,
        consequence:
          'Ignora automaticamente arquivos em uso pelo Windows.',
      },
      {
        id: 'recycle-bin',
        title: 'Lixeira do Windows',
        description: 'Disponível somente mediante confirmação no aplicativo Windows.',
        riskLevel: 'confirm',
        bytesReclaimable: null,
        filesCount: null,
        available: false,
        recommended: false,
        consequence:
          'Ação irreversível: itens esvaziados da Lixeira não podem ser restaurados facilmente.',
      },
    ],
    snapshot: {
      ramUsedPercent: usedPercent,
      diskUsedPercent: disk.usedPercent,
      diskFreeBytes: disk.freeBytes,
    },
  });
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req: Request, res: Response) => {
      if (req.path.startsWith('/api/')) {
        res.status(404).json({ error: 'Rota não encontrada.' });
        return;
      }
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ORAGE BOOST server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
