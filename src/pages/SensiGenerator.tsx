import { useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  Copy,
  Download,
  RefreshCw,
  Save,
  Trash2,
} from 'lucide-react';
import { generateSensitivity } from '../services/sensiEngine';
import {
  DeviceTier,
  DeviceType,
  EmulatorType,
  PlaystyleType,
  SensiConfigInput,
  SensiPreference,
  SensiProfile,
  SensiValues,
} from '../types';
import {
  copyToClipboard,
  createId,
  downloadJsonFile,
  formatDateTime,
} from '../utils/format';

interface SensiGeneratorProps {
  profiles: SensiProfile[];
  onSaveProfile: (profile: SensiProfile) => void;
  onDeleteProfile: (id: string) => void;
  onLogHistory: (type: 'sensi', title: string, summary: string) => void;
  onToast: (type: 'success' | 'error' | 'info' | 'warning', text: string) => void;
}

const DEFAULT_INPUT: SensiConfigInput = {
  deviceType: 'pc',
  deviceModel: '',
  deviceTier: 'intermediario',
  emulator: 'bluestacks',
  dpi: 800,
  resolutionWidth: 1920,
  resolutionHeight: 1080,
  playstyle: 'equilibrado',
  preference: 'equilibrada',
};

const SENSI_FIELDS: Array<{ key: keyof SensiValues; label: string }> = [
  { key: 'general', label: 'Geral' },
  { key: 'redDot', label: 'Ponto Vermelho' },
  { key: 'scope2x', label: 'Mira 2x' },
  { key: 'scope4x', label: 'Mira 4x' },
  { key: 'awm', label: 'Mira AWM' },
  { key: 'freeLook', label: 'Olhadinha' },
];

const EMULATOR_LABELS: Record<EmulatorType, string> = {
  bluestacks: 'BlueStacks',
  ldplayer: 'LDPlayer',
  gameloop: 'GameLoop',
  outro: 'Outro',
  none: 'Não utilizo emulador',
};

