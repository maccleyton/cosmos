import { MeshBuilder, StandardMaterial, Color3 } from '@babylonjs/core';

/**
 * Cria esferas/poliedros de perigo 3D (anomalias, asteroides, raios UV, fótons ionizantes).
 * mode = 'avoid' -> clicar drena estabilidade (ex.: antimatéria, fóton ionizante, matéria escura instável)
 * mode = 'defend' -> ameaça que se aproxima e precisa ser clicada para ser neutralizada!
 */
export function createHazardMesh(scene, root, name, label, radius, angle, speed, yAmp, mode = 'avoid') {
  const mesh = MeshBuilder.CreatePolyhedron(name, { type: 1, size: mode === 'defend' ? 0.72 : 0.62 }, scene);
  const mat = new StandardMaterial(`${name}_mat`, scene);
  if (mode === 'defend') {
    mat.emissiveColor = new Color3(1.0, 0.28, 0.08);
    mat.diffuseColor = new Color3(0.6, 0.12, 0.04);
  } else {
    mat.emissiveColor = new Color3(0.95, 0.08, 0.18);
    mat.diffuseColor = new Color3(0.38, 0.02, 0.06);
  }
  mesh.material = mat;
  mesh.parent = root;
  mesh.metadata = {
    interactive: true,
    type: mode === 'defend' ? 'defendHazard' : 'avoidHazard',
    label,
    radius,
    angle,
    speed,
    yAmp,
    active: true
  };
  return mesh;
}
