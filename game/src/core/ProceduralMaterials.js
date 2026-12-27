import {
  DynamicTexture,
  StandardMaterial,
  Color3,
  FresnelParameters
} from '@babylonjs/core';

function pseudoNoise(x, y, seed = 1) {
  const n = Math.sin(x * 12.9898 + y * 78.233 + seed * 37.719) * 43758.5453;
  return n - Math.floor(n);
}

function smoothNoise(x, y, seed) {
  const ix = Math.floor(x), iy = Math.floor(y);
  const fx = x - ix, fy = y - iy;
  const u = fx * fx * (3 - 2 * fx);
  const v = fy * fy * (3 - 2 * fy);
  const a = pseudoNoise(ix, iy, seed);
  const b = pseudoNoise(ix + 1, iy, seed);
  const c = pseudoNoise(ix, iy + 1, seed);
  const d = pseudoNoise(ix + 1, iy + 1, seed);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

function fbm(x, y, seed = 1, octaves = 4) {
  let val = 0, amp = 0.5, freq = 1;
  for (let i = 0; i < octaves; i++) {
    val += amp * smoothNoise(x * freq, y * freq, seed + i * 11);
    freq *= 2.05;
    amp *= 0.5;
  }
  return val;
}

/**
 * Gera textura procedural de superfície + relevo (bump) para corpos celestes 3D reais
 * (sem depender de arquivos externos, com sombreamento tridimensional verdadeiro).
 */
export function createCelestialMaterial(scene, name, kind = 'rock', primaryHex = '#f5b942') {
  const w = 256, h = 128;
  const diffTex = new DynamicTexture(`${name}_diff`, { width: w, height: h }, scene, true);
  const bumpTex = new DynamicTexture(`${name}_bump`, { width: w, height: h }, scene, true);
  const ctx = diffTex.getContext();
  const bCtx = bumpTex.getContext();
  const img = ctx.createImageData(w, h);
  const bImg = bCtx.createImageData(w, h);

  const base = Color3.FromHexString(primaryHex);
  const seed = name.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 1);

  for (let y = 0; y < h; y++) {
    const ny = y / h;
    for (let x = 0; x < w; x++) {
      const nx = x / w;
      const idx = (y * w + x) * 4;
      let r = base.r * 255, g = base.g * 255, b = base.b * 255;
      let elev = 128;

      if (kind === 'star') {
        const n = fbm(nx * 10, ny * 6, seed, 4);
        const flare = Math.pow(n, 1.35);
        r = Math.min(255, base.r * 255 * (0.65 + flare * 0.85) + 45 * flare);
        g = Math.min(255, base.g * 255 * (0.55 + flare * 0.9) + 35 * flare);
        b = Math.min(255, base.b * 255 * (0.5 + flare * 0.85) + 25 * flare);
        elev = Math.floor(n * 255);
      } else if (kind === 'earth') {
        const cont = fbm(nx * 6.5, ny * 3.8, seed, 5);
        const polar = Math.abs(ny - 0.5) * 2;
        if (polar > 0.84 - cont * 0.08) {
          r = 232; g = 244; b = 255; elev = 190;
        } else if (cont > 0.52) {
          // Continentes (esmeralda -> montanha ocre)
          const t = (cont - 0.52) / 0.48;
          r = 26 + t * 145; g = 135 - t * 25; b = 68 - t * 20;
          elev = Math.floor(140 + t * 115);
        } else {
          // Oceanos profundos
          const d = cont / 0.52;
          r = 8 + d * 18; g = 45 + d * 78; b = 115 + d * 105;
          elev = 90;
        }
      } else if (kind === 'gas') {
        // Faixas zonais turbulentas (Júpiter / Saturno / Netuno)
        const warp = fbm(nx * 7, ny * 7, seed, 3) * 0.14;
        const band = Math.sin((ny + warp) * Math.PI * 12) * 0.5 + 0.5;
        const mix = 0.55 + band * 0.55;
        r = Math.min(255, base.r * 255 * mix + 20 * (1 - band));
        g = Math.min(255, base.g * 255 * (mix * 0.92));
        b = Math.min(255, base.b * 255 * (mix * 0.86) + 18 * (1 - band));
        elev = Math.floor(110 + band * 50);
      } else {
        // Rochoso / Lunar / Asteroide com crateras e relevo forte
        const n = fbm(nx * 9, ny * 5, seed, 4);
        const crater = Math.sin(nx * 24 + seed) * Math.cos(ny * 16 - seed);
        const shade = 0.45 + n * 0.7 - (crater > 0.72 ? 0.25 : 0);
        r = Math.min(255, Math.max(15, base.r * 255 * shade));
        g = Math.min(255, Math.max(15, base.g * 255 * shade));
        b = Math.min(255, Math.max(15, base.b * 255 * shade));
        elev = Math.floor(Math.max(0, Math.min(255, n * 240 - (crater > 0.72 ? 70 : 0))));
      }

      img.data[idx] = r;
      img.data[idx + 1] = g;
      img.data[idx + 2] = b;
      img.data[idx + 3] = 255;

      bImg.data[idx] = elev;
      bImg.data[idx + 1] = elev;
      bImg.data[idx + 2] = elev;
      bImg.data[idx + 3] = 255;
    }
  }

  ctx.putImageData(img, 0, 0);
  bCtx.putImageData(bImg, 0, 0);
  diffTex.update();
  bumpTex.update();

  const mat = new StandardMaterial(name, scene);
  mat.diffuseTexture = diffTex;
  mat.bumpTexture = bumpTex;
  mat.bumpTexture.level = kind === 'rock' ? 1.35 : 0.75;

  if (kind === 'star') {
    mat.emissiveTexture = diffTex;
    mat.emissiveColor = base.scale(0.85);
    mat.specularColor = Color3.Black();
    mat.emissiveFresnelParameters = new FresnelParameters();
    mat.emissiveFresnelParameters.bias = 0.2;
    mat.emissiveFresnelParameters.power = 2.4;
    mat.emissiveFresnelParameters.leftColor = Color3.White();
    mat.emissiveFresnelParameters.rightColor = base.scale(0.5);
  } else {
    // Sombreamento 3D real: lado iluminado brilhante, lado noturno escuro com rim Fresnel!
    mat.emissiveColor = base.scale(0.08);
    mat.specularColor = kind === 'earth' ? new Color3(0.35, 0.55, 0.75) : new Color3(0.22, 0.22, 0.22);
    mat.specularPower = kind === 'earth' ? 42 : 18;

    mat.emissiveFresnelParameters = new FresnelParameters();
    mat.emissiveFresnelParameters.bias = 0.08;
    mat.emissiveFresnelParameters.power = 3.2;
    mat.emissiveFresnelParameters.leftColor = base.scale(0.45);
    mat.emissiveFresnelParameters.rightColor = Color3.Black();
  }

  return mat;
}
