# ORAGE BOOST

**Parceria Oficial:** ORAGE BOOST × LARANJA SENSI  
**Categoria:** Gaming Performance & Optimization Software  
**Plataformas suportadas:** Windows 10/11 (64 bits via Electron) e Android (via Capacitor)

---

## O que o projeto entrega

- **Dashboard**: Medidores radiais de CPU, RAM e GPU, uso de disco, especificações do sistema, gráficos em tempo real da sessão e atalhos para todos os módulos. Quando um sensor não está disponível no ambiente, o aplicativo exibe `INDISPONÍVEL` (nunca simula dados).
- **PC Optimizer**: Análise real de memória, armazenamento e pasta temporária segura, com seleção explícita, modal de confirmação e relatório pós-limpeza. Nunca toca em Documentos, Fotos, Vídeos, Downloads ou arquivos do Free Fire.
- **Anti-Lag**: Inspeção real de processos ativos e recomendações de desempenho. Processos críticos do Windows permanecem bloqueados contra encerramento.
- **GPU Cooler**: Monitoramento de temperatura, uso, VRAM e driver via `nvidia-smi` quando suportado, além de boas práticas de ventilação. Não afirma resfriar fisicamente a GPU nem altera voltagem/overclock.
- **Ping Test**: Diagnóstico real de latência, jitter e perda de pacotes contra servidores de teste pré-validados (sem permitir injeção de comandos), diferenciando o teste do ping interno do jogo.
- **FPS Monitor**: Leitura real da cadência de atualização da tela via `requestAnimationFrame` e guia educativo explicando a diferença entre FPS e Hz (60 / 120 / 144 / 165 / 240 Hz).
- **Calibrar Mira**: Área interativa com 4 modos reais (`Precisão`, `Reflexo`, `Rastreamento`, `Treino livre`), tempo de reação, precisão percentual, suporte a mouse e toque e histórico local.
- **Gerador de Sensi**: Sugestões coerentes e editáveis para PC/Emuladores (BlueStacks, LDPlayer, GameLoop, Outro, Sem emulador) e Android, com cópia individual/total, exportação `.json` e perfis salvos.
- **Guia de Precisão**: Dicas educativas pesquisáveis sobre mouse, DPI, Windows, controle e treino, com favoritos locais.
- **Histórico, Parcerias, Configurações e Sobre**: Armazenamento 100% local (`localStorage`) com backup/restauração JSON, tema escuro/claro e matriz honesta de recursos por plataforma.

---

## Segurança e Jogo Limpo

O ORAGE BOOST **não implementa** aimbot, mira automática, boneco lento, FOV externo, desbloqueio artificial de 240 FPS, manipulação de memória, injeção de código ou bypass de anticheat. No Electron:
- `contextIsolation: true`
- `nodeIntegration: false`
- `sandbox: true`
- Comunicação via IPC validado no `preload.ts` e `electron/ipc/handlers.ts`.

---

## Como executar localmente (Desenvolvimento)

```bash
npm install
npm run dev
```

Acesse `http://localhost:3000`.

Para compilar a versão web + servidor de produção:

```bash
npm run build
npm start
```

---

## Como gerar o instalador Windows (EXE)

No Windows 10/11 64 bits com Node.js 20+:

1. Instale as dependências de build desktop (caso ainda não estejam instaladas):
   ```bash
   npm install -D electron electron-builder
   ```
2. Converta o logotipo oficial (`public/assets/aistudio/image_9479c680.png`) em `build/icon.ico` (256×256).
3. Execute o comando de empacotamento:
   ```bash
   npm run dist:win
   ```

O Electron Builder gerará em `release/`:
- `ORAGE-BOOST-Setup.exe` (instalador NSIS 64 bits com atalhos e desinstalador)
- `ORAGE-BOOST-Portable.exe` (versão portátil)

> Nota: A compilação final do `.exe` precisa ser executada em ambiente com Electron/Windows (ou Wine configurado).

---

## Como gerar o aplicativo Android (APK)

Com Node.js, Android Studio e JDK 17 instalados:

1. Instale os pacotes Capacitor:
   ```bash
   npm install @capacitor/core @capacitor/android
   npm install -D @capacitor/cli
   ```
2. Execute o script de preparação:
   ```bash
   bash scripts/prepare-android.sh
   ```
   Ou manualmente:
   ```bash
   npm run build:client
   npx cap add android
   npx cap sync android
   npx cap open android
   ```
3. No Android Studio, gere o APK em **Build > Build Bundle(s) / APK(s) > Build APK(s)** ou via terminal dentro de `android/`:
   ```bash
   ./gradlew assembleDebug
   ```

---

## Estrutura principal

```
ORAGE-BOOST/
├── electron/
│   ├── main.ts
│   ├── preload.ts
│   ├── tsconfig.electron.json
│   ├── ipc/handlers.ts
│   └── services/
│       ├── systemService.ts
│       ├── optimizerService.ts
│       └── networkService.ts
├── src/
│   ├── components/
│   ├── pages/
│   ├── services/
│   ├── data/
│   ├── types/
│   ├── utils/
│   ├── App.tsx
│   ├── index.css
│   └── main.tsx
├── scripts/prepare-android.sh
├── server.ts
├── capacitor.config.ts
├── electron-builder.yml
└── README.md
```
