import './styles/studio.css';
import { prefersReducedMotion } from './utils/motion.js';
import { ParticleSystem } from './particles/ParticleSystem.js';
import { HiggsfieldVideoLayer } from './video/HiggsfieldVideoLayer.js';
import { IntroController } from './animations/IntroController.js';
import { mountStudioControls } from './components/StudioControls.js';

import { createSceneAttendance } from './scenes/SceneAttendance.js';
import { createSceneAccounts } from './scenes/SceneAccounts.js';
import { createScenePrincipal } from './scenes/ScenePrincipal.js';
import { createSceneLogoReveal } from './scenes/SceneLogoReveal.js';
import { createSceneHammerImpact } from './scenes/SceneHammerImpact.js';
import { createSceneParticleTransformation } from './scenes/SceneParticleTransformation.js';
import { createSceneHeroTransition } from './scenes/SceneHeroTransition.js';

const liveSiteStage = document.getElementById('liveSiteStage');
const videoEl = document.getElementById('introVideo');
const webglCanvas = document.getElementById('introWebGLCanvas');
const overlay = document.getElementById('introStageOverlay');
const controlsRoot = document.getElementById('studioControls');

const videoLayer = new HiggsfieldVideoLayer(videoEl);
const particleSystem = new ParticleSystem(webglCanvas, {
  reducedMotion: prefersReducedMotion()
});
particleSystem.start();

const scenes = [
  createSceneAttendance(),
  createSceneAccounts(),
  createScenePrincipal(),
  createSceneLogoReveal(),
  createSceneHammerImpact(),
  createSceneParticleTransformation(),
  createSceneHeroTransition()
];

let controls = null;
const controller = new IntroController({
  scenes,
  context: { liveSiteStage, videoLayer, overlay, particleSystem, webglCanvas },
  onSceneChange: (scene) => controls?.setActiveScene(scene),
  onComplete: () => controls?.setStatus('Live Hero Ready')
});

controls = mountStudioControls(controlsRoot, { scenes, controller, particleSystem, videoLayer });
controller.init();

if (controller.timeline) {
  controller.timeline.eventCallback('onUpdate', () => {
    controls?.setProgress(controller.timeline.progress());
  });
}

const requestedScene = new URLSearchParams(window.location.search).get('scene');
if (requestedScene && scenes.some((s) => s.id === requestedScene)) {
  controller.seekScene(requestedScene);
} else {
  controller.play();
}

window.__1KLASS_INTRO_STUDIO__ = {
  controller,
  particleSystem,
  videoLayer
};

window.addEventListener('beforeunload', () => {
  controller.destroy();
  videoLayer.dispose();
  particleSystem.dispose();
});
