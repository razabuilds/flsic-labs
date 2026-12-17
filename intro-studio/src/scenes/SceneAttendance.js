import { VIDEO_SEGMENTS } from '../config/videoSegments.js';

export function createSceneAttendance() {
  return {
    id: 'SceneAttendance',
    shortLabel: '01 Attendance (Video)',
    buildTimeline(tl, ctx) {
      const { start, end } = VIDEO_SEGMENTS.attendance;
      const continuousEnd = VIDEO_SEGMENTS.principal.end;
      const dur = end - start;
      tl.set(ctx.webglCanvas, { opacity: 0.25 })
        .call(() => {
          const forceSeek = ctx.consumeForceSeek?.();
          ctx.particleSystem?.setMode('ambient');
          ctx.videoLayer?.playSegment(start, continuousEnd, { forceSeek });
        })
        .to({}, { duration: dur });
    }
  };
}
