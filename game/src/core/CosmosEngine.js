import {
  Engine,
  Scene,
  ArcRotateCamera,
  Vector3,
  Color3,
  Color4,
  HemisphericLight,
  DirectionalLight,
  PointLight,
  GlowLayer,
  DefaultRenderingPipeline,
  ImageProcessingConfiguration,
  MeshBuilder,
  StandardMaterial,
  ParticleSystem,
  DynamicTexture,
  PointerEventTypes,
  TransformNode
} from '@babylonjs/core';
import { createNebulaSky, spawnShockwave } from './Fx.js';

/**
 * Gera uma textura circular radial suave (glow) em memória para partículas 3D,
 * sem precisar de arquivos PNG externos.
 */
export function createGlowParticleTexture(scene, name = 'glowParticleTex') {
  const tex = new DynamicTexture(name, 128, scene, false);
  const ctx = tex.getContext();
  const grad = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.28, 'rgba(255,245,215,0.85)');
  grad.addColorStop(0.65, 'rgba(180,210,255,0.22)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  tex.update();
  tex.hasAlpha = true;
  return tex;
}

/**
 * Engine principal 3D baseada em Babylon.js.
 * Gerencia câmera orbital, fundo estelar profundo, GlowLayer, raycasting de clique/hover
 * e troca limpa de cenas das 8 Grandes Eras.
 */
export class CosmosEngine {
  constructor(canvas, callbacks = {}) {
    this.canvas = canvas;
    this.callbacks = callbacks;

    this.engine = new Engine(canvas, true, {
      preserveDrawingBuffer: true,
      stencil: true,
      antialias: true
    });

    this.scene = new Scene(this.engine);
    this.scene.clearColor = new Color4(0.012, 0.018, 0.045, 1);

    // Câmera orbital suave
    this.camera = new ArcRotateCamera(
      'cosmosCamera',
      -Math.PI / 2,
      Math.PI / 2.35,
      18,
      Vector3.Zero(),
      this.scene
    );
    this.camera.attachControl(canvas, true);
    this.camera.lowerRadiusLimit = 5.5;
    this.camera.upperRadiusLimit = 46;
    this.camera.wheelDeltaPercentage = 0.02;
    this.camera.inertia = 0.88;
    this.camera.panningSensibility = 0;

    // Iluminação 3D cinematográfica de 3 pontos (Key solar + Fill suave + Rim azul)
    this.hemiLight = new HemisphericLight('hemiLight', new Vector3(0, 1, 0), this.scene);
    this.hemiLight.intensity = 0.28;
    this.hemiLight.diffuse = new Color3(0.85, 0.9, 1.0);
    this.hemiLight.groundColor = new Color3(0.03, 0.04, 0.11);

    this.sunKeyLight = new DirectionalLight('sunKeyLight', new Vector3(-0.75, -0.45, 0.55), this.scene);
    this.sunKeyLight.intensity = 2.2;
    this.sunKeyLight.diffuse = new Color3(1.0, 0.95, 0.86);

    this.coreLight = new PointLight('coreLight', Vector3.Zero(), this.scene);
    this.coreLight.intensity = 2.2;
    this.coreLight.diffuse = new Color3(1.0, 0.84, 0.48);

    // Camada de Glow + Pipeline HDR Cinematográfico (Bloom + ACES Tone Mapping + FXAA)
    this.glowLayer = new GlowLayer('cosmosGlow', this.scene, {
      mainTextureFixedSize: 512,
      blurKernelSize: 48
    });
    this.glowLayer.intensity = 0.55;

    try {
      this.pipeline = new DefaultRenderingPipeline('cosmosHDR', true, this.scene, [this.camera]);
      this.pipeline.fxaaEnabled = true;
      this.pipeline.bloomEnabled = true;
      this.pipeline.bloomThreshold = 0.78;
      this.pipeline.bloomWeight = 0.32;
      this.pipeline.bloomKernel = 64;
      this.pipeline.bloomScale = 0.5;
      this.pipeline.chromaticAberrationEnabled = true;
      this.pipeline.chromaticAberration.aberrationAmount = 1.5;
      this.pipeline.chromaticAberration.radialIntensity = 0.6;
      this.pipeline.imageProcessingEnabled = true;
      this.pipeline.imageProcessing.toneMappingEnabled = true;
      this.pipeline.imageProcessing.toneMappingType = ImageProcessingConfiguration.TONEMAPPING_ACES;
      this.pipeline.imageProcessing.contrast = 1.16;
      this.pipeline.imageProcessing.exposure = 1.02;
      this.pipeline.imageProcessing.vignetteEnabled = true;
      this.pipeline.imageProcessing.vignetteWeight = 1.8;
      this.pipeline.samples = 4;
    } catch {
      // Fallback gracioso em GPUs básicas
    }

    // Textura compartilhada de partícula brilhante
    this.particleTex = createGlowParticleTexture(this.scene);

    // Fundo estelar 3D permanente
    this.starfield = this._createDeepStarfield();
    this.sky = createNebulaSky(this.scene, this.glowLayer);
    this.introTime = 0;

    // Estado da era ativa
    this.activeEraController = null;
    this.eraRoot = null;
    this.elapsed = 0;
    this.hoveredMesh = null;
    this.autoRotate = true;
    this.shakeTime = 0;
    this.shakeIntensity = 0;
    this.baseTarget = Vector3.Zero();
    this.desiredRadius = 18;
    this.desiredBeta = Math.PI / 2.35;

    this._setupPointerEvents();
    this._startLoop();

    window.addEventListener('resize', () => {
      this.engine.resize();
    });
  }

