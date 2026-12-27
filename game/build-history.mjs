import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const mdPath = path.join(rootDir, '01. A Cronologia do Cosmos.md');
const outDir = path.join(rootDir, 'book-chapters');

if (!fs.existsSync(mdPath)) {
  console.error('Arquivo markdown não encontrado:', mdPath);
  process.exit(1);
}

fs.mkdirSync(outDir, { recursive: true });

const raw = fs.readFileSync(mdPath, 'utf8').replace(/\r\n/g, '\n');
const lines = raw.split('\n');

// Paletas WebGL dinâmicas por grande bloco da obra (0..12)
const PART_THEMES = [
  { key: 'prologo', name: 'Prólogo', colorA: [0.95, 0.78, 0.42], colorB: [0.16, 0.22, 0.45], intensity: 1.15, warp: 0.35, freq: 65.41, time: 't → 0 s', domain: 'Potencial Infinito', force: 'Simetria Primordial' },
  { key: 'parte-1', name: 'Parte I — Os Fundamentos', colorA: [0.34, 0.75, 0.98], colorB: [0.12, 0.16, 0.38], intensity: 1.05, warp: 0.42, freq: 73.42, time: 'Constantes Eternas', domain: '10⁻³⁵ m — 10²⁶ m', force: '4 Forças Fundamentais' },
  { key: 'parte-2', name: 'Parte II — Nascimento do Tempo e Espaço', colorA: [1.0, 0.62, 0.22], colorB: [0.68, 0.14, 0.26], intensity: 1.38, warp: 0.78, freq: 55.0, time: '0 — 380.000 anos', domain: 'Plasma Primordial', force: 'Inflação & Força Forte' },
  { key: 'parte-3', name: 'Parte III — Emergência da Complexidade', colorA: [0.35, 0.68, 1.0], colorB: [0.36, 0.15, 0.62], intensity: 1.12, warp: 0.52, freq: 82.41, time: '380 mil — 1 bi anos', domain: 'Primeiras Estrelas', force: 'Gravidade & Fusão' },
  { key: 'parte-4', name: 'Parte IV — Complexificação Química', colorA: [0.76, 0.38, 0.96], colorB: [0.15, 0.24, 0.52], intensity: 1.18, warp: 0.58, freq: 87.31, time: '800 Ma — 4 bi anos', domain: 'Galáxias & Quasares', force: 'Nucleossíntese Estelar' },
  { key: 'parte-5', name: 'Parte V — Nascimento do Sistema Solar', colorA: [0.98, 0.66, 0.16], colorB: [0.22, 0.16, 0.38], intensity: 1.22, warp: 0.48, freq: 98.0, time: 'Há 4,6 bilhões de anos', domain: 'Disco Protoplanetário', force: 'Momento Angular' },
  { key: 'parte-6', name: 'Parte VI — Origem e Evolução da Vida', colorA: [0.08, 0.78, 0.56], colorB: [0.08, 0.28, 0.48], intensity: 1.15, warp: 0.44, freq: 110.0, time: 'Há 4,0 bi — 540 Ma', domain: 'Oceanos & DNA', force: 'Bioquímica & Evolução' },
  { key: 'parte-7', name: 'Parte VII — Explosão Biológica', colorA: [0.22, 0.84, 0.48], colorB: [0.12, 0.35, 0.32], intensity: 1.1, warp: 0.4, freq: 123.47, time: '540 Ma — Presente', domain: 'Biosfera Planetária', force: 'Seleção Natural' },
  { key: 'parte-8', name: 'Parte VIII — Inteligência e Consciência', colorA: [0.98, 0.78, 0.24], colorB: [0.28, 0.18, 0.54], intensity: 1.25, warp: 0.5, freq: 130.81, time: '7 Ma — Hoje', domain: 'Neocórtex & Cultura', force: 'Informação & Mente' },
  { key: 'parte-9', name: 'Parte IX — O Presente Cósmico', colorA: [0.26, 0.78, 0.98], colorB: [0.16, 0.32, 0.52], intensity: 1.12, warp: 0.38, freq: 146.83, time: '13,8 bilhões de anos', domain: 'Antropoceno & Ciência', force: 'Consciência Cósmica' },
  { key: 'parte-10', name: 'Parte X — Futuro do Universo', colorA: [0.52, 0.54, 0.96], colorB: [0.08, 0.08, 0.22], intensity: 0.95, warp: 0.62, freq: 49.0, time: '10¹⁰ — 10¹⁰⁰⁺ anos', domain: 'Buracos Negros & Vácuo', force: 'Entropia & Hawking' },
  { key: 'parte-11', name: 'Parte XI — Síntese e Reflexões', colorA: [0.95, 0.82, 0.44], colorB: [0.22, 0.18, 0.42], intensity: 1.18, warp: 0.36, freq: 110.0, time: 'Todas as Escalas', domain: 'Unidade da Realidade', force: 'Compreensão' },
  { key: 'apendices', name: 'Epílogo & Apêndices', colorA: [0.85, 0.74, 0.46], colorB: [0.12, 0.16, 0.30], intensity: 1.0, warp: 0.3, freq: 65.41, time: 'Referência Completa', domain: 'Cronologia & Equações', force: 'Conhecimento' }
];

