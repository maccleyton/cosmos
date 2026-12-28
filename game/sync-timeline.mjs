import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const distHtmlPath = path.join(__dirname, 'dist', 'index.html');
const timelinePath = path.join(rootDir, 'timeline.html');
const legacyBackupPath = path.join(rootDir, 'timeline.legacy.html');

if (!fs.existsSync(distHtmlPath)) {
  console.error('dist/index.html não encontrado. Rode npm run build primeiro.');
  process.exit(1);
}

// Preserva backup único do timeline.html original antes da primeira substituição
if (fs.existsSync(timelinePath) && !fs.existsSync(legacyBackupPath)) {
  const existing = fs.readFileSync(timelinePath, 'utf8');
  if (!existing.includes('cosmos-canvas') || !existing.includes('game/dist/assets/')) {
    fs.copyFileSync(timelinePath, legacyBackupPath);
    console.log('Backup preservado em timeline.legacy.html');
  }
}

let html = fs.readFileSync(distHtmlPath, 'utf8');
html = html
  .replaceAll('./assets/', './game/dist/assets/')
  .replaceAll('./cover.png', './game/dist/cover.png')
  .replaceAll('../history.html', './history.html')
  .replaceAll('../index.html', './index.html')
  .replace('</head>', '  <link rel="stylesheet" href="./vendor/katex/katex.min.css" />\n  <script defer src="./vendor/katex/katex.min.js"></script>\n</head>');

fs.writeFileSync(timelinePath, html, 'utf8');
console.log('timeline.html atualizado com sucesso a partir de game/dist/index.html!');
