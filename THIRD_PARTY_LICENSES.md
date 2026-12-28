# Licenças e Componentes de Terceiros (`THIRD_PARTY_LICENSES`)

O projeto **COSMOS — Do Big Bang ao Fim do Universo** utiliza bibliotecas, ferramentas e fontes tipográficas de terceiros sob suas respectivas licenças originais. A [Licença MIT](./LICENSE) do código-fonte original do COSMOS **não altera nem substitui** os termos de licenciamento dos componentes listados abaixo.

---

## 1. Bibliotecas Redistribuídas / Incorporadas em Produção

### 1.1. Babylon.js (`@babylonjs/core` v8.56.2)
- **Uso no projeto:** Motor de renderização WebGL 3D, sistema de partículas, câmeras, iluminação e pós-processamento HDR compilado nos bundles `game/dist/assets/*` e `game/dist-portal/assets/*`.
- **Licença:** **Apache License 2.0**
- **Arquivos de licença e atribuição locais:** [`game/vendor/BABYLONJS_LICENSE.md`](./game/vendor/BABYLONJS_LICENSE.md) e [`game/vendor/BABYLONJS_NOTICE.md`](./game/vendor/BABYLONJS_NOTICE.md)
- **Observação para redistribuição:** Ao redistribuir os bundles compilados em `game/dist/` ou `game/dist-portal/`, os avisos da Apache License 2.0 e o arquivo `NOTICE` aplicáveis ao Babylon.js devem ser mantidos (Seção 4 da Apache-2.0).

### 1.2. Anime.js v4
- **Uso no projeto:** Animações de interface, transições de HUD e efeitos de entrada no Portal e no Jogo 3D (`game/vendor/anime/anime.esm.min.js`).
- **Titular:** Copyright (c) 2025 Julian Garnier
- **Licença:** **MIT License**
- **Arquivo de licença local:** [`game/vendor/anime/LICENSE.md`](./game/vendor/anime/LICENSE.md)

### 1.3. KaTeX (Código e Fontes Matemáticas)
- **Uso no projeto:** Renderização tipográfica de expressões e equações LaTeX no Modo História (`history.html`) e no HUD do Jogo 3D (`timeline.html`), localizado em `vendor/katex/`.
- **Titular:** Copyright (c) 2013–2020 Khan Academy and other contributors
- **Licença do código (`katex.min.js`, `auto-render.min.js`, `katex.min.css`):** **MIT License** ([`vendor/katex/LICENSE`](./vendor/katex/LICENSE))
- **Licença das fontes matemáticas (`vendor/katex/fonts/*`):** **SIL Open Font License 1.1 (OFL-1.1)**. As fontes podem ser livremente incorporadas e redistribuídas junto com o software, desde que não sejam vendidas isoladamente como arquivos de fonte.

---

## 2. Ferramentas de Desenvolvimento (Não Redistribuídas em Produção)

### 2.1. Vite (`vite` v6.4.6)
- **Uso no projeto:** Empacotador ESM e servidor de desenvolvimento declarado em `game/package.json` (`devDependencies`).
- **Titular:** Copyright (c) Evan You & Vite contributors
- **Licença:** **MIT License**

---

## 3. Recursos Externos Carregados via Rede

### 3.1. Google Fonts (`Cinzel`, `Cormorant Garamond`, `Inter`, `Space Grotesk`, `JetBrains Mono`)
- **Uso no projeto:** Tipografia carregada via folhas de estilo remotas (`https://fonts.googleapis.com`), sem redistribuição de arquivos binários dessas fontes no repositório.
- **Licença:** **SIL Open Font License 1.1 (OFL-1.1)**.

---

## 4. Arquivos Legados de Template no Repositório

Os arquivos de backup `index.legacy.html`, `timeline.legacy.html` e `history.legacy.html` correspondem às versões estáticas anteriores preservadas no repositório para referência histórica (contendo em `index.legacy.html` a nota original `© 2026 COSMOS Template. Código aberto para personalização.`), permanecendo mantidos sem remoção de seus avisos originais.