function detectThemeIndex(heading, currentIdx) {
  const h = heading.toLowerCase();
  if (h.includes('prólogo')) return 0;
  if (h.startsWith('parte i ') || h.startsWith('parte i:')) return 1;
  if (h.startsWith('parte ii')) return 2;
  if (h.startsWith('parte iii')) return 3;
  if (h.startsWith('parte iv')) return 4;
  if (h.startsWith('parte v:') || h.startsWith('parte v ')) return 5;
  if (h.startsWith('parte vi:') || h.startsWith('parte vi ')) return 6;
  if (h.startsWith('parte vii')) return 7;
  if (h.startsWith('parte viii')) return 8;
  if (h.startsWith('parte ix')) return 9;
  if (h.startsWith('parte x:') || h.startsWith('parte x ')) return 10;
  if (h.startsWith('parte xi')) return 11;
  if (h.includes('epílogo') || h.includes('cronologia cósmica') || h.includes('tabela de elementos') || h.includes('árvore da vida') || h.includes('constantes físicas') || h.includes('equações fundamentais') || h.includes('glossário') || h.includes('bibliografia') || h.includes('conclusão')) return 12;
  return currentIdx;
}

// Divide o livro por cada título de nível 1 (`# `) preservando 100% das linhas!
const sections = [];
let currentSection = null;
let currentThemeIdx = 0;
let currentPartLabel = 'Prólogo';

