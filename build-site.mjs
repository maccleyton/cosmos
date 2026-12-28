import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// __dirname é SEMPRE a raiz do repositório (onde estão index.html, timeline.html, history.html, etc.)
const repoRoot = path.dirname(fileURLToPath(import.meta.url));

// process.cwd() é o Root Directory configurado na Vercel (pode ser a raiz '.' OU 'game/')
// Gravamos em path.join(process.cwd(), 'vercel-out') para que outputDirectory: "vercel-out" funcione em AMBOS!
const outDir = path.join(process.cwd(), 'vercel-out');

fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(outDir, { recursive: true });

function copyFile(rel) {
  const src = path.join(repoRoot, rel);
  const dst = path.join(outDir, rel);
  if (!fs.existsSync(src)) {
    throw new Error(`Arquivo obrigatório ausente: ${src}`);
  }
  fs.mkdirSync(path.dirname(dst), { recursive: true });
  fs.copyFileSync(src, dst);
}

function copyDir(rel) {
  const src = path.join(repoRoot, rel);
  const dst = path.join(outDir, rel);
  if (!fs.existsSync(src)) {
    throw new Error(`Diretório obrigatório ausente: ${src}`);
  }
  fs.cpSync(src, dst, { recursive: true });
}

// Páginas principais, capa oficial e avisos de licenciamento/direitos autorais
copyFile('index.html');
copyFile('timeline.html');
copyFile('history.html');
copyFile('01. A Cronologia do Cosmos.png');
copyFile('LICENSE');
copyFile('COPYRIGHT.md');
copyFile('THIRD_PARTY_LICENSES.md');

// Capítulos do livro e MathJax local
copyDir('book-chapters');
copyDir('vendor');

// Bundles 3D compilados (jogo + portal + Anime.js)
copyDir('game/dist');
copyDir('game/dist-portal');
copyDir('game/vendor');

console.log(`Site completo montado em ${outDir} (a partir de ${repoRoot})`);
