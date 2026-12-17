export function createSceneHeroTransition() {
  let iframeEl = null;

  return {
    id: 'SceneHeroTransition',
    shortLabel: '07 Live Hero',
    mount({ liveSiteStage }) {
      if (!liveSiteStage) return;
      try {
        localStorage.setItem('1klass-theme', 'dark');
      } catch {
        // Ignore storage restrictions
      }
      iframeEl = document.createElement('iframe');
      iframeEl.className = 'live-hero-iframe';
      iframeEl.src = '/live-site/index.html';
      iframeEl.title = '1klass Live Website Hero';
      liveSiteStage.appendChild(iframeEl);
    },
    buildTimeline(tl, { liveSiteStage, videoLayer, particleSystem, webglCanvas }) {
      tl.call(() => {
        videoLayer?.hide(0.15);
        particleSystem?.setMode('vortex1K');
        particleSystem?.setMorph(1);
        if (liveSiteStage) liveSiteStage.style.pointerEvents = 'auto';
      })
        .to(liveSiteStage, { opacity: 1, duration: 0.75, ease: 'power2.out' })
        .to(webglCanvas, { opacity: 0, duration: 0.65, ease: 'power2.inOut' }, '<0.15');
    },
    dispose({ liveSiteStage }) {
      iframeEl?.remove();
      iframeEl = null;
      if (liveSiteStage) {
        liveSiteStage.style.opacity = '0';
        liveSiteStage.style.pointerEvents = 'none';
      }
    }
  };
}
