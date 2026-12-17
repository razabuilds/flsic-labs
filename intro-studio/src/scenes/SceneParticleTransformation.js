export function createSceneParticleTransformation() {
  return {
    id: 'SceneParticleTransformation',
    shortLabel: '06 1K Vortex (Three.js)',
    buildTimeline(tl, { videoLayer, particleSystem, webglCanvas }) {
      const proxy = { progress: 0 };

      tl.set(webglCanvas, { opacity: 1 })
        .call(() => {
          videoLayer?.hide(0.15);
          particleSystem?.setMode('vortex1K');
          particleSystem?.setMorph(0);
        })
        .to(proxy, {
          progress: 1,
          duration: 1.9,
          ease: 'power2.inOut',
          onUpdate: () => particleSystem?.setMorph(proxy.progress)
        });
    }
  };
}
