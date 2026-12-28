import './ui/styles.css';
import { animate } from '../vendor/anime/anime.esm.min.js';
import { ERAS, COSMIC_CONSTANTS } from './data/erasData.js';
import { AudioEngine } from './core/AudioEngine.js';
import { CosmosEngine } from './core/CosmosEngine.js';
import { computeCosmicEnding } from './core/CosmicDestiny.js';

import { Era1BigBang } from './eras/Era1BigBang.js';
import { Era2Nucleosynthesis } from './eras/Era2Nucleosynthesis.js';
import { Era3Recombination } from './eras/Era3Recombination.js';
import { Era4FirstStars } from './eras/Era4FirstStars.js';
import { Era5SolarSystem } from './eras/Era5SolarSystem.js';
import { Era6OriginOfLife } from './eras/Era6OriginOfLife.js';
import { Era7Consciousness } from './eras/Era7Consciousness.js';
import { Era8CosmicFuture } from './eras/Era8CosmicFuture.js';

const ERA_CONTROLLERS = [
  Era1BigBang,
  Era2Nucleosynthesis,
  Era3Recombination,
  Era4FirstStars,
  Era5SolarSystem,
  Era6OriginOfLife,
  Era7Consciousness,
  Era8CosmicFuture
];

const STORAGE_KEY = 'cosmos_chronicle_progress_v1';

class CosmosGameApp {
  constructor() {
    this.audio = new AudioEngine();
    this.currentEraIndex = 0;
    this.completedEras = new Set();
    this.harmonyScore = 0;
    this.collapsedUniverses = 0;
    this.cosmicProfile = {
      planckEnergy: 80,
      meteorEnergyMMT: 90,
      eraStabilities: {},
      collapsedUniverses: 0
    };
    this.toastTimer = null;
    this.flashTimer = null;

    this._loadProgress();
    this._bindDom();
    this._renderConstants();
    this._renderTimelineDock();

    // Inicializa Engine 3D Babylon.js
    this.engine = new CosmosEngine(this.dom.canvas, {
      onHover: (meta) => this._handleHover(meta)
    });

    this._bindEvents();

    // Carrega a primeira era imediatamente ao fundo (para o 3D já viver atrás do Splash!)
    this.loadEra(this.currentEraIndex, false);

    // Anima entrada da tela de abertura com Anime.js local
    animate('.splash-card', {
      opacity: [0, 1],
      translateY: [24, 0],
      duration: 850,
      ease: 'outExpo'
    });
  }

