import { gsap } from '../utils/motion.js';
import { VIDEO_SEGMENTS } from '../config/videoSegments.js';

export function createSceneHammerImpact() {
  let layerEl = null;

  return {
    id: 'SceneHammerImpact',
    shortLabel: '05 Hammer (Video→3D)',
    mount({ overlay }) {
      layerEl = document.createElement('div');
      layerEl.className = 'scene-layer';
      layerEl.style.display = 'none';
      layerEl.innerHTML = `<div class="impact-shockwave" data-shockwave></div>`;
      overlay.appendChild(layerEl);
    },
    buildTimeline(tl, { videoLayer, particleSystem, webglCanvas }) {
      const { start, end } = VIDEO_SEGMENTS.hammer;
      const dur = end - start;
      const shockwave = layerEl.querySelector('[data-shockwave]');

      tl.set(layerEl, { display: 'flex', opacity: 1 })
        .set(shockwave, { opacity: 0, scale: 0.2 })
        .set(webglCanvas, { opacity: 0.25 })
        .call(() => {
          const forceSeek = videoLayer?.video ? Math.abs(videoLayer.video.currentTime - start) > 0.15 : true;
          particleSystem?.setMode('ambient');
          videoLayer?.playSegment(start, end, { forceSeek });
        })
        // Wait until exact single hammer strike moment in Higgsfield footage
        .to({}, { duration: dur })
        // Exact impact handoff: video -> Three.js explosion + shockwave + camera shake
        .set(webglCanvas, { opacity: 1 })
        .call(() => {
          videoLayer?.hide(0.16);
          particleSystem?.triggerImpactBurst();
          particleSystem?.cameraRig?.shake(0.34, 0.45);
        })
        .fromTo(shockwave, { opacity: 0.95, scale: 0.2 }, { opacity: 0, scale: 26, duration: 0.62, ease: 'power3.out' })
        .set(layerEl, { display: 'none' });
    },
    dispose() {
      gsap.killTweensOf(layerEl);
      layerEl?.remove();
      layerEl = null;
    }
  };
}
