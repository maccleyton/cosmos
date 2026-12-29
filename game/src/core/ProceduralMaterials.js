import { planetTexture } from './PlanetMaps.js';
import {
  DynamicTexture,
  StandardMaterial,
  Color3,
  FresnelParameters,
  MeshBuilder,
  Texture
} from '@babylonjs/core';

function pseudoNoise(x, y, seed = 1) {
  const n = Math.sin(x * 12.9898 + y * 78.233 + seed * 37.719) * 43758.5453;
  return n - Math.floor(n);
}

// Ruído periódico em X para evitar costura visível (seamless wrap 360° em esferas!)
function periodicNoise(x, y, periodX, seed) {
  const ix0 = Math.floor(x);
  const iy0 = Math.floor(y);
  const fx = x - ix0;
  const fy = y - iy0;
  const u = fx * fx * (3 - 2 * fx);
  const v = fy * fy * (3 - 2 * fy);

  const wx0 = ((ix0 % periodX) + periodX) % periodX;
  const wx1 = (((ix0 + 1) % periodX) + periodX) % periodX;

  const a = pseudoNoise(wx0, iy0, seed);
  const b = pseudoNoise(wx1, iy0, seed);
  const c = pseudoNoise(wx0, iy0 + 1, seed);
  const d = pseudoNoise(wx1, iy0 + 1, seed);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

function seamlessFbm(nx, ny, baseFreqX = 8, baseFreqY = 4, seed = 1, octaves = 5) {
  let val = 0, amp = 0.5, fx = baseFreqX, fy = baseFreqY, norm = 0;
  for (let i = 0; i < octaves; i++) {
    val += amp * periodicNoise(nx * fx, ny * fy, Math.max(2, Math.round(fx)), seed + i * 13);
    norm += amp;
    fx *= 2;
    fy *= 2;
    amp *= 0.5;
  }
  return val / norm;
}

/** Material com mapa planetário real (ver PlanetMaps.js). */
function createMappedMaterial(scene, name, kind, primaryHex, map) {
  const mat = new StandardMaterial(name, scene);
  const tex = planetTexture(scene, map);
  mat.diffuseTexture = tex;
  const base = Color3.FromHexString(primaryHex);
  mat.emissiveFresnelParameters = new FresnelParameters();
  if (kind === 'star') {
    mat.emissiveTexture = tex;
    mat.diffuseColor = Color3.Black();
    mat.specularColor = Color3.Black();
    mat.emissiveColor = new Color3(0.2, 0.14, 0.06);
    mat.emissiveFresnelParameters.bias = 0.05;
    mat.emissiveFresnelParameters.power = 2.6;
    mat.emissiveFresnelParameters.leftColor = Color3.White();
    mat.emissiveFresnelParameters.rightColor = base;
  } else {
    mat.specularColor = new Color3(0.08, 0.08, 0.09);
    mat.emissiveColor = new Color3(0.05, 0.05, 0.06);
    mat.emissiveFresnelParameters.bias = 0.02;
    mat.emissiveFresnelParameters.power = 3.6;
    mat.emissiveFresnelParameters.leftColor = base.scale(0.45);
    mat.emissiveFresnelParameters.rightColor = Color3.Black();
  }
  return mat;
}

const pixelCache = new Map();

/**
 * Gera material 3D de alta resolução (512x256) sem costura (seamless 360°),
 * com bump map real e Fresnel tridimensional.
 */
export function createCelestialMaterial(scene, name, kind = 'rock', primaryHex = '#f5b942', map = null) {
  if (!map && kind === 'star' && primaryHex.toLowerCase() === '#f5b942') map = 'sun';
  if (map) return createMappedMaterial(scene, name, kind, primaryHex, map);
  // Estrelas são autoemissivas: metade da resolução basta. Os pixels gerados ficam em cache
  // para que revisitar uma cena não recalcule o ruído no processador (causa de travadas).
  const isStar = kind === 'star';
  const w = isStar ? 256 : 512, h = isStar ? 128 : 256;
  const diffTex = new DynamicTexture(`${name}_diff`, { width: w, height: h }, scene, true);
  const bumpTex = new DynamicTexture(`${name}_bump`, { width: w, height: h }, scene, true);
  diffTex.wrapU = Texture.WRAP_ADDRESSMODE;
  bumpTex.wrapU = Texture.WRAP_ADDRESSMODE;

  const ctx = diffTex.getContext();
  const bCtx = bumpTex.getContext();
  const base = Color3.FromHexString(primaryHex);
  const seedFrom = (text) => text.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 7);
  const seed = seedFrom(isStar ? primaryHex : name);
  const cacheKey = `${kind}|${primaryHex}|${seed}`;
  const cached = pixelCache.get(cacheKey);
  const img = cached?.img || ctx.createImageData(w, h);
  const bImg = cached?.bImg || bCtx.createImageData(w, h);

  for (let y = 0; !cached && y < h; y++) {
    const ny = y / h;
    for (let x = 0; x < w; x++) {
      const nx = x / w;
      const idx = (y * w + x) * 4;
      let r = base.r * 255, g = base.g * 255, b = base.b * 255;
      let elev = 128;

      if (kind === 'star') {
        // Granulação convectiva solar + manchas magnéticas + filamentos brilhantes
        const gran = seamlessFbm(nx, ny, 16, 8, seed, 5);
        const macro = seamlessFbm(nx, ny, 6, 3, seed + 41, 4);
        const spot = macro < 0.27 ? 0.38 : 1.0;
        const hot = Math.pow(gran, 1.45);
        r = Math.min(255, (base.r * 215 * (0.55 + hot * 0.9) + 75 * hot) * spot);
        g = Math.min(255, (base.g * 215 * (0.48 + hot * 0.92) + 55 * hot) * spot);
        b = Math.min(255, (base.b * 215 * (0.42 + hot * 0.88) + 40 * hot) * spot);
        elev = Math.floor(gran * 255);
      } else if (kind === 'earth') {
        const warp = seamlessFbm(nx, ny, 4, 2, seed + 19, 3) * 0.12;
        const cont = seamlessFbm(nx + warp, ny, 6, 3, seed, 5);
        const detail = seamlessFbm(nx, ny, 24, 12, seed + 71, 4);
        const polar = Math.abs(ny - 0.5) * 2;

        if (polar > 0.83 - cont * 0.09) {
          r = 236; g = 246; b = 255; elev = 195;
        } else if (cont > 0.50) {
          const t = (cont - 0.50) / 0.50;
          const forest = detail > 0.48 ? 1 : 0.78;
          if (t > 0.56) {
            // Cordilheiras rochosas / neve
            r = 135 + t * 85; g = 118 + t * 75; b = 96 + t * 75;
            elev = Math.floor(185 + t * 70);
          } else {
            // Florestas esmeralda e planícies douradas
            r = (32 + t * 135) * forest;
            g = (138 - t * 20) * forest + 18;
            b = 52;
            elev = Math.floor(138 + t * 65 + detail * 22);
          }
        } else {
          // Oceanos profundos com plataformas continentais turquesa
          const shelf = Math.pow(cont / 0.50, 2.4);
          r = 6 + shelf * 28;
          g = 34 + shelf * 115;
          b = 98 + shelf * 120;
          elev = 85;
        }
      } else if (kind === 'gas') {
        // Faixas atmosféricas turbulentas + vórtice ciclônico
        const turb = seamlessFbm(nx, ny, 10, 8, seed, 4) * 0.16;
        const fine = seamlessFbm(nx, ny, 28, 14, seed + 33, 3) * 0.15;
        const bands = Math.sin((ny + turb) * Math.PI * 14) * 0.5 + 0.5;
        const dx = (nx - 0.55) * 3.2, dy = (ny - 0.62) * 5.5;
        const storm = Math.exp(-(dx * dx + dy * dy) * 7.5);
        const mix = 0.52 + bands * 0.55 + fine;
        r = Math.min(255, base.r * 235 * mix + storm * 95);
        g = Math.min(255, base.g * 225 * (mix * 0.9) - storm * 25);
        b = Math.min(255, base.b * 225 * (mix * 0.85) + (1 - bands) * 24);
        elev = Math.floor(110 + bands * 55 + storm * 60);
      } else {
        // Corpo rochoso / lunar com múltiplas bacias de impacto e regolito
        const n = seamlessFbm(nx, ny, 10, 5, seed, 5);
        const c1 = Math.sin(nx * Math.PI * 16 + seed) * Math.cos(ny * Math.PI * 9 - seed);
        const c2 = Math.sin(nx * Math.PI * 34 - seed) * Math.cos(ny * Math.PI * 19 + seed);
        const craterDip = (c1 > 0.72 ? (c1 - 0.72) * 1.4 : 0) + (c2 > 0.78 ? (c2 - 0.78) * 1.1 : 0);
        const shade = Math.max(0.22, 0.48 + n * 0.68 - craterDip);
        r = Math.min(255, base.r * 255 * shade);
        g = Math.min(255, base.g * 255 * shade);
        b = Math.min(255, base.b * 255 * shade);
        elev = Math.floor(Math.max(0, Math.min(255, n * 235 - craterDip * 185)));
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

  if (!cached) pixelCache.set(cacheKey, { img, bImg });
  ctx.putImageData(img, 0, 0);
  bCtx.putImageData(bImg, 0, 0);
  diffTex.update();
  bumpTex.update();

  const mat = new StandardMaterial(name, scene);
  mat.diffuseTexture = diffTex;
  mat.bumpTexture = bumpTex;
  mat.bumpTexture.level = kind === 'rock' ? 1.55 : kind === 'earth' ? 0.95 : 0.65;

  if (kind === 'star') {
    mat.emissiveTexture = diffTex;
    mat.emissiveColor = base.scale(0.92);
    mat.specularColor = Color3.Black();
    mat.emissiveFresnelParameters = new FresnelParameters();
    mat.emissiveFresnelParameters.bias = 0.15;
    mat.emissiveFresnelParameters.power = 2.1;
    mat.emissiveFresnelParameters.leftColor = Color3.White();
    mat.emissiveFresnelParameters.rightColor = base.scale(0.45);
  } else {
    mat.emissiveColor = base.scale(0.06);
    mat.specularColor = kind === 'earth' ? new Color3(0.45, 0.65, 0.88) : new Color3(0.24, 0.24, 0.26);
    mat.specularPower = kind === 'earth' ? 48 : 20;

    mat.emissiveFresnelParameters = new FresnelParameters();
    mat.emissiveFresnelParameters.bias = 0.06;
    mat.emissiveFresnelParameters.power = 3.4;
    mat.emissiveFresnelParameters.leftColor = base.scale(0.5);
    mat.emissiveFresnelParameters.rightColor = Color3.Black();
  }

  return mat;
}

/**
 * Camada de nuvens atmosféricas translúcidas seamless 360° para planetas terrestres/oceânicos
 */
export function createCloudMaterial(scene, name, tintHex = '#ffffff') {
  if (tintHex.toLowerCase() === '#f8fafc' || tintHex.toLowerCase() === '#ffffff') {
    const m = new StandardMaterial(name, scene);
    const t = planetTexture(scene, 'clouds');
    t.getAlphaFromRGB = true;
    m.opacityTexture = t;
    m.diffuseColor = new Color3(0.95, 0.97, 1.0);
    m.specularColor = Color3.Black();
    m.emissiveColor = new Color3(0.08, 0.09, 0.11);
    m.backFaceCulling = true;
    return m;
  }
  const w = 512, h = 256;
  const tex = new DynamicTexture(`${name}_clouds`, { width: w, height: h }, scene, true);
  tex.wrapU = Texture.WRAP_ADDRESSMODE;
  tex.hasAlpha = true;
  const ctx = tex.getContext();
  const img = ctx.createImageData(w, h);
  const col = Color3.FromHexString(tintHex);

  for (let y = 0; y < h; y++) {
    const ny = y / h;
    for (let x = 0; x < w; x++) {
      const nx = x / w;
      const idx = (y * w + x) * 4;
      const swirl = seamlessFbm(nx, ny, 6, 3, 97, 3) * 0.18;
      const n = seamlessFbm(nx + swirl, ny, 10, 5, 131, 5);
      const alpha = n > 0.51 ? Math.min(220, Math.pow((n - 0.51) / 0.49, 1.15) * 245) : 0;
      img.data[idx] = col.r * 255;
      img.data[idx + 1] = col.g * 255;
      img.data[idx + 2] = col.b * 255;
      img.data[idx + 3] = alpha;
    }
  }
  ctx.putImageData(img, 0, 0);
  tex.update();

  const mat = new StandardMaterial(name, scene);
  mat.diffuseTexture = tex;
  mat.opacityTexture = tex;
  mat.emissiveColor = col.scale(0.18);
  mat.specularColor = Color3.Black();
  mat.backFaceCulling = true;
  return mat;
}

/**
 * Halo atmosférico / coronal Fresnel 3D verdadeiro (brilha apenas na borda esférica!)
 */
export function createAtmosphereShell(scene, name, diameter, hexColor, parent, power = 3.2, intensity = 0.75) {
  const shell = MeshBuilder.CreateSphere(name, { diameter, segments: 32 }, scene);
  const mat = new StandardMaterial(`${name}_mat`, scene);
  const col = Color3.FromHexString(hexColor);
  mat.diffuseColor = Color3.Black();
  mat.specularColor = Color3.Black();
  mat.emissiveColor = col.scale(intensity);
  mat.alpha = 0.0;

  mat.opacityFresnelParameters = new FresnelParameters();
  mat.opacityFresnelParameters.bias = 0.04;
  mat.opacityFresnelParameters.power = power;
  mat.opacityFresnelParameters.leftColor = Color3.White();
  mat.opacityFresnelParameters.rightColor = Color3.Black();

  mat.emissiveFresnelParameters = new FresnelParameters();
  mat.emissiveFresnelParameters.bias = 0.08;
  mat.emissiveFresnelParameters.power = power * 0.85;
  mat.emissiveFresnelParameters.leftColor = col;
  mat.emissiveFresnelParameters.rightColor = Color3.Black();

  mat.alphaMode = 1; // ALPHA_ADD
  mat.disableLighting = true;
  shell.material = mat;
  shell.parent = parent;
  shell.isPickable = false;
  return shell;
}

/**
 * Disco de acreção / anel planetário radial texturizado em 3D (com faixas de temperatura ou divisão de Cassini)
 */
export function createRadialDiskMesh(scene, name, outerDiameter, mode = 'accretion', primaryHex = '#f59e0b', parent = null) {
  const size = 512;
  const tex = new DynamicTexture(`${name}_tex`, { width: size, height: size }, scene, true);
  tex.hasAlpha = true;
  const ctx = tex.getContext();
  const img = ctx.createImageData(size, size);
  const base = Color3.FromHexString(primaryHex);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = (x / size - 0.5) * 2;
      const dy = (y / size - 0.5) * 2;
      const r = Math.sqrt(dx * dx + dy * dy);
      const idx = (y * size + x) * 4;

      if (r < 0.28 || r > 0.98) {
        img.data[idx + 3] = 0;
        continue;
      }

      const t = (r - 0.28) / 0.70; // 0 na borda interna -> 1 na externa
      const angle = Math.atan2(dy, dx) / (Math.PI * 2) + 0.5;

      if (mode === 'saturn') {
        // Anéis de Saturno com divisão de Cassini e dezenas de ranhuras finas
        const cassini = (t > 0.52 && t < 0.60) ? 0.08 : 1.0;
        const grooves = 0.65 + 0.35 * Math.sin(t * Math.PI * 38);
        const fade = Math.sin(t * Math.PI);
        img.data[idx] = Math.min(255, base.r * 255 * grooves + 30);
        img.data[idx + 1] = Math.min(255, base.g * 245 * grooves + 22);
        img.data[idx + 2] = Math.min(255, base.b * 220 * grooves + 15);
        img.data[idx + 3] = Math.floor(215 * fade * cassini);
      } else {
        // Disco de acreção espiral incandescente (branco-azulado no interior -> dourado -> laranja/violeta)
        const spiral = seamlessFbm((angle + t * 1.45) % 1, t, 8, 4, 53, 4);
        const heat = Math.pow(1 - t, 1.35);
        const glow = (0.45 + spiral * 0.85) * Math.sin(Math.min(1, t * 1.15) * Math.PI);
        img.data[idx] = Math.min(255, 255 * heat + base.r * 255 * (1 - heat * 0.4));
        img.data[idx + 1] = Math.min(255, 248 * Math.pow(heat, 1.4) + base.g * 215 * (1 - heat * 0.5));
        img.data[idx + 2] = Math.min(255, 255 * Math.pow(heat, 2.4) + base.b * 180 * (1 - heat));
        img.data[idx + 3] = Math.min(255, Math.floor(glow * 245));
      }
    }
  }
  ctx.putImageData(img, 0, 0);
  tex.update();

  const disc = MeshBuilder.CreateGround(name, { width: outerDiameter, height: outerDiameter, subdivisions: 2 }, scene);
  const mat = new StandardMaterial(`${name}_mat`, scene);
  mat.diffuseTexture = tex;
  mat.opacityTexture = tex;
  mat.emissiveTexture = tex;
  mat.emissiveColor = mode === 'saturn' ? base.scale(0.55) : Color3.White();
  mat.specularColor = Color3.Black();
  mat.backFaceCulling = false;
  if (mode !== 'saturn') mat.alphaMode = 1; // ADDITIVE para plasma de acreção
  disc.material = mat;
  if (parent) disc.parent = parent;
  disc.isPickable = false;
  return disc;
}

/**
 * Monta uma Estrela 3D viva completa (fotosfera com plasma em movimento + coroa solar Fresnel)
 */
export function buildLivingStar(scene, name, diameter, hexColor, parent) {
  const star = MeshBuilder.CreateSphere(name, { diameter, segments: 36 }, scene);
  const mat = createCelestialMaterial(scene, `${name}_mat`, 'star', hexColor);
  star.material = mat;
  star.parent = parent;

  const corona = createAtmosphereShell(scene, `${name}_corona`, diameter * 1.18, hexColor, star, 2.2, 0.95);
  return {
    mesh: star,
    corona,
    animate(dt, elapsed) {
      star.rotation.y += dt * 0.18;
      if (mat.diffuseTexture) {
        mat.diffuseTexture.uOffset += dt * 0.025;
        mat.diffuseTexture.vOffset = Math.sin(elapsed * 0.4) * 0.015;
      }
      corona.scaling.setAll(1 + Math.sin(elapsed * 3.2) * 0.025);
    }
  };
}

/**
 * Monta um Planeta Terrestre/Oceânico 3D vivo (crosta com relevo + nuvens girando + atmosfera Rayleigh)
 */
export function buildLivingEarth(scene, name, diameter, parent, atmoHex = '#38bdf8') {
  const earth = MeshBuilder.CreateSphere(name, { diameter, segments: 36 }, scene);
  earth.material = createCelestialMaterial(scene, `${name}_mat`, 'earth', atmoHex);
  earth.parent = parent;

  const clouds = MeshBuilder.CreateSphere(`${name}_clouds`, { diameter: diameter * 1.022, segments: 32 }, scene);
  clouds.material = createCloudMaterial(scene, `${name}_cloudMat`, '#f8fafc');
  clouds.parent = earth;
  clouds.isPickable = false;

  const atmo = createAtmosphereShell(scene, `${name}_atmo`, diameter * 1.085, atmoHex, earth, 3.4, 0.85);
  return {
    mesh: earth,
    clouds,
    atmo,
    animate(dt) {
      earth.rotation.y += dt * 0.24;
      clouds.rotation.y += dt * 0.09;
    }
  };
}
