import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const outDir = path.join(__dirname, 'dist');

// Limpa e recria dist/ na raiz para deploy limpo (Vercel / GitHub Pages / Netlify)
fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(outDir, { recursive: true });

function copyFile(rel) {
  const src = path.join(__dirname, rel);
  const dst = path.join(outDir, rel);
  if (!fs.existsSync(src)) {
    throw new Error(`Arquivo obrigatório ausente: ${rel}`);
  }
  fs.mkdirSync(path.dirname(dst), { recursive: true });
  fs.copyFileSync(src, dst);
}

function copyDir(rel) {
  const src = path.join(__dirname, rel);
  const dst = path.join(outDir, rel);
  if (!fs.existsSync(src)) {
    throw new Error(`Diretório obrigatório ausente: ${rel}`);
  }
  fs.cpSync(src, dst, { recursive: true });
}

// Páginas principais e capa oficial
copyFile('index.html');
copyFile('timeline.html');
copyFile('history.html');
copyFile('01. A Cronologia do Cosmos.png');

// Capítulos do livro e MathJax local
copyDir('book-chapters');
copyDir('vendor');

// Bundles 3D compilados (jogo + portal + Anime.js)
copyDir('game/dist');
copyDir('game/dist-portal');
copyDir('game/vendor');

console.log('Site estático montado com sucesso em ./dist (Portal + Jogo 3D + História Completa)');
