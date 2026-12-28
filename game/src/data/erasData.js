// Dados científicos, narrativos e de gameplay fiéis ao livro
// "Do Big Bang ao Fim do Universo — Volume I: A Cronologia do Cosmos" (Cleyton D. Macedo)

export const COSMIC_CONSTANTS = [
  { symbol: 'c', name: 'Velocidade da Luz', value: '2,99792458 × 10⁸ m/s' },
  { symbol: 'G', name: 'Constante Gravitacional', value: '6,67430 × 10⁻¹¹ m³ kg⁻¹ s⁻²' },
  { symbol: 'ħ', name: 'Constante de Planck Reduzida', value: '1,054571817 × 10⁻³⁴ J·s' },
  { symbol: 'k_B', name: 'Constante de Boltzmann', value: '1,380649 × 10⁻²³ J·K⁻¹' },
  { symbol: 'α', name: 'Estrutura Fina', value: '1 / 137,036' }
];

export const ERAS = [
  {
    id: 'big-bang',
    index: 0,
    roman: 'I',
    title: 'O Big Bang e a Inflação',
    subtitle: 'Era de Planck e Grande Unificação',
    timeLabel: '10⁻⁴³ s — 10⁻³² s',
    scaleLabel: '10⁻³⁵ m (Escala de Planck)',
    temperature: '10³² K → 10²⁷ K',
    accent: '#f5b942',
    accentRgb: [0.96, 0.72, 0.26],
    ancientEcho: '“No princípio, criou Deus os céus e a terra. E a terra era sem forma e vazia; e havia trevas sobre a face do abismo.” — Gênesis 1:1–2',
    scienceEcho: '“No princípio, havia uma singularidade de densidade e temperatura infinitas; e havia simetria absoluta sobre a face do vácuo quântico.”',
    equation: 'G_{\\mu\\nu} + \\Lambda g_{\\mu\\nu} = \\frac{8\\pi G}{c^4} T_{\\mu\\nu}',
    equationLabel: 'Equações de Campo de Einstein',
    objectiveTitle: 'Quebre a Simetria Primordial',
    objectiveDesc: 'Clique na Singularidade central para carregar energia quântica e clique nos 4 Orbes das Forças Fundamentais (Gravidade, Forte, Fraca e Eletromagnetismo) para separá-las e disparar a Inflação Cósmica.',
    hint: 'Clique nos 4 orbes orbitais dourados/ciano para liberar as forças fundamentais e depois clique no núcleo para expandir o espaço-tempo!',
    codexFacts: [
      'Em 10⁻⁴³ segundos (Tempo de Planck), espaço e tempo emergem da espuma quântica.',
      'Durante a Inflação Cósmica (10⁻³⁶ a 10⁻³² s), o universo expande por um fator de 10²⁶.',
      'A quebra espontânea de simetria separa as quatro forças fundamentais que governam toda a realidade.'
    ],
    ambientFreq: 55
  },
  {
    id: 'nucleosynthesis',
    index: 1,
    roman: 'II',
    title: 'Nucleossíntese Primordial',
    subtitle: 'Forja dos Primeiros Núcleos Atômicos',
    timeLabel: '1 s — 20 min',
    scaleLabel: '10⁻¹⁵ m (Escala Nuclear)',
    temperature: '10¹⁰ K → 10⁹ K',
    accent: '#fb7185',
    accentRgb: [0.98, 0.44, 0.52],
    ancientEcho: '“Dos elementos invisíveis, a matéria toma forma e peso pela primeira vez.”',
    scienceEcho: '“Entre o primeiro segundo e os vinte minutos, prótons e nêutrons fundem-se em Hidrogênio, Hélio e traços de Lítio — a receita química do universo.”',
    equation: 'E = mc^2 \\quad \\mid \\quad p^+ + n^0 \\rightarrow {}^2\\text{H} + \\gamma',
    equationLabel: 'Equivalência Massa-Energia e Fusão Primordial',
    objectiveTitle: 'Forje 6 Núcleos Primordiais',
    objectiveDesc: 'No plasma quente primordial, clique nos pares de Prótons (dourado/rubi) e Nêutrons (ciano) para fundi-los em Deutério e Hélio-4.',
    hint: 'Clique nas esferas brilhantes de prótons e nêutrons flutuando no plasma. Cada clique funde partículas próximas em núcleos estáveis!',
    codexFacts: [
      'A assimetria matéria-antimatéria em 10⁻¹¹ s deixou 1 partícula de matéria para cada bilhão de pares aniquilados.',
      'A Nucleossíntese Primordial produziu cerca de 75% de Hidrogênio e 25% de Hélio em massa.',
      'Os prótons formados aqui existem há 13,8 bilhões de anos — e hoje compõem os átomos do seu corpo.'
    ],
    ambientFreq: 65.4
  },
  {
    id: 'recombination',
    index: 2,
    roman: 'III',
    title: 'Recombinação e a Primeira Luz',
    subtitle: 'Desacoplamento e Fundo Cósmico de Micro-ondas',
    timeLabel: '380.000 anos',
    scaleLabel: '10⁻¹⁰ m (Escala Atômica)',
    temperature: '3.000 K',
    accent: '#38bdf8',
    accentRgb: [0.22, 0.74, 0.97],
    ancientEcho: '“E disse Deus: Haja luz; e houve luz.” — Gênesis 1:3',
    scienceEcho: '“Aos 380.000 anos, os elétrons ligam-se aos núcleos. A névoa opaca se dissipa e os fótons viajam livres pela primeira vez.”',
    equation: '\\Delta x \\cdot \\Delta p \\ge \\frac{\\hbar}{2}',
    equationLabel: 'Princípio da Incerteza de Heisenberg',
    objectiveTitle: 'Estabilize 7 Átomos e Dissipe a Névoa',
    objectiveDesc: 'Clique nos Elétrons Livres (esferas azul-elétricas) para capturá-los em órbitas atômicas estáveis. A cada captura, o nevoeiro primordial se abre revelando o primeiro céu transparente!',
    hint: 'Procure os elétrons azuis orbitando agitados ao redor dos núcleos centrais e clique neles para formar átomos neutros.',
    codexFacts: [
      'Antes de 380.000 anos, o universo era uma névoa luminosa impenetrável de plasma ionizado.',
      'Quando a temperatura caiu para ~3.000 K, elétrons se uniram a prótons formando átomos neutros de Hidrogênio.',
      'A luz liberada nesse instante viaja até hoje e é detectada como a Radiação Cósmica de Fundo (CMB).'
    ],
    ambientFreq: 73.4
  },
  {
    id: 'first-stars',
    index: 3,
    roman: 'IV',
    title: 'Primeiras Estrelas e Supernovas',
    subtitle: 'População III e Enriquecimento Químico',
    timeLabel: '100 Ma — 1 bilhão de anos',
    scaleLabel: '10⁹ m — 10²¹ m (Estrelas e Galáxias)',
    temperature: '10⁷ K nos núcleos estelares',
    accent: '#a855f7',
    accentRgb: [0.66, 0.33, 0.97],
    ancientEcho: '“Das trevas silenciosas acendem-se os primeiros luzeiros no firmamento.”',
    scienceEcho: '“A gravidade comprime nuvens primordiais até acender gigantes azuis. Ao morrerem em supernovas, elas forjam carbono, oxigênio e ferro.”',
    equation: 'F = G \\frac{m_1 m_2}{r^2}',
    equationLabel: 'Gravitação Universal — Colapso Estelar',
    objectiveTitle: 'Acenda 5 Estrelas e Detone a Supernova',
    objectiveDesc: 'Clique nos bolsões de gás nebuloso para comprimi-los gravitacionalmente até a ignição nuclear. Quando a estrela gigante central atingir massa crítica, clique nela para disparar a Supernova!',
    hint: 'Clique nas nuvens roxas/douradas ao redor para acender estrelas. Por fim, clique na supergigante central pulsante!',
    codexFacts: [
      'As estrelas de População III eram colossais (até centenas de massas solares) e viveram poucos milhões de anos.',
      'Sem supernovas, o universo só teria Hidrogênio e Hélio — nenhum planeta rochoso e nenhuma vida existiriam.',
      'O ferro no seu sangue e o carbono no seu DNA foram forjados no coração de estrelas que morreram antes do Sol nascer.'
    ],
    ambientFreq: 82.4
  },
  {
    id: 'solar-system',
    index: 4,
    roman: 'V',
    title: 'Nascimento do Sistema Solar',
    subtitle: 'Disco Protoplanetário e a Terra Primitiva',
    timeLabel: '9,2 bilhões de anos (há 4,6 bi)',
    scaleLabel: '10¹² m (Escala Planetária)',
    temperature: '5.778 K (Sol) / 288 K (Terra)',
    accent: '#f59e0b',
    accentRgb: [0.96, 0.62, 0.04],
    ancientEcho: '“Uma nuvem de poeira de estrelas antigas gira em silêncio e condensa o nosso lar.”',
    scienceEcho: '“Sob o comando da conservação do momento angular, um disco protoplanetário esculpe mundos rochosos e gigantes gasosos ao redor de uma estrela amarela.”',
    equation: 'T^2 = \\frac{4\\pi^2}{GM} a^3',
    equationLabel: 'Terceira Lei de Kepler',
    objectiveTitle: 'Esculpa os 5 Mundos do Sistema Solar',
    objectiveDesc: 'Clique nos embriões planetários em órbita ao redor do Proto-Sol (Mercúrio/Vênus, Terra, Marte, Júpiter e Saturno) para estabilizar suas órbitas e consolidar a Zona Habitável.',
    hint: 'Clique nos anéis/embriões planetários brilhantes que orbitam o Sol até que todos os 5 mundos estejam formados!',
    codexFacts: [
      'Nosso Sistema Solar nasceu há 4,6 bilhões de anos do colapso de uma nebulosa enriquecida por supernovas anteriores.',
      'A Terra formou-se na Zona Habitável — distância exata onde a água pode permanecer líquida na superfície.',
      'Cometas e asteroides no bombardeamento primordial trouxeram grande parte da água dos nossos oceanos.'
    ],
    ambientFreq: 98.0
  },
  {
    id: 'origin-of-life',
    index: 5,
    roman: 'VI',
    title: 'Origem da Vida na Terra',
    subtitle: 'Éon Arqueano — Química Torna-se Biologia',
    timeLabel: 'Há 4,0 — 3,5 bilhões de anos',
    scaleLabel: '10⁻⁹ m (Escala Molecular / DNA)',
    temperature: 'Oceanos primordiais (310–350 K)',
    accent: '#10b981',
    accentRgb: [0.06, 0.73, 0.51],
    ancientEcho: '“Produza a terra alma vivente; das águas primitivas desperta o sopro da vida.” — Gênesis 1:24',
    scienceEcho: '“Nas fontes hidrotermais do oceano arqueano, a química do carbono descobre a autocatálise, a membrana e o código replicável.”',
    equation: 'i\\hbar \\frac{\\partial \\psi}{\\partial t} = \\hat{H}\\psi',
    equationLabel: 'Equação de Schrödinger — Ligações Químicas da Vida',
    objectiveTitle: 'Sintetize os 6 Blocos da Biogênese',
    objectiveDesc: 'Clique nas moléculas orgânicas primordiais (H₂O, Carbono, Aminoácidos, Lipídios, Nucleotídeos e ATP) orbitando a Terra primitiva para tecer a Dupla Hélice e despertar a primeira célula (LUCA).',
    hint: 'Clique nos 6 nós moleculares esmeralda e ciano ao redor do planeta para construir a hélice de DNA 3D!',
    codexFacts: [
      'A química orgânica usa apenas 6 elementos principais (CHNOPS) — todos forjados em estrelas.',
      'Há cerca de 3,8 bilhões de anos surgiu LUCA, o Último Ancestral Comum Universal de toda vida terrestre.',
      'A fotossíntese das cianobactérias desencadeou a Revolução do Oxigênio, transformando a atmosfera para sempre.'
    ],
    ambientFreq: 110.0
  },
  {
    id: 'consciousness',
    index: 6,
    roman: 'VII',
    title: 'Evolução da Consciência',
    subtitle: 'Da Explosão Cambriana ao Cosmos que se Conhece',
    timeLabel: '540 Ma — Presente (13,8 bi)',
    scaleLabel: 'Árvore da Vida & Rede Neural',
    temperature: 'Biosfera em Equilíbrio',
    accent: '#fbbf24',
    accentRgb: [0.98, 0.75, 0.14],
    ancientEcho: '“E o cosmos ganhou olhos para contemplar a si mesmo e voz para cantar sua própria origem.”',
    scienceEcho: '“De células eucarióticas à Explosão Cambriana, dos mamíferos ao neocórtex humano: a poeira de estrelas torna-se consciente.”',
    equation: 'I = -\\sum_i p_i \\log_2(p_i)',
    equationLabel: 'Entropia da Informação e Complexidade Neural',
    objectiveTitle: 'Desperte os 6 Marcos da Consciência',
    objectiveDesc: 'Acenda os nós da Árvore da Vida e da Rede Neural Cósmica (Cambriano → Florestas → Mamíferos → Linguagem → Ciência → Compreensão) conectando a Terra às estrelas.',
    hint: 'Clique nos 6 nodos dourados de luz ao longo da coroa neural ao redor da Terra para completar o despertar da consciência!',
    codexFacts: [
      'Há 540 milhões de anos, a Explosão Cambriana inventou quase todos os planos corporais animais conhecidos.',
      'Há 66 milhões de anos, o impacto de Chicxulub encerrou a era dos dinossauros não-avianos e abriu caminho aos mamíferos.',
      'Hoje, após 13,8 bilhões de anos, a matéria do universo construiu telescópios e equações para ler sua própria história.'
    ],
    ambientFreq: 130.8
  },
  {
    id: 'cosmic-future',
    index: 7,
    roman: 'VIII',
    title: 'O Futuro Cósmico',
    subtitle: 'Era Degenerada, Buracos Negros e Eternidade',
    timeLabel: '10¹⁰ — 10¹⁰⁰⁺ anos',
    scaleLabel: 'Horizonte Cósmico',
    temperature: 'T → 0 K (Vácuo Quântico)',
    accent: '#818cf8',
    accentRgb: [0.51, 0.55, 0.97],
    ancientEcho: '“Os céus e a terra passarão, mas a harmonia inscrita no ser ecoa além do tempo.”',
    scienceEcho: '“Em 10¹⁴ anos a última estrela se apaga; em 10⁶⁷ anos os buracos negros evaporam por radiação Hawking, devolvendo sua informação ao vácuo quântico.”',
    equation: 'S = k_B \\ln \\Omega \\quad \\mid \\quad T_H = \\frac{\\hbar c^3}{8\\pi G M k_B}',
    equationLabel: 'Segunda Lei da Termodinâmica e Temperatura de Hawking',
    objectiveTitle: 'Preservação da Memória Cósmica',
    objectiveDesc: 'Colete os 6 Fótons de Memória (Matéria, Estrelas, Planetas, Vida, Consciência e Compreensão) orbitando o Horizonte de Eventos do Buraco Negro Supermassivo antes que o ciclo se feche.',
    hint: 'Clique nos 6 fragmentos luminosos dourados no disco de acreção do buraco negro para eternizar a Crônica do Cosmos!',
    codexFacts: [
      'Daqui a 5 bilhões de anos, o Sol expandirá como gigante vermelha e depois se tornará uma anã branca.',
      'Em ~10¹⁴ anos termina a Era Estelar; apenas anãs negras, estrelas de nêutrons e buracos negros restarão.',
      'Mesmo no silêncio de 10¹⁰⁰ anos, flutuações quânticas no vácuo guardam a possibilidade de novos começos.'
    ],
    ambientFreq: 49.0
  }
];