  _createDeepStarfield() {
    const ps = new ParticleSystem('deepStars', 1600, this.scene);
    ps.particleTexture = this.particleTex;
    ps.emitter = Vector3.Zero();
    ps.createSphereEmitter(55, 0.35);
    ps.minSize = 0.08;
    ps.maxSize = 0.34;
    ps.minLifeTime = 9999;
    ps.maxLifeTime = 9999;
    ps.emitRate = 0;
    ps.manualEmitCount = 1400;
    ps.minEmitPower = 0;
    ps.maxEmitPower = 0;
    ps.color1 = new Color4(0.95, 0.88, 0.72, 0.95);
    ps.color2 = new Color4(0.55, 0.82, 1.0, 0.9);
    ps.colorDead = new Color4(0.7, 0.75, 1.0, 0.7);
    ps.blendMode = ParticleSystem.BLENDMODE_ADD;
    ps.start();
    return ps;
  }

  _setupPointerEvents() {
    this.scene.onPointerObservable.add((pointerInfo) => {
      if (pointerInfo.type === PointerEventTypes.POINTERMOVE) {
        const pick = this.scene.pick(this.scene.pointerX, this.scene.pointerY, (mesh) => {
          return Boolean(mesh.metadata && mesh.metadata.interactive);
        });
        if (pick && pick.hit && pick.pickedMesh) {
          this.canvas.style.cursor = 'pointer';
          if (this.hoveredMesh !== pick.pickedMesh) {
            this.hoveredMesh = pick.pickedMesh;
            if (this.callbacks.onHover) {
              this.callbacks.onHover(pick.pickedMesh.metadata);
            }
          }
        } else {
          this.canvas.style.cursor = 'grab';
          if (this.hoveredMesh) {
            this.hoveredMesh = null;
            if (this.callbacks.onHover) {
              this.callbacks.onHover(null);
            }
          }
        }
      }

      if (pointerInfo.type === PointerEventTypes.POINTERTAP) {
        const pick = this.scene.pick(this.scene.pointerX, this.scene.pointerY, (mesh) => {
          return Boolean(mesh.metadata && mesh.metadata.interactive);
        });
        if (pick && pick.hit && pick.pickedMesh && this.activeEraController) {
          this.activeEraController.onMeshClick(pick.pickedMesh, pick.pickedPoint);
        }
      }
    });
  }

  _startLoop() {
    this.engine.runRenderLoop(() => {
      const dt = Math.min(this.engine.getDeltaTime() / 1000, 0.05);
      this.elapsed += dt;

      if (this.autoRotate) {
        this.camera.alpha += dt * 0.055;
      }

      // Fly-in cinematográfico suave da câmera ao trocar de Era ou detonar eventos
      if (this.desiredRadius !== null) {
        this.camera.radius += (this.desiredRadius - this.camera.radius) * Math.min(1, dt * 3.2);
        if (Math.abs(this.desiredRadius - this.camera.radius) < 0.08) {
          this.desiredRadius = null; // Libera zoom livre do usuário após o fly-in!
        }
      }

      // Entrada da era: a cena brota do centro com leve ultrapassagem elástica
      if (this.eraRoot && this.introTime < 1) {
        this.introTime = Math.min(1, this.introTime + dt / 1.1);
        const k = this.introTime - 1;
        const s = 1 + 2.3 * k * k * k + 1.3 * k * k;
        this.eraRoot.scaling.setAll(Math.max(0.02, s));
        this.eraRoot.rotation.y = -k * k * 1.4;
      }

      // Camera shake cinematográfico (Big Bang, Supernova, impactos)
      if (this.shakeTime > 0) {
        this.shakeTime = Math.max(0, this.shakeTime - dt);
        const mag = this.shakeIntensity * this.shakeTime;
        this.camera.target.set(
          this.baseTarget.x + (Math.random() - 0.5) * mag,
          this.baseTarget.y + (Math.random() - 0.5) * mag,
          this.baseTarget.z + (Math.random() - 0.5) * mag
        );
      } else {
        this.camera.target.copyFrom(this.baseTarget);
      }

      if (this.activeEraController && typeof this.activeEraController.update === 'function') {
        this.activeEraController.update(dt, this.elapsed);
      }

      this.scene.render();
    });
  }

