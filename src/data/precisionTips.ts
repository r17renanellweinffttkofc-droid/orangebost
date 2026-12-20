export interface PrecisionTip {
  id: string;
  category: 'Sensibilidade' | 'Mouse & DPI' | 'Windows' | 'Treino' | 'Mobile';
  title: string;
  summary: string;
  steps: string[];
  level: 'Iniciante' | 'Intermediário' | 'Avançado';
}

export const PRECISION_TIPS: PrecisionTip[] = [
  {
    id: 'tip-adjust-sensi',
    category: 'Sensibilidade',
    title: 'Como ajustar sua sensibilidade sem ficar trocando todo dia',
    summary:
      'Escolha uma base coerente e teste em sala de treinamento por pelo menos 3 sessões antes de alterar números.',
    steps: [
      'Comece pela Geral: faça um movimento confortável e veja se você completa ~180° sem levantar o mouse ou esgotar a tela.',
      'Se a mira passar da cabeça com frequência, reduza entre 4 e 8 pontos.',
      'Se a mira travar no peito mesmo com puxada firme, aumente entre 4 e 8 pontos.',
      'Mantenha o ajuste fino apenas depois de aquecer por 10 minutos.',
    ],
    level: 'Iniciante',
  },
  {
    id: 'tip-pointer-windows',
    category: 'Windows',
    title: 'Velocidade do ponteiro no Windows',
    summary:
      'Desativar a aceleração do mouse garante que a mesma distância física gere sempre o mesmo deslocamento na mira.',
    steps: [
      'Abra Painel de Controle > Mouse > Opções do Ponteiro.',
      'Posicione o controle de velocidade no 6º traço (meio) como referência neutra.',
      'Desmarque a opção "Aprimorar precisão do ponteiro".',
      'Aplique as alterações e teste no modo Precisão do Aim Calibrator.',
    ],
    level: 'Iniciante',
  },
  {
    id: 'tip-dpi-guide',
    category: 'Mouse & DPI',
    title: 'Entendendo o DPI do mouse e DPI de tela',
    summary:
      'DPI alto não significa automaticamente mais precisão. O equilíbrio entre hardware e espaço físico é o mais importante.',
    steps: [
      'Em PC/emulador, 800 DPI a 1200 DPI costuma oferecer resposta limpa sem tremor excessivo.',
      'Mousepads menores combinam com DPI um pouco maior; mousepads amplos permitem 400–800 DPI com mais controle.',
      'No celular Android, evite valores extremos de menor largura que distorcem a interface do sistema.',
      'Sempre ajuste a sensibilidade dentro do jogo junto com o DPI para manter conforto.',
    ],
    level: 'Intermediário',
  },
  {
    id: 'tip-recoil-control',
    category: 'Treino',
    title: 'Controle de rajada e puxada progressiva',
    summary:
      'Movimentos bruscos e curtos geram inconsistência. A constância vem da velocidade uniforme do pulso ou polegar.',
    steps: [
      'Divida seu treino em blocos de 3 minutos: rajadas curtas, troca de alvo e rastreamento.',
      'Observe se seus erros são por excesso de velocidade (passando do alvo) ou atraso (ficando abaixo).',
      'Em armas de longo alcance, prefira rajadas de 3 a 5 disparos em vez de segurar o gatilho.',
      'Use o modo Rastreamento do Calibrar Mira para suavizar a movimentação lateral.',
    ],
    level: 'Intermediário',
  },
  {
    id: 'tip-capa-technique',
    category: 'Treino',
    title: 'Fundamentos da puxada de capa legítima',
    summary:
      'Posicionamento prévio da mira na altura do peito/ombro reduz a distância necessária de puxada vertical.',
    steps: [
      'Mantenha a mira sempre na altura média da cabeça antes de abrir ângulos.',
      'Use um movimento vertical suave e proporcional à distância do alvo.',
      'A curta distância, a puxada tende a ser mais longa; a longa distância, mais curta e controlada.',
      'Priorize consistência de acerto acima de velocidade extrema.',
    ],
    level: 'Avançado',
  },
  {
    id: 'tip-mobile-touch',
    category: 'Mobile',
    title: 'Postura e aderência no celular Android',
    summary:
      'Temperatura da tela e suor alteram diretamente o atrito do dedo durante partidas longas.',
    steps: [
      'Limpe a tela antes das partidas e evite carregar o celular enquanto joga em clima quente.',
      'Reduza o brilho máximo se o aparelho estiver aquecendo para evitar queda de desempenho.',
      'Mantenha uma distância confortável entre o botão de disparo e a borda inferior da tela.',
      'Faça pausas curtas entre sessões para reduzir fadiga no polegar.',
    ],
    level: 'Iniciante',
  },
  {
    id: 'tip-profile-choice',
    category: 'Sensibilidade',
    title: 'Como escolher configurações adequadas para seu estilo',
    summary:
      'Cada função no squad pede um compromisso diferente entre agilidade e estabilidade.',
    steps: [
      'Rush/Agressivo: priorize Geral mais ágil para virar rapidamente em trocas curtas.',
      'Suporte/Média distância: reduza um pouco a 2x e 4x para rajadas mais estáveis.',
      'Sniper/AWM: mantenha a mira AWM significativamente menor que a Geral.',
      'Salve perfis separados no Gerador de Sensi para comparar seus resultados no histórico.',
    ],
    level: 'Intermediário',
  },
];
