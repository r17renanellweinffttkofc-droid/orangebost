import { SensiConfigInput, SensiValues } from '../types';

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, Math.round(value)));
}

function clampFloat(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, Math.round(value * 100) / 100));
}

export interface GeneratedSensiResult {
  values: SensiValues;
  emulatorXY?: { x: number; y: number };
  explanation: string[];
}

export function generateSensitivity(
  input: SensiConfigInput,
  variationSeed = 0
): GeneratedSensiResult {
  const explanation: string[] = [];

  // Base curve on 0–200 scale (Free Fire modern slider scale)
  let baseGeneral = input.deviceType === 'mobile' ? 148 : 96;

  // Device tier / hardware scaling
  if (input.deviceType === 'mobile') {
    if (input.deviceTier === 'basico') {
      baseGeneral += 16;
      explanation.push('Aparelho de entrada: base levemente elevada para compensar menor taxa de amostragem de toque.');
    } else if (input.deviceTier === 'avancado') {
      baseGeneral -= 8;
      explanation.push('Aparelho avançado: base reduzida para manter controle fino em telas rápidas.');
    } else {
      explanation.push('Aparelho intermediário: base equilibrada para resposta estável.');
    }
  } else {
    if (input.deviceType === 'notebook') {
      baseGeneral += 6;
      explanation.push('Notebook: leve acréscimo considerando telas compactas e mouse externo.');
    }
    if (input.emulator === 'bluestacks') {
      baseGeneral += 4;
      explanation.push('BlueStacks: perfil ajustado para resposta linear de eixos X/Y.');
    } else if (input.emulator === 'ldplayer') {
      baseGeneral += 8;
      explanation.push('LDPlayer: leve compensação para suavização nativa do emulador.');
    } else if (input.emulator === 'gameloop') {
      baseGeneral += 2;
      explanation.push('GameLoop: curva conservadora para evitar tremores na mira.');
    } else if (input.emulator === 'none') {
      explanation.push('Sem emulador: valores sugeridos como referência inicial de mouse.');
    }
  }

  // DPI inverse normalization (higher DPI => lower in-game sensitivity)
  const safeDpi = Math.max(200, Math.min(3200, input.dpi || 800));
  if (input.deviceType === 'mobile') {
    // Typical Android DPI range: 360–960
    const dpiFactor = (480 - safeDpi) * 0.045;
    baseGeneral += clamp(dpiFactor, -28, 22);
    explanation.push(`DPI de tela (${safeDpi}): normalização aplicada para evitar sensibilidade excessiva.`);
  } else {
    // Mouse DPI range: 400–2400
    const dpiFactor = (800 - safeDpi) * 0.032;
    baseGeneral += clamp(dpiFactor, -30, 26);
    explanation.push(`DPI do mouse (${safeDpi}): quanto maior o DPI, menor a sensibilidade recomendada no jogo.`);
  }

  // Resolution scaling
  const pixels = input.resolutionWidth * input.resolutionHeight;
  if (pixels >= 1920 * 1080) {
    baseGeneral -= 4;
    explanation.push(`Resolução ${input.resolutionWidth}x${input.resolutionHeight}: mais precisão visual, permitindo base levemente mais estável.`);
  } else if (pixels <= 1280 * 720) {
    baseGeneral += 5;
    explanation.push(`Resolução ${input.resolutionWidth}x${input.resolutionHeight}: ajuste positivo para compensar área útil menor.`);
  }

  // Playstyle adjustments
  let redDotOffset = -8;
  let scope2xOffset = -14;
  let scope4xOffset = -22;
  let awmOffset = -44;
  let freeLookOffset = -20;

  switch (input.playstyle) {
    case 'capa':
      baseGeneral += 10;
      redDotOffset = -4;
      scope2xOffset = -10;
      scope4xOffset = -18;
      explanation.push('Estilo Capa: prioridade em puxada vertical limpa na Geral e Ponto Vermelho.');
      break;
    case 'precisao':
      baseGeneral -= 12;
      redDotOffset = -10;
      scope2xOffset = -18;
      scope4xOffset = -28;
      awmOffset = -52;
      explanation.push('Estilo Precisão: miras fechadas mais firmes para tiros à média e longa distância.');
      break;
    case 'agressivo':
      baseGeneral += 16;
      redDotOffset = -2;
      scope2xOffset = -8;
      scope4xOffset = -16;
      freeLookOffset = 10;
      explanation.push('Estilo Agressivo: rotação rápida e câmera livre ágil para trocações curtas.');
      break;
    case 'controle':
      baseGeneral -= 6;
      redDotOffset = -12;
      scope2xOffset = -18;
      scope4xOffset = -24;
      explanation.push('Estilo Controle: menor oscilação lateral durante rajadas contínuas.');
      break;
    default:
      explanation.push('Estilo Equilibrado: transição progressiva entre movimentação e miras.');
      break;
  }

  // User preference fine-tuning
  if (input.preference === 'controlada') {
    baseGeneral -= 8;
  } else if (input.preference === 'rapida') {
    baseGeneral += 9;
  }

  // Optional gentle deterministic variation when user clicks "Gerar novamente"
  const jitter = variationSeed === 0 ? 0 : ((variationSeed * 7) % 11) - 5;
  const g = clamp(baseGeneral + jitter, 20, 200);

  const values: SensiValues = {
    general: g,
    redDot: clamp(g + redDotOffset, 15, 200),
    scope2x: clamp(g + scope2xOffset, 15, 195),
    scope4x: clamp(g + scope4xOffset, 10, 190),
    awm: clamp(g + awmOffset, 5, 150),
    freeLook: clamp(g + freeLookOffset, 10, 200),
  };

  let emulatorXY: { x: number; y: number } | undefined;
  if (input.deviceType !== 'mobile' && input.emulator !== 'none') {
    const xBase = clampFloat((1.15 * 800) / safeDpi + (input.preference === 'rapida' ? 0.18 : input.preference === 'controlada' ? -0.12 : 0), 0.35, 3.2);
    const yRatio = input.playstyle === 'capa' ? 0.56 : input.playstyle === 'agressivo' ? 0.52 : 0.46;
    const yBase = clampFloat(xBase * yRatio + (variationSeed % 3) * 0.02, 0.25, 2.5);
    emulatorXY = { x: xBase, y: yBase };
  }

  return { values, emulatorXY, explanation };
}
