import './styles/overlay.css';
import { gsap, prefersReducedMotion } from './utils/motion.js';
import { ParticleSystem } from './particles/ParticleSystem.js';
import { HiggsfieldVideoLayer } from './video/HiggsfieldVideoLayer.js';
import { IntroController } from './animations/IntroController.js';

import { createSceneAttendance } from './scenes/SceneAttendance.js';
import { createSceneAccounts } from './scenes/SceneAccounts.js';
import { createScenePrincipal } from './scenes/ScenePrincipal.js';
import { createSceneLogoReveal } from './scenes/SceneLogoReveal.js';
import { createSceneHammerImpact } from './scenes/SceneHammerImpact.js';
import { createSceneParticleTransformation } from './scenes/SceneParticleTransformation.js';

function bootProductionIntro() {
  if (prefersReducedMotion()) return;
  if (window.scrollY > 40) return;
  const hash = window.location.hash;
  if (hash && hash !== '#hero') return;

  const rootOverlay = document.createElement('div');
  rootOverlay.id = 'klassIntroOverlay';
  rootOverlay.className = 'klass-intro-overlay';
  rootOverlay.setAttribute('aria-label', '1klass Cinematic Introduction');
  rootOverlay.innerHTML = `
    <video id="klassIntroVideo" class="klass-intro-video" src="assets/higgsfield-intro.mp4" playsinline muted preload="auto"></video>
    <canvas id="klassIntroWebgl" class="klass-intro-webgl" aria-hidden="true"></canvas>
    <div id="klassIntroStageOverlay" class="klass-intro-stage-overlay"></div>
    <div class="klass-intro-controls">
      <button type="button" class="klass-intro-btn" data-intro-sound>Sound: Muted</button>
      <button type="button" class="klass-intro-btn klass-intro-btn--skip" data-intro-skip>Skip Intro →</button>
    </div>
  `;

  document.body.classList.add('intro-playing');
  document.body.appendChild(rootOverlay);

  const videoEl = rootOverlay.querySelector('#klassIntroVideo');
  const webglCanvas = rootOverlay.querySelector('#klassIntroWebgl');
  const overlay = rootOverlay.querySelector('#klassIntroStageOverlay');
  const soundBtn = rootOverlay.querySelector('[data-intro-sound]');
  const skipBtn = rootOverlay.querySelector('[data-intro-skip]');

  const videoLayer = new HiggsfieldVideoLayer(videoEl);
  const particleSystem = new ParticleSystem(webglCanvas, { reducedMotion: false });
  particleSystem.start();

  const scenes = [
    createSceneAttendance(),
    createSceneAccounts(),
    createScenePrincipal(),
    createSceneLogoReveal(),
    createSceneHammerImpact(),
    createSceneParticleTransformation()
  ];

  let cleaned = false;
  const finishAndDispose = () => {
    if (cleaned) return;
    cleaned = true;
    rootOverlay.style.pointerEvents = 'none';
    document.body.classList.remove('intro-playing');
    gsap.to(rootOverlay, {
      opacity: 0,
      duration: 0.65,
      ease: 'power2.inOut',
      onComplete: () => {
        controller.destroy();
        videoLayer.dispose();
        particleSystem.dispose();
        rootOverlay.remove();
      }
    });
  };

  const controller = new IntroController({
    scenes,
    context: { videoLayer, overlay, particleSystem, webglCanvas },
    onComplete: finishAndDispose
  });

  soundBtn?.addEventListener('click', () => {
    const nextMuted = !videoLayer.muted;
    videoLayer.setMuted(nextMuted);
    soundBtn.textContent = nextMuted ? 'Sound: Muted' : 'Sound: ON';
  });

  skipBtn?.addEventListener('click', finishAndDispose);

  controller.init();
  controller.play();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootProductionIntro, { once: true });
} else {
  bootProductionIntro();
}
