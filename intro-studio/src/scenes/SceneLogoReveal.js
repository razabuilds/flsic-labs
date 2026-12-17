import { gsap } from '../utils/motion.js';
import { VIDEO_SEGMENTS } from '../config/videoSegments.js';

export function createSceneLogoReveal() {
  let layerEl = null;

  return {
    id: 'SceneLogoReveal',
    shortLabel: '04 1klass Logo (3D/GSAP)',
    mount({ overlay }) {
      layerEl = document.createElement('div');
      layerEl.className = 'scene-layer';
      layerEl.style.display = 'none';
      layerEl.innerHTML = `
        <div class="logo-spotlight" data-spotlight></div>
        <div class="official-logo-wrap" data-logo-reveal>
          <!-- Exact Official 1klass-logo-dark.svg -->
          <svg class="official-logo-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 212 52" fill="none" role="img" aria-label="1klass">
            <g transform="translate(2 2) scale(0.75)">
              <rect width="64" height="64" rx="14" fill="#FFFFFF"/>
              <path d="M14.5 15H26.5V49H19.5V21.5H14.5V15Z" fill="#1A5EEB"/>
              <path d="M28.5 32L40.5 15H49.5L36.8 32L49.5 49H40.5L28.5 32Z" fill="#1A5EEB"/>
            </g>
            <text x="64" y="38" fill="#FFFFFF" font-family="Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="35" font-weight="800" letter-spacing="-1.6">1klass</text>
          </svg>
        </div>
      `;
      overlay.appendChild(layerEl);
    },
    buildTimeline(tl, { videoLayer, particleSystem, webglCanvas }) {
      const spotlight = layerEl.querySelector('[data-spotlight]');
      const logo = layerEl.querySelector('[data-logo-reveal]');

      tl.set(layerEl, { display: 'flex', opacity: 1 })
        .set(webglCanvas, { opacity: 0.72 })
        .call(() => {
          particleSystem?.setMode('ambient');
          // Pre-seek Higgsfield video silently to hammer entrance while custom logo reveals
          videoLayer?.preseek(VIDEO_SEGMENTS.hammer.start);
        })
        .fromTo(spotlight, { opacity: 0, scaleY: 0.7 }, { opacity: 1, scaleY: 1, duration: 0.75, ease: 'power2.out' })
        .fromTo(logo, { opacity: 0, scale: 0.84, y: 16 }, { opacity: 1, scale: 1, y: 0, duration: 0.85, ease: 'power3.out' }, '<0.1')
        .to(logo, { opacity: 0, scale: 1.04, duration: 0.28, ease: 'power2.in' }, '+=0.35')
        .to(spotlight, { opacity: 0, duration: 0.25 }, '<')
        .set(layerEl, { display: 'none' });
    },
    dispose() {
      gsap.killTweensOf(layerEl);
      layerEl?.remove();
      layerEl = null;
    }
  };
}
