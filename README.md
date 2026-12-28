<div align="center">

<img src="./01.%20A%20Cronologia%20do%20Cosmos.png" alt="Capa — Do Big Bang ao Fim do Universo: A Cronologia do Cosmos" width="320" />

# COSMOS — Do Big Bang ao Fim do Universo
### *Uma Jornada Integrada pela Física, Química e Biologia*

[![Código-Fonte: MIT](https://img.shields.io/badge/C%C3%B3digo--Fonte-MIT%20License-10b981?style=flat-square)](./LICENSE)
[![Obra Autoral: Direitos Reservados](https://img.shields.io/badge/Obra%20Autoral-Todos%20os%20Direitos%20Reservados-e8a838?style=flat-square)](./COPYRIGHT.md)
[![Babylon.js](https://img.shields.io/badge/3D%20Engine-Babylon.js%208-38bdf8?style=flat-square)](https://www.babylonjs.com/)
[![KaTeX](https://img.shields.io/badge/LaTeX-KaTeX-a855f7?style=flat-square)](https://katex.org/)

</div>

---

## Visão Geral

**COSMOS — Do Big Bang ao Fim do Universo** é um projeto autoral independente que integra uma **obra literária e científica original** (*Do Big Bang ao Fim do Universo — Volume I: A Cronologia do Cosmos*, de Cleyton Duda Macedo) a uma **experiência interativa 3D na web**, desenvolvida integralmente de forma isolada e autônoma.

O projeto reúne ciência rigorosa, narrativa filosófica e visualização tridimensional em tempo real em três módulos conectados:

| Experiência | Arquivo | Descrição |
| :--- | :--- | :--- |
| **Portal Cósmico 3D** | `index.html` | Página inicial animada com **3 laboratórios 3D interativos** (Estruturas do Universo, Enciclopédia com 27 Corpos Celestes & Fenômenos com sombreamento procedural HDR, e Composição Cósmica com Gráfico Donut). |
| **Jogo 3D — A Cronologia Jogável** | `timeline.html` | Jogo interativo em **Babylon.js** percorrendo **8 Grandes Eras** (do Vácuo Quântico ao Futuro Cósmico), com mecânicas únicas, **12 condições reais de falha**, **Simulador Paramétrico do Meteoro da Terra** e **4 Finais Dinâmicos**. |
| **Modo História Completo** | `history.html` | Transcrição integral das **41.717 linhas (200.074 palavras em 67 seções)** da obra literária, com **fundo WebGL dinâmico**, áudio ambiente procedural e equações **LaTeX renderizadas via KaTeX** em desktop e dispositivos móveis. |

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
O desfecho da **Era VIII** é calculado pelo motor `CosmicDestiny.js` a partir do **Perfil Cósmico** acumulado ao longo da partida (Ignição de Planck, Estabilidade Média, Energia de Chicxulub e Universos Colapsados):
- **Big Bounce (Renascimento Cíclico):** Ignição de Planck na faixa mais densa (`68%–75%`).
- **Big Freeze (Expansão Eterna):** Ignição de Planck elevada (`> 84%`).
- **Big Rip (Grande Rasgo):** Alta entropia acumulada (estabilidade média `< 58%` ou `4+` colapsos).
- **Equilíbrio Harmonioso (Final Secreto):** Sintonia fina suprema (`76%–84%` em Planck + estabilidade média `≥ 70%` + Chicxulub entre `30–180M MT`).

---

## Enciclopédia 3D no Portal (`index.html`)

- **Estruturas & Escalas do Universo (3D):** `13,8 bi` anos (Cone de Expansão), `93 bi al` (Horizonte Cósmico), `~2 tri` galáxias (Teia Cósmica volumétrica).
- **16 Categorias de Corpos Celestes em 3D:** Estrelas (todos os tipos espectrais com fotosfera convectiva e coroa Fresnel), Nebulosas, Pilares da Criação, Galáxias, Constelações em profundidade 3D (Órion), Luas, Planetas (todos os tipos, nuvens e anéis com Divisão de Cassini), Sistema Planetário, Cometas, Asteroides/Meteoros/Meteoritos, Cinturão de Asteroides, Disco Protoplanetário/Protoestelar, Estrela de Nêutrons (Pulsar, Magnetar, Pulsar de Milissegundos), Buraco Negro & Quasar, Halos Gravitacionais e Teia Cósmica.
- **11 Fenômenos Cósmicos em 3D:** Supernova, Kilonova, Hipernova, Vento Solar, Ejeção de Massa Coronal (CME), Campos Magnéticos, Radiação, Raios Cósmicos, Blazares, Colisão de Corpos Celestes e Disco de Acreção Relativístico.
- **Composição do Universo:** Gráfico Donut interativo (`68,3%` Energia Escura, `26,8%` Matéria Escura & Halos, `4,9%` Matéria Bariônica) sincronizado com palco 3D (incluindo Teia Cósmica e Antimatéria).

---

## Como Executar Localmente

### Pré-requisitos
- **Node.js 18+**

### 1. Servir o projeto imediatamente
```bash
node game/serve.mjs
```
Acesse no navegador:
- **Portal 3D:** `http://127.0.0.1:4175/index.html`
- **Jogo 3D:** `http://127.0.0.1:4175/timeline.html`
- **Modo História Completo:** `http://127.0.0.1:4175/history.html`

### 2. Desenvolvimento e Recompilação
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
├── index.html                      # Portal principal com 3 laboratórios 3D + animações
├── timeline.html                   # Jogo 3D completo (sincronizado a partir de game/dist/)
├── history.html                    # Leitor integral da obra com WebGL dinâmico + KaTeX
├── 01. A Cronologia do Cosmos.md   # Manuscrito literário autoral (Direitos Reservados)
├── 01. A Cronologia do Cosmos.png  # Arte oficial de capa (Direitos Reservados)
├── book-chapters/                  # 67 seções JSON derivadas do manuscrito (Direitos Reservados)
├── vendor/katex/                   # KaTeX local para renderização matemática (Terceiros)
├── LICENSE                         # Licença MIT aplicável ao código-fonte original
├── COPYRIGHT.md                    # Aviso de direitos autorais reservados da obra literária e artes
├── THIRD_PARTY_LICENSES.md         # Licenças de bibliotecas e recursos de terceiros
└── game/
    ├── src/
    │   ├── core/                   # CosmosEngine.js, ProceduralMaterials.js, AudioEngine.js, CosmicDestiny.js
    │   ├── eras/                   # Era1BigBang.js ... Era8CosmicFuture.js + hazardHelper.js
    │   ├── data/                   # erasData.js
    │   ├── ui/                     # styles.css
    │   ├── main.js                 # Orquestrador do jogo 3D
    │   └── portal3d.js             # Laboratórios 3D do Portal
    ├── vendor/                     # Anime.js v4 e avisos de licença de terceiros
    ├── build-history.mjs           # Transcritor Markdown -> JSON chapters
    ├── sync-timeline.mjs           # Sincronizador automático de build -> timeline.html
    └── serve.mjs                   # Servidor HTTP local
```

---

## Licenciamento e Direitos Autorais

Este repositório contém **patrimônios intelectuais distintos** e **não está integralmente sob uma única licença**. O licenciamento divide-se da seguinte forma:

1. **Código-Fonte Original — [Licença MIT](./LICENSE)**  
   O código-fonte original desenvolvido para a mecânica interativa, motores 3D procedurais, scripts de automação e estrutura de software do COSMOS é disponibilizado sob a **[Licença MIT](./LICENSE)** (*Copyright (c) 2026 Cleyton Duda Macedo*), permitindo uso pessoal e comercial, modificação, distribuição e criação de softwares derivados, observadas as condições da licença.

2. **Obra Literária, Textos e Conteúdos Autorais — [Todos os Direitos Reservados](./COPYRIGHT.md)**  
   A obra literária e científica *Do Big Bang ao Fim do Universo — Volume I: A Cronologia do Cosmos* (`01. A Cronologia do Cosmos.md`), os capítulos estruturados em `book-chapters/`, os textos narrativos e editoriais autorais, bem como a ilustração de capa (`01. A Cronologia do Cosmos.png` / `cover.png`) e demais elementos visuais autorais pertencem a **Cleyton Duda Macedo** com **todos os direitos reservados**, conforme estabelecido em **[COPYRIGHT.md](./COPYRIGHT.md)**. A Licença MIT do código-fonte **não autoriza** a reprodução, adaptação ou redistribuição da obra literária ou de suas artes sem permissão prévia do titular.

3. **Bibliotecas e Recursos de Terceiros — [THIRD_PARTY_LICENSES.md](./THIRD_PARTY_LICENSES.md)**  
   Componentes de terceiros utilizados ou distribuídos no projeto (como **Babylon.js** sob Apache-2.0, **Anime.js** sob MIT e **KaTeX** sob MIT / fontes sob SIL OFL 1.1) permanecem regidos por suas respectivas licenças originais, detalhadas em **[THIRD_PARTY_LICENSES.md](./THIRD_PARTY_LICENSES.md)**.
