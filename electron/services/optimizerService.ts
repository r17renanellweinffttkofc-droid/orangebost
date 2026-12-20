import os from 'os';
import fs from 'fs';
import path from 'path';
import { execFile } from 'child_process';
import { promisify } from 'util';

const execFileAsync = promisify(execFile);

const ALLOWED_CLEANUP_IDS = new Set(['user-temp', 'windows-temp', 'app-cache', 'recycle-bin']);

function measureDirectory(dirPath: string): { bytes: number; count: number; accessible: boolean } {
  let bytes = 0;
  let count = 0;
  try {
    const entries = fs.readdirSync(dirPath, { withFileTypes: true });
    for (const entry of entries.slice(0, 500)) {
      if (!entry.isFile()) continue;
      try {
        const stat = fs.statSync(path.join(dirPath, entry.name));
        bytes += stat.size;
        count++;
      } catch {
        // Locked file skipped safely
      }
    }
    return { bytes, count, accessible: true };
  } catch {
    return { bytes: 0, count: 0, accessible: false };
  }
}

function cleanDirectoryFiles(dirPath: string): { removedFiles: number; freedBytes: number; skippedFiles: number } {
  let removedFiles = 0;
  let freedBytes = 0;
  let skippedFiles = 0;

  try {
    const entries = fs.readdirSync(dirPath, { withFileTypes: true });
    for (const entry of entries) {
      if (!entry.isFile()) continue;
      const fullPath = path.join(dirPath, entry.name);
      // Refuse symlinks or path traversal outside target dir
      if (!path.resolve(fullPath).startsWith(path.resolve(dirPath))) {
        skippedFiles++;
        continue;
      }
      try {
        const stat = fs.lstatSync(fullPath);
        if (stat.isSymbolicLink()) {
          skippedFiles++;
          continue;
        }
        fs.unlinkSync(fullPath);
        removedFiles++;
        freedBytes += stat.size;
      } catch {
        skippedFiles++;
      }
    }
  } catch {
    // Ignore inaccessible dir
  }

  return { removedFiles, freedBytes, skippedFiles };
}

export function scanCleanup() {
  const userTemp = os.tmpdir();
  const winTemp = process.env.WINDIR ? path.join(process.env.WINDIR, 'Temp') : '';
  const userTempStats = measureDirectory(userTemp);
  const winTempStats = winTemp ? measureDirectory(winTemp) : { bytes: 0, count: 0, accessible: false };

  return {
    timestamp: new Date().toISOString(),
    source: 'Electron Optimizer (diretórios temporários seguros)',
    runtimeMode: 'electron-windows',
    canDeleteTempFiles: true,
    note: 'Documentos, fotos, vídeos, downloads e arquivos de jogos (como Free Fire) nunca são analisados ou removidos.',
    items: [
      {
        id: 'user-temp',
        title: 'Arquivos temporários do usuário',
        description: userTemp,
        riskLevel: 'safe',
        bytesReclaimable: userTempStats.accessible ? userTempStats.bytes : null,
        filesCount: userTempStats.accessible ? userTempStats.count : null,
        available: userTempStats.accessible,
        recommended: userTempStats.count > 0,
        consequence: 'Remove somente arquivos temporários soltos sem uso. Arquivos bloqueados são mantidos.',
      },
      {
        id: 'windows-temp',
        title: 'Pasta Temp do Windows',
        description: winTemp || 'C:\\Windows\\Temp',
        riskLevel: 'caution',
        bytesReclaimable: winTempStats.accessible ? winTempStats.bytes : null,
        filesCount: winTempStats.accessible ? winTempStats.count : null,
        available: winTempStats.accessible,
        recommended: false,
        consequence: 'Pode exigir permissões de administrador; arquivos em uso são ignorados.',
      },
      {
        id: 'recycle-bin',
        title: 'Lixeira do Windows',
        description: 'Esvazia a Lixeira somente após confirmação explícita.',
        riskLevel: 'confirm',
        bytesReclaimable: null,
        filesCount: null,
        available: process.platform === 'win32',
        recommended: false,
        consequence: 'Ação irreversível: arquivos excluídos da Lixeira não poderão ser restaurados.',
      },
    ],
  };
}

export async function executeCleanup(itemIds: string[]) {
  const validIds = itemIds.filter((id) => ALLOWED_CLEANUP_IDS.has(id));
  const results: Array<{ id: string; removedFiles: number; freedBytes: number; skippedFiles: number; message: string }> = [];

  for (const id of validIds) {
    if (id === 'user-temp') {
      const r = cleanDirectoryFiles(os.tmpdir());
      results.push({ id, ...r, message: `${r.removedFiles} arquivo(s) removido(s) da pasta temporária do usuário.` });
    } else if (id === 'windows-temp' && process.env.WINDIR) {
      const r = cleanDirectoryFiles(path.join(process.env.WINDIR, 'Temp'));
      results.push({ id, ...r, message: `${r.removedFiles} arquivo(s) removido(s) da pasta Temp do Windows.` });
    } else if (id === 'recycle-bin' && process.platform === 'win32') {
      try {
        await execFileAsync(
          'powershell.exe',
          ['-NoProfile', '-Command', 'Clear-RecycleBin -Force -ErrorAction SilentlyContinue'],
          { timeout: 10000 }
        );
        results.push({ id, removedFiles: 0, freedBytes: 0, skippedFiles: 0, message: 'Lixeira esvaziada com sucesso.' });
      } catch {
        results.push({ id, removedFiles: 0, freedBytes: 0, skippedFiles: 0, message: 'Não foi possível esvaziar a Lixeira.' });
      }
    }
  }

  return {
    timestamp: new Date().toISOString(),
    results,
  };
}
