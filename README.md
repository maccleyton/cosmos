<div align="center">

<img src="./01.%20A%20Cronologia%20do%20Cosmos.png" alt="Capa — Do Big Bang ao Fim do Universo: A Cronologia do Cosmos" width="320" />

# COSMOS — Do Big Bang ao Fim do Universo
### *Uma Jornada Integrada pela Física, Química e Biologia*

[![Babylon.js](https://img.shields.io/badge/3D%20Engine-Babylon.js%208-e8a838?style=flat-square)](https://www.babylonjs.com/)
[![Anime.js](https://img.shields.io/badge/Animações-Anime.js%20v4-38bdf8?style=flat-square)](https://animejs.com/)
[![MathJax](https://img.shields.io/badge/LaTeX-MathJax%20SVG-a855f7?style=flat-square)](https://www.mathjax.org/)
[![Vite](https://img.shields.io/badge/Bundler-Vite%206-10b981?style=flat-square)](https://vitejs.dev/)

</div>

---

## Visão Geral

**COSMOS** é um ecossistema web interativo em 3D baseado na obra *Do Big Bang ao Fim do Universo — Volume I: A Cronologia do Cosmos* (Cleyton D. Macedo). O projeto une ciência rigorosa, narrativa filosófica e visualização 3D em tempo real em três experiências conectadas:

| Experiência | Arquivo | Descrição |
| :--- | :--- | :--- |
| **Portal Cósmico 3D** | `index.html` | Página inicial animada com **3 laboratórios 3D interativos** (Estruturas do Universo, Enciclopédia com 27 Corpos Celestes & Fenômenos, e Composição Cósmica com Gráfico Donut). |
| **Jogo 3D — A Cronologia Jogável** | `timeline.html` | Jogo interativo em **Babylon.js** percorrendo **8 Grandes Eras** (do Vácuo Quântico ao Futuro Cósmico), com mecânicas únicas, **12 condições reais de falha**, **Simulador Paramétrico do Meteoro da Terra** e **4 Finais Dinâmicos**. |
| **Modo História Completo** | `history.html` | Transcrição integral das **41.717 linhas (200.074 palavras em 67 seções)** do livro, com **fundo WebGL dinâmico**, áudio ambiente procedural e equações **LaTeX renderizadas em SVG via MathJax**. |

---

## O Jogo 3D (`timeline.html`)

### As 8 Grandes Eras Jogáveis

| Era | Escala & Tempo | Mecânica Principal | Riscos e Condições de Falha (Colapso Cósmico) |
| :--- | :--- | :--- | :--- |
| **I — Big Bang e Inflação** | $10^{-43}\text{ s} \to 10^{-32}\text{ s}$ | Calibre a **Energia de Planck (68%–92%)** no Vácuo Quântico para detonar o Big Bang e separe as **4 Forças Fundamentais**. | *Vácuo Estéril* (`< 68%`), *Big Crunch Instantâneo* (`> 92%`), *Aniquilação Matéria-Antimatéria* (`-35%`). |
| **II — Nucleossíntese Primordial** | $1\text{ s} \to 20\text{ min}$ | Funda **6 pares de prótons e nêutrons** em Deutério, Hélio-3, Hélio-4 e Lítio-7 antes que o plasma esfrie. | Pósitrons instáveis (`-28%`) e resfriamento → *Congelamento Nuclear*. |
| **III — Recombinação e Primeira Luz** | $380.000\text{ anos}$ | Capture **7 elétrons livres** em órbitas atômicas para dissipar a névoa opaca e liberar a Radiação Cósmica de Fundo (CMB). | Fótons ionizantes (`-30%`) → *Universo Opaco (Plasma Eterno)*. |
| **IV — Primeiras Estrelas e Supernovas** | $100\text{ Ma} \to 1\text{ bi}$ | Comprima **4 nuvens moleculares** (População III) e detone a **Supernova** central para forjar carbono, oxigênio e ferro. | Anomalias gravitacionais (`-30%`) → *Colapso em Buraco Negro Silencioso*. |
| **V — Nascimento do Sistema Solar** | Há $4{,}6\text{ bi anos}$ | Consolide **5 mundos** (Vênus, Terra na Zona Habitável, Marte, Júpiter e Saturno) ao redor do Proto-Sol. | Asteroides errantes drenam estabilidade até serem interceptados (`+14%`) → *Terra Ejetada*. |
| **VI — Origem da Vida na Terra** | Há $4{,}0 \to 3{,}5\text{ bi}$ | Sintetize **6 blocos moleculares** (H₂O, C, Aminoácidos, Lipídios, Nucleotídeos, ATP) tecendo a **Dupla Hélice de DNA 3D**. | Pulsos de Radiação UV (`-28%`) → *Terra Estéril*. |
| **VII — Meteoro & Consciência** | $66\text{ Ma} \to \text{Hoje}$ | **Fase 1:** Configure o **Meteoro de Chicxulub** (**Massa/Diâmetro**, **Composição**, **Ângulo** e **Velocidade**).<br>**Fase 2:** Desperte os **6 Marcos da Consciência**. | `< 15M MT` → *Era dos Dinossauros Eterna*; `> 250M MT` → *Esterilização Planetária Total*; biosfera zerada → *Inverno de Impacto*. |
| **VIII — O Futuro Cósmico** | $10^{10} \to 10^{100+}\text{ anos}$ | Colete os **6 Fótons de Memória** orbitando o Buraco Negro Supermassivo antes da Evaporação de Hawking. | Singularidades de Entropia (`-30%`) → *Esquecimento Entrópico (Morte Térmica)*. |

### Os 4 Finais Dinâmicos (Consequência dos Parâmetros)
O desfecho da **Era VIII** é calculado automaticamente pelo motor `CosmicDestiny.js` a partir do **Perfil Cósmico** acumulado ao longo da sua partida (Ignição de Planck, Estabilidade Média, Energia de Chicxulub e Universos Colapsados):
- **Big Bounce (Renascimento Cíclico):** Ignição de Planck na faixa mais densa (`68%–75%`).
- **Big Freeze (Expansão Eterna):** Ignição de Planck elevada (`> 84%`).
- **Big Rip (Grande Rasgo):** Alta entropia acumulada (estabilidade média `< 58%` ou `4+` colapsos).
- **Equilíbrio Harmonioso (Final Secreto):** Sintonia fina suprema (`76%–84%` em Planck + estabilidade média `≥ 70%` + Chicxulub entre `30–180M MT`).

---

## Enciclopédia 3D no Portal (`index.html`)

- **Estruturas & Escalas do Universo (3D):** `13,8 bi` anos (Cone de Expansão), `93 bi al` (Horizonte Cósmico), `~2 tri` galáxias (Teia Cósmica).
- **16 Categorias de Corpos Celestes em 3D:** Estrelas (todos os tipos espectrais), Nebulosas, Pilares da Criação, Galáxias, Constelações em profundidade 3D (Órion), Luas, Planetas (todos os tipos), Sistema Planetário, Cometas, Asteroides/Meteoros/Meteoritos, Cinturão de Asteroides, Disco Protoplanetário/Protoestelar, Estrela de Nêutrons (Pulsar, Magnetar, Pulsar de Milissegundos), Buraco Negro & Quasar, Halos Gravitacionais e Teia Cósmica.
- **11 Fenômenos Cósmicos em 3D:** Supernova, Kilonova, Hipernova, Vento Solar, Ejeção de Massa Coronal (CME), Campos Magnéticos, Radiação, Raios Cósmicos, Blazares, Colisão de Corpos Celestes e Disco de Acreção.
- **Composição do Universo:** Gráfico Donut interativo (`68,3%` Energia Escura, `26,8%` Matéria Escura & Halos, `4,9%` Matéria Bariônica) sincronizado com palco 3D (incluindo Teia Cósmica e Antimatéria).

---

## Como Executar Localmente

### Pré-requisitos
- **Node.js 18+** (testado com Node v24)

### 1. Servir o projeto pronto imediatamente
Os bundles de produção (`game/dist/`, `game/dist-portal/`, `book-chapters/` e `vendor/`) já estão incluídos no repositório. Basta rodar:

```bash
node game/serve.mjs
```

E acessar no navegador:
- **Portal 3D:** `http://127.0.0.1:4175/index.html`
- **Jogo 3D:** `http://127.0.0.1:4175/timeline.html`
- **Modo História Completo:** `http://127.0.0.1:4175/history.html`

### 2. Desenvolvimento e Recompilação
Se quiser editar o código-fonte do jogo 3D, do portal 3D ou do livro:

```bash
cd game
npm install

# Servidor de desenvolvimento do jogo 3D
npm run dev

# Compilar o jogo 3D e sincronizar timeline.html automaticamente
npm run build

# Compilar os 3 laboratórios 3D do portal (index.html)
npm run build:portal

# Regerar os 67 capítulos JSON a partir de "01. A Cronologia do Cosmos.md"
node build-history.mjs
```

---

## Estrutura do Projeto

```text
cosmos/
├── index.html                      # Portal principal com 3 laboratórios 3D + animações Anime.js
├── timeline.html                   # Jogo 3D completo (sincronizado a partir de game/dist/)
├── history.html                    # Leitor integral do livro com WebGL dinâmico + MathJax SVG
├── 01. A Cronologia do Cosmos.md   # Manuscrito integral (41.717 linhas)
├── 01. A Cronologia do Cosmos.png  # Capa oficial da obra
├── book-chapters/                  # 67 seções JSON + manifest.json gerados do Markdown
├── vendor/mathjax/                 # MathJax tex-svg.js local para renderização LaTeX
└── game/
    ├── src/
    │   ├── core/                   # CosmosEngine.js, AudioEngine.js, CosmicDestiny.js
    │   ├── eras/                   # Era1BigBang.js ... Era8CosmicFuture.js + hazardHelper.js
    │   ├── data/                   # erasData.js (citações, equações e constantes do livro)
    │   ├── ui/                     # styles.css
    │   ├── main.js                 # Orquestrador do jogo 3D
    │   └── portal3d.js             # Laboratórios 3D do Portal (27 modelos + estruturas + composição)
    ├── vendor/anime/               # Anime.js v4 ESM local
    ├── build-history.mjs           # Transcritor Markdown -> JSON chapters com delimitadores LaTeX
    ├── sync-timeline.mjs           # Sincronizador automático de build -> timeline.html
    └── serve.mjs                   # Servidor HTTP local zero-dependências
```

---

## Licença

Consulte o arquivo [LICENSE](./LICENSE) para detalhes de licenciamento.