export function SensiGenerator({
  profiles,
  onSaveProfile,
  onDeleteProfile,
  onLogHistory,
  onToast,
}: SensiGeneratorProps) {
  const [input, setInput] = useState<SensiConfigInput>(DEFAULT_INPUT);
  const [seed, setSeed] = useState(0);
  const [values, setValues] = useState<SensiValues | null>(null);
  const [emulatorXY, setEmulatorXY] = useState<{ x: number; y: number } | undefined>();
  const [explanation, setExplanation] = useState<string[]>([]);
  const [showCalc, setShowCalc] = useState(false);
  const [profileName, setProfileName] = useState('');

  const handleGenerate = (nextSeed = 0) => {
    const result = generateSensitivity(input, nextSeed);
    setValues(result.values);
    setEmulatorXY(result.emulatorXY);
    setExplanation(result.explanation);
    setSeed(nextSeed);
    onToast('success', 'Sugestão de sensibilidade gerada com sucesso.');
  };

  const handleReset = () => {
    setInput(DEFAULT_INPUT);
    setValues(null);
    setEmulatorXY(undefined);
    setExplanation([]);
    setProfileName('');
  };

  const handleValueEdit = (key: keyof SensiValues, raw: string) => {
    if (!values) return;
    const num = Math.max(0, Math.min(200, Math.round(Number(raw) || 0)));
    setValues({ ...values, [key]: num });
  };

  const formatAllText = () => {
    if (!values) return '';
    const lines = [
      `ORAGE BOOST × LARANJA SENSI — Sugestão de Sensibilidade`,
      `Dispositivo: ${input.deviceType.toUpperCase()}${input.deviceModel ? ` (${input.deviceModel})` : ''}`,
      input.deviceType !== 'mobile' ? `Emulador: ${EMULATOR_LABELS[input.emulator]}` : `Categoria: ${input.deviceTier}`,
      `DPI: ${input.dpi} | Resolução: ${input.resolutionWidth}x${input.resolutionHeight}`,
      `Estilo: ${input.playstyle} | Preferência: ${input.preference}`,
      '',
      `Geral: ${values.general}`,
      `Ponto Vermelho: ${values.redDot}`,
      `Mira 2x: ${values.scope2x}`,
      `Mira 4x: ${values.scope4x}`,
      `Mira AWM: ${values.awm}`,
      `Olhadinha: ${values.freeLook}`,
    ];
    if (emulatorXY) {
      lines.push(`Eixo X emulador: ${emulatorXY.x} | Eixo Y emulador: ${emulatorXY.y}`);
    }
    return lines.join('\n');
  };

  const handleCopyAll = async () => {
    if (!values) return;
    const ok = await copyToClipboard(formatAllText());
    onToast(ok ? 'success' : 'error', ok ? 'Todas as configurações copiadas.' : 'Não foi possível copiar.');
  };

  const handleCopyOne = async (label: string, val: number) => {
    const ok = await copyToClipboard(String(val));
    onToast(ok ? 'success' : 'error', ok ? `${label} (${val}) copiado.` : 'Falha ao copiar.');
  };

  const handleDownloadJson = () => {
    if (!values) return;
    const safeName = (profileName.trim() || 'orage-boost-sensi')
      .toLowerCase()
      .replace(/[^a-z0-9-_]/g, '-');
    downloadJsonFile(`${safeName}.json`, {
      app: 'ORAGE BOOST',
      partner: 'LARANJA SENSI',
      createdAt: new Date().toISOString(),
      input,
      values,
      emulatorXY,
      note: 'Valores sugeridos e ajustáveis. Não alteram arquivos do jogo automaticamente.',
    });
    onToast('success', 'Arquivo JSON baixado.');
  };

  const handleSaveProfile = () => {
    if (!values) {
      onToast('warning', 'Gere uma sensibilidade antes de salvar.');
      return;
    }
    const name = profileName.trim() || `Perfil ${input.playstyle} (${input.dpi} DPI)`;
    const profile: SensiProfile = {
      id: createId('sensi'),
      name,
      createdAt: new Date().toISOString(),
      input: { ...input },
      values: { ...values },
      emulatorXY: emulatorXY ? { ...emulatorXY } : undefined,
    };
    onSaveProfile(profile);
    onLogHistory(
      'sensi',
      `Perfil salvo: ${name}`,
      `Geral ${values.general} · Red Dot ${values.redDot} · DPI ${input.dpi}`
    );
    setProfileName('');
    onToast('success', `Perfil "${name}" salvo no histórico local.`);
  };

  const handleLoadProfile = (profile: SensiProfile) => {
    setInput(profile.input);
    setValues(profile.values);
    setEmulatorXY(profile.emulatorXY);
    setProfileName(profile.name);
    onToast('info', `Perfil "${profile.name}" carregado.`);
  };

  const applyPresetRes = (val: string) => {
    const [w, h] = val.split('x').map(Number);
    if (w && h) {
      setInput((prev) => ({ ...prev, resolutionWidth: w, resolutionHeight: h }));
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <p className="text-xs text-[var(--text-muted)]">
          Sensi Generator · ORAGE BOOST × LARANJA SENSI
        </p>
        <h2 className="font-display text-3xl font-extrabold text-[var(--text-primary)] mt-1">
          Gerador de Sensibilidade
        </h2>
        <p className="text-sm text-[var(--text-secondary)] mt-1 max-w-2xl">
          Sugestões coerentes e editáveis para Free Fire no PC (emuladores) e Android. Nenhuma configuração é alterada automaticamente dentro do jogo.
        </p>
      </div>

      {/* Two-column layout inspired by reference screenshot */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        {/* Left: Input Form */}
        <section className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-6 space-y-4">
          <h3 className="font-display text-2xl font-bold text-[var(--text-primary)]">
            Configurar detalhes
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1.5">
                Tipo de dispositivo
              </label>
              <select
                value={input.deviceType}
                onChange={(e) => {
                  const dt = e.target.value as DeviceType;
                  setInput((prev) => ({
                    ...prev,
                    deviceType: dt,
                    dpi: dt === 'mobile' ? 480 : 800,
                    emulator: dt === 'mobile' ? 'none' : prev.emulator === 'none' ? 'bluestacks' : prev.emulator,
                  }));
                }}
                className="w-full px-3.5 py-2.5 rounded-lg bg-[var(--bg-surface-elevated)] border border-[var(--border-subtle)] text-sm text-[var(--text-primary)] focus:outline-none focus:border-[#FF7900]"
              >
                <option value="pc">PC</option>
                <option value="notebook">Notebook</option>
                <option value="mobile">Celular (Android)</option>
              </select>
            </div>

            {input.deviceType === 'mobile' ? (
              <div>
                <label className="block text-xs text-[var(--text-secondary)] mb-1.5">
                  Categoria do aparelho
                </label>
                <select
                  value={input.deviceTier}
                  onChange={(e) =>
                    setInput((prev) => ({ ...prev, deviceTier: e.target.value as DeviceTier }))
                  }
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[var(--bg-surface-elevated)] border border-[var(--border-subtle)] text-sm text-[var(--text-primary)] focus:outline-none focus:border-[#FF7900]"
                >
                  <option value="basico">Entrada / Básico</option>
                  <option value="intermediario">Intermediário</option>
                  <option value="avancado">Avançado / Topo</option>
                </select>
              </div>
            ) : (
              <div>
                <label className="block text-xs text-[var(--text-secondary)] mb-1.5">
                  Emulador
                </label>
                <select
                  value={input.emulator}
                  onChange={(e) =>
                    setInput((prev) => ({ ...prev, emulator: e.target.value as EmulatorType }))
                  }
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[var(--bg-surface-elevated)] border border-[var(--border-subtle)] text-sm text-[var(--text-primary)] focus:outline-none focus:border-[#FF7900]"
                >
                  {Object.entries(EMULATOR_LABELS).map(([k, label]) => (
                    <option key={k} value={k}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-1.5">
              Modelo do dispositivo (opcional)
            </label>
            <input
              type="text"
              value={input.deviceModel}
              onChange={(e) => setInput((prev) => ({ ...prev, deviceModel: e.target.value }))}
              placeholder={input.deviceType === 'mobile' ? 'Ex.: Redmi Note 12 / Galaxy A54' : 'Ex.: Ryzen 5 + Mouse G203'}
              className="w-full px-3.5 py-2.5 rounded-lg bg-[var(--bg-surface-elevated)] border border-[var(--border-subtle)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[#FF7900]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1.5">
                {input.deviceType === 'mobile' ? 'DPI da tela (menor largura)' : 'DPI do mouse'}
              </label>
              <input
                type="number"
                min={200}
                max={3200}
                step={20}
                value={input.dpi}
                onChange={(e) =>
                  setInput((prev) => ({ ...prev, dpi: Number(e.target.value) || 800 }))
                }
                className="w-full px-3.5 py-2.5 rounded-lg bg-[var(--bg-surface-elevated)] border border-[var(--border-subtle)] font-mono-tabular text-sm text-[var(--text-primary)] focus:outline-none focus:border-[#FF7900]"
              />
              {input.deviceType !== 'mobile' && (
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {[400, 800, 1200, 1600].map((val) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setInput((prev) => ({ ...prev, dpi: val }))}
                      className={`px-2 py-1 rounded text-[11px] font-mono-tabular cursor-pointer transition-colors ${
                        input.dpi === val
                          ? 'bg-[#FF7900] text-[#0A0A0A] font-semibold'
                          : 'bg-[var(--bg-surface-elevated)] text-[var(--text-muted)] border border-[var(--border-subtle)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      {val}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1.5">
                Resolução
              </label>
              <select
                value={`${input.resolutionWidth}x${input.resolutionHeight}`}
                onChange={(e) => applyPresetRes(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-[var(--bg-surface-elevated)] border border-[var(--border-subtle)] font-mono-tabular text-sm text-[var(--text-primary)] focus:outline-none focus:border-[#FF7900]"
              >
                <option value="1280x720">1280×720</option>
                <option value="1600x900">1600×900</option>
                <option value="1920x1080">1920×1080</option>
                <option value="2400x1080">2400×1080 (Mobile)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1.5">
                Estilo de jogo
              </label>
              <select
                value={input.playstyle}
                onChange={(e) =>
                  setInput((prev) => ({ ...prev, playstyle: e.target.value as PlaystyleType }))
                }
                className="w-full px-3.5 py-2.5 rounded-lg bg-[var(--bg-surface-elevated)] border border-[var(--border-subtle)] text-sm text-[var(--text-primary)] focus:outline-none focus:border-[#FF7900]"
              >
                <option value="capa">Capa</option>
                <option value="precisao">Precisão</option>
                <option value="equilibrado">Equilibrado</option>
                <option value="agressivo">Agressivo</option>
                <option value="controle">Controle</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1.5">
                Preferência
              </label>
              <select
                value={input.preference}
                onChange={(e) =>
                  setInput((prev) => ({ ...prev, preference: e.target.value as SensiPreference }))
                }
                className="w-full px-3.5 py-2.5 rounded-lg bg-[var(--bg-surface-elevated)] border border-[var(--border-subtle)] text-sm text-[var(--text-primary)] focus:outline-none focus:border-[#FF7900]"
              >
                <option value="controlada">Mira mais controlada</option>
                <option value="equilibrada">Sensibilidade equilibrada</option>
                <option value="rapida">Movimentação mais rápida</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => handleGenerate(0)}
              className="px-5 py-2.5 rounded-lg bg-[#FF7900] hover:bg-[#FF9A24] text-[#0A0A0A] text-sm font-semibold transition-colors cursor-pointer"
            >
              GERAR SENSI
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="px-4 py-2.5 rounded-lg bg-[var(--bg-surface-elevated)] border border-[var(--border-subtle)] text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              Resetar
            </button>
          </div>

          <p className="text-[11px] text-[var(--text-muted)]">
            Dica: se não souber o DPI exato, deixe 800 (PC) ou 480 (Android) e ajuste fino dentro do treino.
          </p>
        </section>

        {/* Right: Output 2x3 Grid */}
        <section className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 mb-4">
              <h3 className="font-display text-2xl font-bold text-[var(--text-primary)]">
                Sua Sensibilidade
              </h3>
              {values && (
                <button
                  type="button"
                  onClick={() => handleGenerate(seed + 1)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#FF9A24] hover:underline cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Gerar variação</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {SENSI_FIELDS.map((field) => (
                <div
                  key={field.key}
                  className="flex items-center justify-between gap-2 px-4 py-3.5 rounded-xl bg-[var(--bg-surface-elevated)] border border-[var(--border-subtle)]"
                >
                  <span className="text-sm text-[var(--text-secondary)]">{field.label}</span>
                  <div className="flex items-center gap-2">
                    {values ? (
                      <>
                        <input
                          type="number"
                          min={0}
                          max={200}
                          value={values[field.key]}
                          onChange={(e) => handleValueEdit(field.key, e.target.value)}
                          aria-label={field.label}
                          className="w-16 text-right font-mono-tabular text-base font-bold text-[#FF9A24] bg-transparent border-b border-transparent focus:border-[#FF7900] focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => void handleCopyOne(field.label, values[field.key])}
                          className="text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer p-1"
                          title={`Copiar ${field.label}`}
                          aria-label={`Copiar ${field.label}`}
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                      </>
                    ) : (
                      <span className="font-mono-tabular text-base text-[var(--text-muted)]">—</span>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {emulatorXY && (
              <div className="mt-3 px-4 py-3 rounded-xl bg-[#FF7900]/8 border border-[#FF7900]/25 flex items-center justify-between text-xs">
                <span className="text-[var(--text-secondary)]">
                  Sugestão de eixos ({EMULATOR_LABELS[input.emulator]})
                </span>
                <span className="font-mono-tabular font-semibold text-[#FF9A24]">
                  X: {emulatorXY.x} · Y: {emulatorXY.y}
                </span>
              </div>
            )}

            {/* Save profile input */}
            {values && (
              <div className="mt-4 flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={profileName}
                  onChange={(e) => setProfileName(e.target.value)}
                  placeholder="Nomear perfil (ex.: Rush 800 DPI)"
                  className="flex-1 px-3.5 py-2 rounded-lg bg-[var(--bg-surface-elevated)] border border-[var(--border-subtle)] text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[#FF7900]"
                />
                <button
                  type="button"
                  onClick={handleSaveProfile}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-[#FF7900] hover:bg-[#FF9A24] text-[#0A0A0A] text-xs font-semibold cursor-pointer whitespace-nowrap"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Salvar perfil</span>
                </button>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2.5 mt-4">
              <button
                type="button"
                disabled={!values}
                onClick={() => void handleCopyAll()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[var(--bg-surface-elevated)] border border-[var(--border-subtle)] hover:border-[#FF7900]/60 disabled:opacity-45 text-xs font-medium text-[var(--text-primary)] cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>Copiar tudo</span>
              </button>
              <button
                type="button"
                disabled={!values}
                onClick={handleDownloadJson}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[var(--bg-surface-elevated)] border border-[var(--border-subtle)] hover:border-[#FF7900]/60 disabled:opacity-45 text-xs font-medium text-[var(--text-primary)] cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Baixar .json</span>
              </button>
            </div>
          </div>

          <div className="mt-5 pt-4 border-t border-[var(--border-subtle)]">
            <button
              type="button"
              onClick={() => setShowCalc((v) => !v)}
              className="flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              {showCalc ? (
                <ChevronDown className="w-3.5 h-3.5" />
              ) : (
                <ChevronRight className="w-3.5 h-3.5" />
              )}
              <span>Como esses valores são calculados</span>
            </button>
            {showCalc && (
              <ul className="mt-2.5 space-y-1.5 text-xs text-[var(--text-muted)] list-disc list-inside leading-relaxed">
                {explanation.length > 0 ? (
                  explanation.map((line, i) => <li key={i}>{line}</li>)
                ) : (
                  <li>
                    A fórmula combina dispositivo, normalização inversa por DPI, resolução, estilo de jogo e preferência pessoal em valores ajustáveis (0–200).
                  </li>
                )}
              </ul>
            )}
          </div>
        </section>
      </div>

      {/* Saved profiles */}
      <section className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] overflow-hidden">
        <div className="p-5 border-b border-[var(--border-subtle)] flex items-center justify-between">
          <h3 className="font-display text-xl font-bold text-[var(--text-primary)]">
            Perfis salvos
          </h3>
          <span className="text-xs font-mono-tabular text-[var(--text-muted)]">
            {profiles.length} perfil(s)
          </span>
        </div>
        {profiles.length === 0 ? (
          <div className="py-10 text-center text-xs text-[var(--text-muted)]">
            Nenhum perfil salvo ainda. Gere uma sensibilidade e clique em &quot;Salvar perfil&quot;.
          </div>
        ) : (
          <div className="divide-y divide-[var(--border-subtle)]">
            {profiles.map((p) => (
              <div
                key={p.id}
                className="p-4 px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-white/[0.02]"
              >
                <div>
                  <div className="text-sm font-semibold text-[var(--text-primary)]">
                    {p.name}
                  </div>
                  <div className="text-xs text-[var(--text-muted)] mt-0.5 font-mono-tabular">
                    Geral {p.values.general} · Red Dot {p.values.redDot} · 2x {p.values.scope2x} · 4x {p.values.scope4x} · AWM {p.values.awm} · DPI {p.input.dpi}
                  </div>
                  <div className="text-[11px] text-[var(--text-muted)] mt-0.5">
                    {formatDateTime(p.createdAt)}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleLoadProfile(p)}
                    className="px-3 py-1.5 rounded-lg bg-[var(--bg-surface-elevated)] border border-[var(--border-subtle)] hover:border-[#FF7900] text-xs font-medium text-[var(--text-primary)] cursor-pointer"
                  >
                    Carregar
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onDeleteProfile(p.id);
                      onToast('info', 'Perfil removido.');
                    }}
                    className="p-2 rounded-lg text-[var(--text-muted)] hover:text-red-400 hover:bg-red-500/10 cursor-pointer"
                    aria-label="Excluir perfil"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