  _loadProgress() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
      if (Array.isArray(saved.completed)) {
        saved.completed.forEach((idx) => this.completedEras.add(idx));
      }
      if (typeof saved.score === 'number') {
        this.harmonyScore = saved.score;
      }
      if (saved.cosmicProfile && typeof saved.cosmicProfile === 'object') {
        this.cosmicProfile = { ...this.cosmicProfile, ...saved.cosmicProfile };
        this.collapsedUniverses = this.cosmicProfile.collapsedUniverses || 0;
      }
    } catch {
      // ignora erro de storage
    }
  }

  _saveProgress() {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          completed: Array.from(this.completedEras),
          score: this.harmonyScore,
          cosmicProfile: this.cosmicProfile
        })
      );
    } catch {
      // ignora erro de storage
    }
  }

  _bindDom() {
    const $ = (id) => document.getElementById(id);
    this.dom = {
      canvas: $('cosmos-canvas'),
      splash: $('splash-screen'),
      startBtn: $('btn-start-game'),
      eraRoman: $('hud-era-roman'),
      eraBadge: $('hud-era-badge'),
      eraTitle: $('hud-era-title'),
      eraSubtitle: $('hud-era-subtitle'),
      telemetryTime: $('tel-time'),
      telemetryScale: $('tel-scale'),
      telemetryTemp: $('tel-temp'),
      telemetryScore: $('tel-score'),
      objectiveTitle: $('objective-title'),
      objectiveStatus: $('objective-status'),
      progressFill: $('progress-fill'),
      progressCount: $('progress-count'),
      progressPct: $('progress-pct'),
      stabilityLabel: $('stability-label'),
      stabilityPct: $('stability-pct'),
      stabilityFill: $('stability-fill'),
      screenFlash: $('screen-flash'),
      bbPanel: $('bigbang-panel'),
      bbEnergyVal: $('bb-energy-val'),
      bbGaugeFill: $('bb-gauge-fill'),
      btnInjectEnergy: $('btn-inject-energy'),
      btnDetonateBB: $('btn-detonate-bb'),
      meteorPanel: $('meteor-panel'),
      meteorEnergyVal: $('meteor-energy-val'),
      meteorZoneBadge: $('meteor-zone-badge'),
      inputDiameter: $('input-diameter'),
      inputVelocity: $('input-velocity'),
      inputAngle: $('input-angle'),
      inputComposition: $('input-composition'),
      valDiameter: $('val-diameter'),
      valVelocity: $('val-velocity'),
      valAngle: $('val-angle'),
      btnLaunchMeteor: $('btn-launch-meteor'),
      echoAncient: $('echo-ancient'),
      echoScience: $('echo-science'),
      equationText: $('equation-text'),
      equationLabel: $('equation-label'),
      missionPanel: $('mission-panel'),
      collapseBtn: $('btn-collapse-mission'),
      codexDrawer: $('codex-drawer'),
      codexFacts: $('codex-facts'),
      constantsGrid: $('constants-grid'),
      btnCodex: $('btn-toggle-codex'),
      btnCloseCodex: $('btn-close-codex'),
      btnHint: $('btn-hint'),
      btnOrbit: $('btn-toggle-orbit'),
      btnAudio: $('btn-toggle-audio'),
      timelineDock: $('timeline-dock'),
      hoverPill: $('hover-pill'),
      toast: $('toast-banner'),
      modalOverlay: $('era-modal'),
      modalKicker: $('modal-kicker'),
      modalTitle: $('modal-title'),
      modalDesc: $('modal-desc'),
      btnNextEra: $('btn-next-era'),
      btnStayEra: $('btn-stay-era'),
      failModal: $('fail-modal'),
      failTitle: $('fail-title'),
      failDesc: $('fail-desc'),
      failAttempts: $('fail-attempts'),
      btnRetryEra: $('btn-retry-era')
    };
  }

  _bindEvents() {
    this.dom.startBtn.addEventListener('click', () => {
      this.audio.init();
      this.audio.setEraTone(ERAS[this.currentEraIndex].ambientFreq);
      this.audio.playPulse();
      this.dom.splash.classList.add('hidden');

      animate('.mission-panel', {
        opacity: [0, 1],
        translateX: [-24, 0],
        duration: 650,
        ease: 'outExpo'
      });
    });

    this.dom.collapseBtn.addEventListener('click', () => {
      const collapsed = this.dom.missionPanel.classList.toggle('collapsed');
      this.dom.collapseBtn.textContent = collapsed ? '+' : '−';
    });

    this.dom.btnCodex.addEventListener('click', () => {
      const hidden = this.dom.codexDrawer.classList.toggle('hidden');
      this.dom.btnCodex.classList.toggle('active', !hidden);
    });

    this.dom.btnCloseCodex.addEventListener('click', () => {
      this.dom.codexDrawer.classList.add('hidden');
      this.dom.btnCodex.classList.remove('active');
    });

    this.dom.btnHint.addEventListener('click', () => {
      const era = ERAS[this.currentEraIndex];
      this.showToast(`Dica: ${era.hint}`, 5200);
    });

    this.dom.btnOrbit.addEventListener('click', () => {
      this.engine.autoRotate = !this.engine.autoRotate;
      this.dom.btnOrbit.classList.toggle('active', this.engine.autoRotate);
      this.showToast(this.engine.autoRotate ? 'Rotação orbital automática ativada' : 'Câmera livre (arraste para girar)');
    });

    this.dom.btnAudio.addEventListener('click', () => {
      this.audio.init();
      const muted = this.audio.toggleMute();
      this.dom.btnAudio.textContent = muted ? '🔇 Som' : '🔊 Som';
      this.dom.btnAudio.classList.toggle('active', !muted);
    });

    this.dom.btnNextEra.addEventListener('click', () => {
      this._hideModal();
      if (this.currentEraIndex < ERAS.length - 1) {
        this.loadEra(this.currentEraIndex + 1, true);
      } else {
        // Reinicia o ciclo cósmico
        this.loadEra(0, true);
        this.showToast('Novo Ciclo Cósmico iniciado! Explore ou revisite qualquer Era.');
      }
    });

    this.dom.btnStayEra.addEventListener('click', () => {
      this._hideModal();
    });

    this.dom.btnRetryEra.addEventListener('click', () => {
      this._hideFailModal();
      this.audio.init();
      this.loadEra(this.currentEraIndex, true);
    });

    this.dom.btnInjectEnergy.addEventListener('click', () => {
      this.audio.init();
      const ctrl = this.engine.activeEraController;
      if (ctrl && typeof ctrl.injectPlanckEnergy === 'function') {
        ctrl.injectPlanckEnergy();
      }
    });

    this.dom.btnDetonateBB.addEventListener('click', () => {
      this.audio.init();
      const ctrl = this.engine.activeEraController;
      if (ctrl && typeof ctrl.detonateBigBang === 'function') {
        ctrl.detonateBigBang();
      }
    });

    // Controles do Simulador Paramétrico do Meteoro da Terra (Era VII)
    const syncMeteorInputs = () => {
      const ctrl = this.engine.activeEraController;
      if (ctrl && typeof ctrl.updateMeteorParams === 'function') {
        ctrl.updateMeteorParams({
          diameterKm: Number(this.dom.inputDiameter.value),
          velocityKms: Number(this.dom.inputVelocity.value),
          angleDeg: Number(this.dom.inputAngle.value),
          composition: this.dom.inputComposition.value
        });
      }
    };
    this.dom.inputDiameter.addEventListener('input', syncMeteorInputs);
    this.dom.inputVelocity.addEventListener('input', syncMeteorInputs);
    this.dom.inputAngle.addEventListener('input', syncMeteorInputs);
    this.dom.inputComposition.addEventListener('change', syncMeteorInputs);

    this.dom.btnLaunchMeteor.addEventListener('click', () => {
      this.audio.init();
      const ctrl = this.engine.activeEraController;
      if (ctrl && typeof ctrl.launchMeteor === 'function') {
        ctrl.launchMeteor();
      }
    });

    // Atalhos de teclado (1-8 para eras, H para dica, C para códice)
    window.addEventListener('keydown', (e) => {
      if (!this.dom.splash.classList.contains('hidden')) return;
      if (e.key >= '1' && e.key <= '8') {
        this.loadEra(parseInt(e.key, 10) - 1, true);
      } else if (e.key.toLowerCase() === 'h') {
        this.showToast(`Dica: ${ERAS[this.currentEraIndex].hint}`, 5000);
      } else if (e.key.toLowerCase() === 'c') {
        this.dom.btnCodex.click();
      }
    });
  }

  _renderConstants() {
    this.dom.constantsGrid.innerHTML = COSMIC_CONSTANTS.map(
      (c) => `
      <div class="const-row">
        <span class="const-sym">${c.symbol} <small style="color:var(--text-muted);font-weight:400">(${c.name})</small></span>
        <span class="const-val">${c.value}</span>
      </div>`
    ).join('');
  }

  _renderTimelineDock() {
    this.dom.timelineDock.innerHTML = ERAS.map((era, idx) => {
      const active = idx === this.currentEraIndex ? 'active' : '';
      const completed = this.completedEras.has(idx) ? 'completed' : '';
      const check = this.completedEras.has(idx) ? '✓ ' : '';
      return `
        <button class="era-dot-btn ${active} ${completed}" data-era-idx="${idx}" title="${era.title} (${era.timeLabel})">
          <span class="era-dot-roman">${check}${era.roman}</span>
          <span>${era.title.split(' ')[0]}</span>
        </button>`;
    }).join('');

    this.dom.timelineDock.querySelectorAll('.era-dot-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = parseInt(btn.dataset.eraIdx, 10);
        this.audio.init();
        this.loadEra(idx, true);
      });
    });
  }

  loadEra(index, withAnimation = true) {
    this.currentEraIndex = index;
    const era = ERAS[index];
    const EraClass = ERA_CONTROLLERS[index];

    document.documentElement.style.setProperty('--accent', era.accent);

    // Atualiza HUD
    this.dom.eraRoman.textContent = era.roman;
    this.dom.eraBadge.textContent = `ERA ${era.roman} DE VIII • ${era.timeLabel}`;
    this.dom.eraTitle.textContent = era.title;
    this.dom.eraSubtitle.textContent = era.subtitle;

    this.dom.telemetryTime.textContent = era.timeLabel;
    this.dom.telemetryScale.textContent = era.scaleLabel;
    this.dom.telemetryTemp.textContent = era.temperature;
    this.dom.telemetryScore.textContent = `${this.harmonyScore} pts`;

    this.dom.objectiveTitle.textContent = era.objectiveTitle;
    this.dom.objectiveStatus.textContent = era.objectiveDesc;

    this.dom.echoAncient.textContent = era.ancientEcho;
    this.dom.echoScience.textContent = era.scienceEcho;
    if (window.katex && typeof window.katex.render === 'function') {
      window.katex.render(era.equation, this.dom.equationText, { throwOnError: false, displayMode: false });
    } else {
      this.dom.equationText.textContent = era.equation;
      setTimeout(() => {
        if (window.katex && typeof window.katex.render === 'function') {
          window.katex.render(era.equation, this.dom.equationText, { throwOnError: false, displayMode: false });
        }
      }, 250);
    }
    this.dom.equationLabel.textContent = era.equationLabel;

    // Atualiza fatos do Códice
    this.dom.codexFacts.innerHTML = era.codexFacts.map((f) => `<li>${f}</li>`).join('');

    // Ajusta som ambiente da era
    this.audio.setEraTone(era.ambientFreq);

    // Atualiza Dock
    this._renderTimelineDock();
    this._hideModal();
    this._hideFailModal();
    this._handleHover(null);
    this._updateStability(100, 'Estabilidade Cósmica');
    this._setBigBangPanel(false, 0);
    this._setMeteorPanel(false);

    // Carrega cena 3D em Babylon.js
    this.engine.loadEra(EraClass, era, {
      onProgress: (current, total, message) => this._updateProgress(current, total, message),
      onStability: (pct, label) => this._updateStability(pct, label),
      setBigBangPanel: (visible, energy) => this._setBigBangPanel(visible, energy),
      setMeteorPanel: (visible, params, metrics) => this._setMeteorPanel(visible, params, metrics),
      onBigBangDetonated: (planckEnergy) => {
        if (typeof planckEnergy === 'number') {
          this.cosmicProfile.planckEnergy = planckEnergy;
          this._saveProgress();
        }
        this.audio.init();
        this.audio.playBigBang();
        this._triggerFlash('light', 650);
      },
      getCosmicEnding: (era8Stability) => {
        if (typeof era8Stability === 'number') {
          this.cosmicProfile.eraStabilities[7] = era8Stability;
        }
        this.cosmicProfile.collapsedUniverses = this.collapsedUniverses;
        return computeCosmicEnding(this.cosmicProfile);
      },
      onHazardHit: (msg) => {
        this.audio.init();
        this.audio.playHazardHit();
        this._triggerFlash('danger', 320);
        this.showToast(msg, 3200);
      },
      onInteract: (stepIdx, total) => {
        this.audio.init();
        this.audio.playInteraction(stepIdx, total);
        this.harmonyScore += 150;
        this.dom.telemetryScore.textContent = `${this.harmonyScore} pts`;
        this._saveProgress();
      },
      onPulse: () => {
        this.audio.init();
        this.audio.playPulse();
      },
      onToast: (msg) => this.showToast(msg),
      onEraComplete: (summary, meta) => this._handleEraComplete(summary, meta),
      onEraFail: (title, reason) => this._handleEraFail(title, reason)
    });

    if (withAnimation) {
      animate('.mission-panel', {
        opacity: [0.4, 1],
        translateY: [10, 0],
        duration: 480,
        ease: 'outQuad'
      });
    }
  }

  _updateProgress(current, total, message) {
    const pct = Math.round((current / Math.max(1, total)) * 100);
    this.dom.progressFill.style.width = `${pct}%`;
    this.dom.progressCount.textContent = `${current} / ${total}`;
    this.dom.progressPct.textContent = `${pct}%`;
    if (message) {
      this.dom.objectiveStatus.textContent = message;
    }
  }

  _handleEraComplete(summary, meta = {}) {
    this.audio.playEraComplete();
    this.completedEras.add(this.currentEraIndex);
    this.harmonyScore += 500;

    // Registra parâmetros da era no Perfil Cósmico para definir o Final Dinâmico!
    if (typeof meta.stability === 'number') {
      this.cosmicProfile.eraStabilities[this.currentEraIndex] = meta.stability;
    } else {
      const currentPct = parseInt(this.dom.stabilityPct.textContent, 10);
      if (!Number.isNaN(currentPct)) {
        this.cosmicProfile.eraStabilities[this.currentEraIndex] = currentPct;
      }
    }
    if (typeof meta.planckEnergy === 'number') {
      this.cosmicProfile.planckEnergy = meta.planckEnergy;
    }
    if (typeof meta.meteorEnergyMMT === 'number') {
      this.cosmicProfile.meteorEnergyMMT = meta.meteorEnergyMMT;
    }
    this.cosmicProfile.collapsedUniverses = this.collapsedUniverses;

    this.dom.telemetryScore.textContent = `${this.harmonyScore} pts`;
    this._saveProgress();
    this._renderTimelineDock();

    const era = ERAS[this.currentEraIndex];
    const isFinal = this.currentEraIndex === ERAS.length - 1;
    const ending = isFinal ? (meta.ending || computeCosmicEnding(this.cosmicProfile)) : null;

    this.dom.modalKicker.textContent = isFinal
      ? ending.kicker
      : `ERA ${era.roman} CONCLUÍDA • +500 HARMONIA`;
    this.dom.modalTitle.textContent = isFinal
      ? ending.title
      : era.title;

    if (isFinal && ending) {
      this.dom.modalDesc.innerHTML = `
        <p style="margin-bottom:0.8rem">${ending.summary}</p>
        <div style="text-align:left;padding:0.75rem 0.9rem;border-radius:10px;background:rgba(15,23,42,0.75);border:1px solid rgba(245,185,66,0.28);font-family:var(--font-mono);font-size:0.72rem;color:#cbd5e1;line-height:1.65;">
          <div style="color:#fde68a;margin-bottom:0.25rem;">PARÂMETROS QUE DEFINIRAM ESTE FINAL:</div>
          ${ending.metricsSummary.map((line) => `<div>• ${line}</div>`).join('')}
        </div>
      `;
    } else {
      this.dom.modalDesc.textContent = summary;
    }

    this.dom.btnNextEra.textContent = isFinal
      ? '↻ Iniciar Novo Ciclo Cósmico'
      : `Avançar para Era ${ERAS[this.currentEraIndex + 1].roman} →`;

    setTimeout(() => {
      this.dom.modalOverlay.classList.add('visible');
      animate('.modal-card', {
        opacity: [0, 1],
        scale: [0.92, 1],
        duration: 520,
        ease: 'outBack'
      });
    }, 850);
  }

  _hideModal() {
    this.dom.modalOverlay.classList.remove('visible');
  }

  _hideFailModal() {
    this.dom.failModal.classList.remove('visible');
  }

  _updateStability(pct, label) {
    const clamped = Math.max(0, Math.min(100, Math.round(pct)));
    if (label) this.dom.stabilityLabel.textContent = label;
    this.dom.stabilityPct.textContent = `${clamped}%`;
    this.dom.stabilityFill.style.width = `${clamped}%`;
    this.dom.stabilityFill.classList.toggle('critical', clamped <= 30);
    this.dom.stabilityFill.classList.toggle('warning', clamped > 30 && clamped <= 55);
  }

  _setBigBangPanel(visible, energy = 0) {
    this.dom.bbPanel.classList.toggle('hidden', !visible);
    const val = Math.max(0, Math.min(100, Math.round(energy)));
    this.dom.bbEnergyVal.textContent = `${val}%`;
    this.dom.bbGaugeFill.style.width = `${val}%`;
    if (val >= 68 && val <= 92) {
      this.dom.bbEnergyVal.style.color = '#fde68a';
    } else if (val > 92) {
      this.dom.bbEnergyVal.style.color = '#fb7185';
    } else {
      this.dom.bbEnergyVal.style.color = '#7dd3fc';
    }
  }

  _setMeteorPanel(visible, params, metrics) {
    this.dom.meteorPanel.classList.toggle('hidden', !visible);
    if (!params || !metrics) return;
    this.dom.inputDiameter.value = params.diameterKm;
    this.dom.inputVelocity.value = params.velocityKms;
    this.dom.inputAngle.value = params.angleDeg;
    this.dom.inputComposition.value = params.composition;

    this.dom.valDiameter.textContent = `${params.diameterKm} km`;
    this.dom.valVelocity.textContent = `${params.velocityKms} km/s`;
    this.dom.valAngle.textContent = `${params.angleDeg}°`;

    this.dom.meteorEnergyVal.textContent = `${metrics.energyMMT.toFixed(1)}M MT TNT`;
    this.dom.meteorZoneBadge.textContent = metrics.zoneLabel;
    this.dom.meteorZoneBadge.classList.remove('fraca', 'cataclisma');
    if (metrics.zone === 'fraca') this.dom.meteorZoneBadge.classList.add('fraca');
    if (metrics.zone === 'cataclisma') this.dom.meteorZoneBadge.classList.add('cataclisma');
  }

  _triggerFlash(kind = 'light', duration = 450) {
    this.dom.screenFlash.classList.remove('flash-light', 'flash-danger');
    this.dom.screenFlash.classList.add(kind === 'danger' ? 'flash-danger' : 'flash-light');
    clearTimeout(this.flashTimer);
    this.flashTimer = setTimeout(() => {
      this.dom.screenFlash.classList.remove('flash-light', 'flash-danger');
    }, duration);
  }

  _handleEraFail(title, reason) {
    this.collapsedUniverses++;
    this.cosmicProfile.collapsedUniverses = this.collapsedUniverses;
    this._saveProgress();
    this.audio.init();
    this.audio.playEraFail();
    this._triggerFlash('danger', 550);

    this.dom.failTitle.textContent = title;
    this.dom.failDesc.textContent = reason;
    this.dom.failAttempts.textContent = `Universo #${this.collapsedUniverses} colapsado — a física exige precisão cósmica.`;

    setTimeout(() => {
      this.dom.failModal.classList.add('visible');
      animate('#fail-modal .modal-card', {
        opacity: [0, 1],
        scale: [0.9, 1],
        duration: 460,
        ease: 'outBack'
      });
    }, 350);
  }

  _handleHover(meta) {
    if (meta && meta.label) {
      this.dom.hoverPill.textContent = meta.label;
      this.dom.hoverPill.classList.add('visible');
    } else {
      this.dom.hoverPill.classList.remove('visible');
    }
  }

  showToast(msg, duration = 3600) {
    this.dom.toast.textContent = msg;
    this.dom.toast.classList.add('visible');
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => {
      this.dom.toast.classList.remove('visible');
    }, duration);
  }
}

window.addEventListener('DOMContentLoaded', () => {
  new CosmosGameApp();
});
