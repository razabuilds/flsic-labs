import { VIDEO_SEGMENTS } from '../config/videoSegments.js';

export function createScenePrincipal() {
  return {
    id: 'ScenePrincipal',
    shortLabel: '03 Principal (Video)',
    buildTimeline(tl, ctx) {
      const { start, end } = VIDEO_SEGMENTS.principal;
      const dur = end - start;
      tl.set(ctx.webglCanvas, { opacity: 0.25 })
        .call(() => {
          const forceSeek = ctx.consumeForceSeek?.();
          ctx.particleSystem?.setMode('ambient');
          ctx.videoLayer?.playSegment(start, end, { forceSeek });
        })
        .to({}, { duration: Math.max(0.1, dur - 0.3) })
        .call(() => ctx.videoLayer?.hide(0.3))
        .to({}, { duration: 0.3 });
    }
  };
}