for (let i = 0; i < lines.length; i++) {
  const line = lines[i];
  const h1Match = line.match(/^#\s+(.+)$/);
  if (h1Match) {
    const title = h1Match[1].trim();
    // Ignora a primeira linha do título geral do livro e junta no Prólogo
    if (i === 0 && title.includes('Do Big Bang ao Fim do Universo')) {
      currentSection = {
        title: 'Prólogo — A Sinfonia do Cosmos',
        rawLines: [line]
      };
      continue;
    }

    // Se já estamos num "Prólogo" inicial com só 9 linhas de capa, funde o PRÓLOGO nele
    if (currentSection && currentSection.rawLines.length < 15 && title.toUpperCase().includes('PRÓLOGO')) {
      currentSection.title = title;
      currentSection.rawLines.push(line);
      continue;
    }

    // Agrupa "Parte X" + "Introdução à Parte X" na mesma abertura de Parte para leitura fluida
    if (currentSection && title.startsWith('Introdução à Parte') && currentSection.title.startsWith('Parte ')) {
      currentSection.rawLines.push(line);
      continue;
    }

    if (currentSection) {
      sections.push(currentSection);
    }

    const nextTheme = detectThemeIndex(title, currentThemeIdx);
    if (nextTheme !== currentThemeIdx) {
      currentThemeIdx = nextTheme;
      currentPartLabel = PART_THEMES[currentThemeIdx].name;
    } else if (title.startsWith('Parte ')) {
      currentPartLabel = title;
    }

    currentSection = {
      title,
      partLabel: currentPartLabel,
      themeIndex: currentThemeIdx,
      rawLines: [line]
    };
  } else {
    if (!currentSection) {
      currentSection = {
        title: 'Abertura',
        partLabel: 'Prólogo',
        themeIndex: 0,
        rawLines: []
      };
    }
    currentSection.rawLines.push(line);
  }
}
if (currentSection) sections.push(currentSection);

// Conversor Markdown -> HTML completo e seguro (preserva 100% do conteúdo!)
function escapeHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function formatInline(text) {
  let s = escapeHtml(text);
  // Código inline
  s = s.replace(/`([^`]+)`/g, '<code>$1</code>');
  // Blocos math inline $...$ -> delimitador \(...\) para MathJax
  s = s.replace(/\$([^$\n]+)\$/g, '<span class="math-inline">\\($1\\)</span>');
  // Negrito + itálico
  s = s.replace(/\*\*\*([^*]+)\*\*\*/g, '<strong><em>$1</em></strong>');
  // Negrito
  s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  // Itálico
  s = s.replace(/(?<!\*)\*([^*\n]+)\*(?!\*)/g, '<em>$1</em>');
  return s;
}

function markdownToHtml(mdLines) {
  const out = [];
  let inCode = false;
  let codeBuf = [];
  let inList = false;
  let listType = 'ul';
  let inTable = false;
  let tableRows = [];
  let inQuote = false;
  let quoteBuf = [];

  const flushList = () => {
    if (inList) {
      out.push(`</${listType}>`);
      inList = false;
    }
  };

  const flushQuote = () => {
    if (inQuote) {
      out.push(`<blockquote>${quoteBuf.map((q) => `<p>${formatInline(q)}</p>`).join('')}</blockquote>`);
      quoteBuf = [];
      inQuote = false;
    }
  };

  const flushTable = () => {
    if (!inTable) return;
    if (tableRows.length >= 2) {
      const headers = tableRows[0].split('|').map((c) => c.trim()).filter(Boolean);
      const bodyRows = tableRows.slice(2);
      out.push('<div class="table-wrap"><table><thead><tr>' +
        headers.map((h) => `<th>${formatInline(h)}</th>`).join('') +
        '</tr></thead><tbody>' +
        bodyRows.map((r) => {
          const cells = r.split('|').map((c) => c.trim()).filter(Boolean);
          return '<tr>' + cells.map((c) => `<td>${formatInline(c)}</td>`).join('') + '</tr>';
        }).join('') +
        '</tbody></table></div>');
    }
    tableRows = [];
    inTable = false;
  };

  for (let i = 0; i < mdLines.length; i++) {
    const line = mdLines[i];
    const trimmed = line.trim();

    // Bloco de código ```
    if (trimmed.startsWith('```')) {
      flushList();
      flushQuote();
      flushTable();
      if (!inCode) {
        inCode = true;
        codeBuf = [];
      } else {
        out.push(`<pre class="code-block"><code>${escapeHtml(codeBuf.join('\n'))}</code></pre>`);
        inCode = false;
      }
      continue;
    }
    if (inCode) {
      codeBuf.push(line);
      continue;
    }

    // Tabela Markdown
    if (trimmed.startsWith('|') && trimmed.endsWith('|')) {
      flushList();
      flushQuote();
      inTable = true;
      tableRows.push(trimmed);
      continue;
    } else if (inTable) {
      flushTable();
    }

    // Linha vazia
    if (!trimmed) {
      flushList();
      flushQuote();
      continue;
    }

    // Separador horizontal
    if (/^[-*_]{3,}$/.test(trimmed)) {
      flushList();
      flushQuote();
      out.push('<hr class="editorial-hr" />');
      continue;
    }

    // Blockquote
    if (trimmed.startsWith('>')) {
      flushList();
      inQuote = true;
      const content = trimmed.replace(/^>\s?/, '').trim();
      if (content) quoteBuf.push(content);
      continue;
    } else if (inQuote) {
      flushQuote();
    }

    // Cabeçalhos
    const hMatch = trimmed.match(/^(#{1,4})\s+(.+)$/);
    if (hMatch) {
      flushList();
      const level = hMatch[1].length;
      const tag = `h${Math.min(4, level)}`;
      out.push(`<${tag} class="md-${tag}">${formatInline(hMatch[2])}</${tag}>`);
      continue;
    }

    // Listas não ordenadas
    const ulMatch = trimmed.match(/^[-*+]\s+(.+)$/);
    if (ulMatch) {
      if (!inList || listType !== 'ul') {
        flushList();
        listType = 'ul';
        inList = true;
        out.push('<ul class="md-list">');
      }
      out.push(`<li>${formatInline(ulMatch[1])}</li>`);
      continue;
    }

    // Listas ordenadas
    const olMatch = trimmed.match(/^\d+\.\s+(.+)$/);
    if (olMatch) {
      if (!inList || listType !== 'ol') {
        flushList();
        listType = 'ol';
        inList = true;
        out.push('<ol class="md-list">');
      }
      out.push(`<li>${formatInline(olMatch[1])}</li>`);
      continue;
    }

    flushList();
    // Bloco math $$...$$
    if (trimmed.startsWith('$$') && trimmed.endsWith('$$') && trimmed.length > 4) {
      out.push(`<div class="math-block">\\[${escapeHtml(trimmed.slice(2, -2).trim())}\\]</div>`);
      continue;
    }

    out.push(`<p>${formatInline(trimmed)}</p>`);
  }

  flushList();
  flushQuote();
  flushTable();
  if (inCode) {
    out.push(`<pre class="code-block"><code>${escapeHtml(codeBuf.join('\n'))}</code></pre>`);
  }
  return out.join('\n');
}

const manifest = {
  bookTitle: 'Do Big Bang ao Fim do Universo — Volume I: A Cronologia do Cosmos',
  totalLines: lines.length,
  totalSections: sections.length,
  themes: PART_THEMES,
  sections: []
};

let totalWords = 0;

sections.forEach((sec, idx) => {
  const id = `sec-${String(idx).padStart(2, '0')}`;
  const html = markdownToHtml(sec.rawLines);
  const words = sec.rawLines.join(' ').trim().split(/\s+/).filter(Boolean).length;
  totalWords += words;

  const fileName = `${id}.json`;
  fs.writeFileSync(
    path.join(outDir, fileName),
    JSON.stringify({
      id,
      index: idx,
      title: sec.title,
      partLabel: sec.partLabel || PART_THEMES[sec.themeIndex || 0].name,
      themeIndex: sec.themeIndex || 0,
      words,
      readMinutes: Math.max(1, Math.round(words / 220)),
      html
    }),
    'utf8'
  );

  manifest.sections.push({
    id,
    index: idx,
    title: sec.title,
    partLabel: sec.partLabel || PART_THEMES[sec.themeIndex || 0].name,
    themeIndex: sec.themeIndex || 0,
    words,
    readMinutes: Math.max(1, Math.round(words / 220)),
    file: `./book-chapters/${fileName}`
  });
});

manifest.totalWords = totalWords;
fs.writeFileSync(path.join(outDir, 'manifest.json'), JSON.stringify(manifest, null, 2), 'utf8');

console.log(`Sucesso! ${sections.length} seções geradas (${lines.length} linhas, ${totalWords.toLocaleString('pt-BR')} palavras) em book-chapters/`);
