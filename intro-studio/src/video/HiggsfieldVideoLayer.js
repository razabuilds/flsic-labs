import { gsap } from '../utils/motion.js';

export class HiggsfieldVideoLayer {
  constructor(videoEl) {
    this.video = videoEl;
    this._endTime = null;
    this._onSegmentEnd = null;
    this._rafId = null;
    this._pausedByUser = false;
  }

  get muted() {
    return this.video ? this.video.muted : true;
  }

  setMuted(muted) {
    if (this.video) this.video.muted = Boolean(muted);
  }

  show(duration = 0.22) {
    if (!this.video) return;
    gsap.killTweensOf(this.video);
    gsap.to(this.video, { opacity: 1, duration, ease: 'power2.out' });
  }

  hide(duration = 0.26) {
    if (!this.video) return;
    gsap.killTweensOf(this.video);
    gsap.to(this.video, { opacity: 0, duration, ease: 'power2.in' });
  }

  preseek(timeSec) {
    if (!this.video) return;
    try {
      this.video.pause();
      if (Math.abs(this.video.currentTime - timeSec) > 0.05) {
        this.video.currentTime = timeSec;
      }
    } catch {
      // Ignore seek before metadata ready
    }
  }

  /**
   * Plays a continuous video range without pausing/re-seeking between adjacent scenes
   * unless `forceSeek` is true (e.g., manual HUD scene jump or restart).
   */
  playSegment(startTime, endTime, { forceSeek = false, onEnd = null } = {}) {
    if (!this.video) {
      onEnd?.();
      return;
    }

    const alreadyPlayingInRange =
      !forceSeek &&
      !this.video.paused &&
      this.video.currentTime >= startTime - 0.35 &&
      this.video.currentTime < endTime;

    this._endTime = endTime;
    this._onSegmentEnd = onEnd;
    this._pausedByUser = false;

    if (alreadyPlayingInRange) {
      this.show(0.15);
      return;
    }

    this.stopMonitor();
    this._endTime = endTime;
    this._onSegmentEnd = onEnd;

    try {
      if (forceSeek || Math.abs(this.video.currentTime - startTime) > 0.08) {
        this.video.currentTime = startTime;
      }
    } catch {
      // Ignore if metadata not loaded yet
    }

    this.show(0.2);
    const playPromise = this.video.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {
        this.video.muted = true;
        this.video.play().catch(() => {});
      });
    }

    const monitor = () => {
      if (!this.video || this._endTime === null) return;
      if (!this._pausedByUser && this.video.currentTime >= this._endTime) {
        const cb = this._onSegmentEnd;
        this.stopMonitor();
        this.video.pause();
        cb?.();
        return;
      }
      this._rafId = requestAnimationFrame(monitor);
    };
    this._rafId = requestAnimationFrame(monitor);
  }

  pause() {
    this._pausedByUser = true;
    this.video?.pause();
  }

  resume() {
    this._pausedByUser = false;
    if (this.video && this._endTime !== null) {
      this.video.play().catch(() => {});
    }
  }

  stopMonitor() {
    if (this._rafId) {
      cancelAnimationFrame(this._rafId);
      this._rafId = null;
    }
    this._endTime = null;
    this._onSegmentEnd = null;
  }

  dispose() {
    this.stopMonitor();
    this.video?.pause();
  }
}