  /**
   * Dispara uma explosão rápida de partículas brilhantes num ponto 3D (feedback de gameplay)
   */
  spawnBurst(position, colorHex = '#f5b942', count = 45, power = 4.5) {
    const burst = new ParticleSystem('burst_' + Math.random(), count, this.scene);
    burst.particleTexture = this.particleTex;
    burst.emitter = position.clone();
    burst.createSphereEmitter(0.25);
    const col = Color3.FromHexString(colorHex);
    burst.color1 = new Color4(col.r, col.g, col.b, 1.0);
    burst.color2 = new Color4(1, 0.96, 0.85, 0.9);
    burst.colorDead = new Color4(col.r, col.g, col.b, 0);
    burst.minSize = 0.14;
    burst.maxSize = 0.42;
    burst.minLifeTime = 0.35;
    burst.maxLifeTime = 0.85;
    burst.minEmitPower = power * 0.4;
    burst.maxEmitPower = power;
    burst.emitRate = 0;
    burst.manualEmitCount = count;
    burst.blendMode = ParticleSystem.BLENDMODE_ADD;
    burst.disposeOnStop = true;
    burst.targetStopDuration = 0.9;
    burst.start();
    if (count >= 40) spawnShockwave(this.scene, position, colorHex, power * 1.1);
  }

  /**
   * Cria um anel orbital / geometria sagrada 3D
   */
  createOrbitRing(name, radius, colorHex, parent, thickness = 0.03, alpha = 0.35) {
    const torus = MeshBuilder.CreateTorus(name, {
      diameter: radius * 2,
      thickness,
      tessellation: 72
    }, this.scene);
    const mat = new StandardMaterial(name + '_mat', this.scene);
    const col = Color3.FromHexString(colorHex);
    mat.emissiveColor = col;
    mat.diffuseColor = col;
    mat.alpha = alpha;
    mat.disableLighting = true;
    torus.material = mat;
    torus.parent = parent;
    return torus;
  }

  /**
   * Carrega uma nova Era 3D, limpando a anterior de forma segura.
   */
  loadEra(EraClass, eraData, hooks) {
    this.clearCurrentEra();

    this.eraRoot = new TransformNode('eraRoot_' + eraData.id, this.scene);

    // Ajusta luz central para o tom da era
    const [r, g, b] = eraData.accentRgb;
    this.coreLight.diffuse = new Color3(r, g, b);

    this.sky.setTint(eraData.accent || Color3.FromArray(eraData.accentRgb).toHexString());
    this.introTime = 0;

    // Reseta câmera suavemente
    this.camera.target = Vector3.Zero();

    this.activeEraController = new EraClass({
      engine: this,
      scene: this.scene,
      root: this.eraRoot,
      eraData,
      hooks
    });

    if (typeof this.activeEraController.init === 'function') {
      this.activeEraController.init();
    }
  }

  clearCurrentEra() {
    if (this.activeEraController && typeof this.activeEraController.dispose === 'function') {
      this.activeEraController.dispose();
    }
    this.activeEraController = null;
    this.hoveredMesh = null;

    if (this.eraRoot) {
      const children = this.eraRoot.getChildMeshes(false);
      children.forEach((m) => {
        if (m.material) m.material.dispose(false, true);
        m.dispose();
      });
      this.eraRoot.dispose();
      this.eraRoot = null;
    }
  }

  setCameraTargetRadius(radius, beta = Math.PI / 2.35) {
    this.camera.radius = radius * 1.32; // Começa mais afastada para fly-in 3D cinematográfico!
    this.desiredRadius = radius;
    this.camera.beta = beta;
  }

  triggerShake(intensity = 1.2, duration = 0.65) {
    this.shakeIntensity = intensity;
    this.shakeTime = duration;
  }

  /**
   * Permite apagar ou acender o fundo estelar 3D (usado na abertura do Vácuo Quântico antes do Big Bang!)
   */
  setStarfieldVisible(visible) {
    if (!this.starfield) return;
    this.sky.setVisible(visible);
    if (visible) {
      this.starfield.reset();
      this.starfield.manualEmitCount = 1400;
      this.starfield.start();
    } else {
      this.starfield.stop();
      this.starfield.reset();
    }
    this.scene.clearColor = visible
      ? new Color4(0.012, 0.018, 0.045, 1)
      : new Color4(0.002, 0.003, 0.008, 1);
  }
}
