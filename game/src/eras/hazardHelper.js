import { MeshBuilder, StandardMaterial, Color3, Color4, Vector3, FresnelParameters, ParticleSystem, VertexBuffer, VertexData } from '@babylonjs/core';

/** Geometria espinhosa: lê-se como ameaça de energia instável, não como cristal colecionável */
export function spikyGeometry(scene, name, radius) {
  const mesh = MeshBuilder.CreateIcoSphere(name, { radius, subdivisions: 4, updatable: true }, scene);
  const pos = mesh.getVerticesData(VertexBuffer.PositionKind);
  for (let i = 0; i < pos.length; i += 3) {
    const x = pos[i] / radius, y = pos[i + 1] / radius, z = pos[i + 2] / radius;
    const s = Math.abs(Math.sin(x * 6.5) * Math.sin(y * 6.5) * Math.sin(z * 6.5));
    const k = 0.72 + Math.pow(s, 1.6) * 1.15;
    pos[i] *= k; pos[i + 1] *= k; pos[i + 2] *= k;
  }
  const normals = [];
  VertexData.ComputeNormals(pos, mesh.getIndices(), normals);
  mesh.updateVerticesData(VertexBuffer.PositionKind, pos);
  mesh.updateVerticesData(VertexBuffer.NormalKind, normals);
  mesh.refreshBoundingInfo();
  return mesh;
}

/**
 * Cria perigos 3D (anomalias, asteroides, raios UV, fótons ionizantes).
 * mode = 'avoid' -> clicar drena estabilidade (ex.: antimatéria, fóton ionizante, matéria escura instável)
 * mode = 'defend' -> ameaça que se aproxima e precisa ser clicada para ser neutralizada!
 */
export function createHazardMesh(scene, root, name, label, radius, angle, speed, yAmp, mode = 'avoid') {
  const hot = mode === 'defend' ? new Color3(1.0, 0.45, 0.08) : new Color3(1.0, 0.08, 0.22);
  const mesh = spikyGeometry(scene, name, mode === 'defend' ? 0.62 : 0.56);
  const mat = new StandardMaterial(`${name}_mat`, scene);
  mat.diffuseColor = hot.scale(0.35);
  mat.specularColor = new Color3(0.6, 0.4, 0.4);
  mat.emissiveColor = hot.scale(0.75);
  mat.emissiveFresnelParameters = new FresnelParameters();
  mat.emissiveFresnelParameters.power = 1.6;
  mat.emissiveFresnelParameters.leftColor = Color3.White();
  mat.emissiveFresnelParameters.rightColor = new Color3(0.25, 0.02, 0.05);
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

  // Rastro de brasas que acompanha o perigo e some quando ele é neutralizado
  const trail = new ParticleSystem(`${name}_trail`, 160, scene);
  trail.particleTexture = scene.getTextureByName('glowParticleTex');
  trail.emitter = mesh;
  trail.createSphereEmitter(0.3);
  trail.color1 = new Color4(hot.r, hot.g + 0.2, hot.b, 0.8);
  trail.color2 = new Color4(1.0, 0.35, 0.3, 0.5);
  trail.colorDead = new Color4(0.2, 0, 0.05, 0);
  trail.minSize = 0.1;
  trail.maxSize = 0.34;
  trail.minLifeTime = 0.35;
  trail.maxLifeTime = 0.9;
  trail.emitRate = 70;
  trail.minEmitPower = 0.1;
  trail.maxEmitPower = 0.5;
  trail.gravity = Vector3.Zero();
  trail.blendMode = ParticleSystem.BLENDMODE_ADD;
  trail.start();
  const watcher = scene.onBeforeRenderObservable.add(() => {
    if (!mesh.isVisible) trail.stop();
  });
  mesh.onDisposeObservable.add(() => {
    scene.onBeforeRenderObservable.remove(watcher);
    trail.dispose(false);
  });
  return mesh;
}
