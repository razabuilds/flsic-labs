import { gsap } from '../utils/motion.js';

export function createBaseScene({ id, shortLabel, eyebrow, title, description, morphTarget = 0, duration = 1.4 }) {
  let cardEl = null;

  return {
    id,
    shortLabel,
    mount({ overlay }) {
      cardEl = document.createElement('section');
      cardEl.className = 'scene-card';
      cardEl.dataset.scene = id;
      cardEl.style.opacity = '0';
      cardEl.style.display = 'none';
      cardEl.innerHTML = `
        <span class="scene-eyebrow">${eyebrow}</span>
        <h2 class="scene-title">${title}</h2>
        <p class="scene-desc">${description}</p>
      `;
      overlay.appendChild(cardEl);
    },
    buildTimeline(tl, { particleSystem }) {
      tl.set(cardEl, { display: 'block', y: 18, opacity: 0 })
        .call(() => particleSystem?.setMorph(morphTarget))
        .to(cardEl, { opacity: 1, y: 0, duration: 0.45, ease: 'power3.out' })
        .to(cardEl, { opacity: 1, duration: Math.max(0.2, duration - 0.8) })
        .to(cardEl, { opacity: 0, y: -14, duration: 0.35, ease: 'power2.in' })
        .set(cardEl, { display: 'none' });
    },
    dispose() {
      gsap.killTweensOf(cardEl);
      cardEl?.remove();
      cardEl = null;
    }
  };
}
