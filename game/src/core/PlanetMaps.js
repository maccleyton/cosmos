/**
 * Mapas planetários: Solar System Scope (https://www.solarsystemscope.com/textures/), CC BY 4.0.
 * Redimensionados para 1024×512.
 */
import { Texture } from '@babylonjs/core';
import sun from '../assets/textures/sun.jpg';
import mercury from '../assets/textures/mercury.jpg';
import venus from '../assets/textures/venus_atmosphere.jpg';
import mars from '../assets/textures/mars.jpg';
import jupiter from '../assets/textures/jupiter.jpg';
import saturn from '../assets/textures/saturn.jpg';
import uranus from '../assets/textures/uranus.jpg';
import neptune from '../assets/textures/neptune.jpg';
import moon from '../assets/textures/moon.jpg';
import clouds from '../assets/textures/earth_clouds.jpg';

export const PLANET_MAPS = { sun, mercury, venus, mars, jupiter, saturn, uranus, neptune, moon, clouds };

export function planetTexture(scene, key) {
  const tex = new Texture(PLANET_MAPS[key], scene, false, false); // sem inverter Y: topo da imagem = polo norte
  tex.uScale = -1; // a esfera do Babylon espelha a longitude
  tex.wrapU = Texture.WRAP_ADDRESSMODE;
  return tex;
}
