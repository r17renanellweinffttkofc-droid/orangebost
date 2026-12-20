import { execFile } from 'child_process';
import { promisify } from 'util';

const execFileAsync = promisify(execFile);

const ALLOWLISTED_HOSTS: Record<string, { label: string; region: string; host: string; note: string }> = {
  cloudflare: {
    label: 'Cloudflare DNS',
    region: 'Global Anycast',
    host: '1.1.1.1',
    note: 'Ping ICMP para servidor DNS de referência (não é servidor do Free Fire).',
  },
  google: {
    label: 'Google DNS',
    region: 'Global',
    host: '8.8.8.8',
    note: 'Ping ICMP para diagnóstico de estabilidade e perda de pacotes.',
  },
  gstatic: {
    label: 'Quad9 DNS',
    region: 'Global',
    host: '9.9.9.9',
    note: 'Ping ICMP alternativo para comparação de rota do provedor.',
  },
  cloudflare_br: {
    label: 'Cloudflare Secundário',
    region: 'Global Anycast',
    host: '1.0.0.1',
    note: 'Rota secundária de diagnóstico (não representa o ping interno do jogo).',
  },
};

export async function runPingTest(targetId: string, sampleCount: number) {
  const target = ALLOWLISTED_HOSTS[targetId] ?? ALLOWLISTED_HOSTS.cloudflare;
  const count = Math.max(3, Math.min(10, Math.floor(sampleCount || 5)));
  const samples: Array<{ index: number; latencyMs: number | null; ok: boolean }> = [];

  for (let i = 0; i < count; i++) {
    try {
      const args = process.platform === 'win32'
        ? ['-n', '1', '-w', '2000', target.host]
        : ['-c', '1', '-W', '2', target.host];
      const { stdout } = await execFileAsync('ping', args, { timeout: 3500 });
      const match = stdout.match(/(?:time|tempo)[=<]\s*([\d.,]+)\s*ms/i);
      const ms = match ? Number(match[1].replace(',', '.')) : null;
      samples.push({ index: i + 1, latencyMs: ms, ok: ms !== null && Number.isFinite(ms) });
    } catch {
      samples.push({ index: i + 1, latencyMs: null, ok: false });
    }
  }

  const valid = samples.map((s) => s.latencyMs).filter((v): v is number => v !== null);
  const packetLossPercent = Math.round(((samples.length - valid.length) / samples.length) * 1000) / 10;
  const minMs = valid.length ? Math.round(Math.min(...valid) * 10) / 10 : null;
  const maxMs = valid.length ? Math.round(Math.max(...valid) * 10) / 10 : null;
  const avgMs = valid.length ? Math.round((valid.reduce((a, b) => a + b, 0) / valid.length) * 10) / 10 : null;
  let jitterMs: number | null = null;
  if (valid.length > 1) {
    let diff = 0;
    for (let i = 1; i < valid.length; i++) diff += Math.abs(valid[i] - valid[i - 1]);
    jitterMs = Math.round((diff / (valid.length - 1)) * 10) / 10;
  }

  return {
    targetId,
    targetLabel: target.label,
    targetRegion: target.region,
    note: target.note,
    timestamp: new Date().toISOString(),
    source: process.platform === 'win32' ? 'Windows ping.exe (ICMP)' : 'ICMP ping',
    samples,
    minMs,
    maxMs,
    avgMs,
    jitterMs,
    packetLossPercent,
    sent: samples.length,
    received: valid.length,
  };
}
