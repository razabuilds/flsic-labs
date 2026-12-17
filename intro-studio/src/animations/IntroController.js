import { gsap, registerGsapPlugins, prefersReducedMotion } from '../utils/motion.js';

export class IntroController {
  constructor({ scenes, context, onSceneChange, onComplete }) {
    registerGsapPlugins();
    this.scenes = scenes;
    this.context = context;
    this.onSceneChange = onSceneChange;
    this.onComplete = onComplete;
    this.reducedMotion = prefersReducedMotion();
    this.timeline = null;
    this.activeSceneId = null;
    this.context.consumeForceSeek = () => {
      const val = Boolean(this._forceNextSeek);
      this._forceNextSeek = false;
      return val;
    };
  }

  init() {
    this.disposeTimeline();
    this.scenes.forEach((s) => s.mount?.(this.context));

    this.timeline = gsap.timeline({
      paused: true,
      defaults: { ease: 'power3.out' },
      onComplete: () => this.onComplete?.()
    });

    this.scenes.forEach((scene) => {
      this.timeline.addLabel(scene.id);
      this.timeline.call(() => {
        this.activeSceneId = scene.id;
        this.onSceneChange?.(scene);
      });
      scene.buildTimeline(this.timeline, this.context);
    });

    if (this.reducedMotion) {
      this.timeline.progress(1);
    }
  }

  play() {
    this.context.videoLayer?.resume();
    this.timeline?.play();
  }

  pause() {
    this.context.videoLayer?.pause();
    this.timeline?.pause();
  }

  restart() {
    this._forceNextSeek = true;
    this.context.videoLayer?.stopMonitor();
    if (this.context.liveSiteStage) {
      this.context.liveSiteStage.style.opacity = '0';
      this.context.liveSiteStage.style.pointerEvents = 'none';
    }
    this.context.particleSystem?.setMode('ambient');
    this.context.particleSystem?.setMorph(0);
    this.timeline?.restart();
  }

  seekScene(sceneId) {
    if (!this.timeline) return;
    this._forceNextSeek = true;
    this.context.videoLayer?.stopMonitor();
    if (sceneId !== 'SceneHeroTransition' && this.context.liveSiteStage) {
      this.context.liveSiteStage.style.opacity = '0';
      this.context.liveSiteStage.style.pointerEvents = 'none';
    }
    this.timeline.seek(sceneId);
    this.timeline.play();
  }

  disposeTimeline() {
    this.timeline?.kill();
    this.timeline = null;
  }

  destroy() {
    this.disposeTimeline();
    this.scenes.forEach((s) => s.dispose?.(this.context));
  }
}
