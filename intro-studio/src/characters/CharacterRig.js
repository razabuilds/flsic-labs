import { Rive } from '@rive-app/canvas';

/**
 * CharacterRig — Reusable Rive / SVG character animation wrapper.
 * Loads a .riv file via @rive-app/canvas when src is provided, or renders a
 * clean placeholder rig until custom Rive character assets are dropped in.
 */
export class CharacterRig {
  constructor({ canvas, src = null, stateMachines = 'State Machine 1', onLoad = null }) {
    this.canvas = canvas;
    this.src = src;
    this.stateMachines = stateMachines;
    this.onLoad = onLoad;
    this.riveInstance = null;
    this.runtimeLoaded = typeof Rive === 'function';
  }

  mount() {
    if (!this.src || !this.canvas || !this.runtimeLoaded) return false;
    this.riveInstance = new Rive({
      src: this.src,
      canvas: this.canvas,
      autoplay: true,
      stateMachines: this.stateMachines,
      onLoad: () => {
        this.riveInstance?.resizeDrawingSurfaceToCanvas();
        this.onLoad?.(this.riveInstance);
      }
    });
    return true;
  }

  play() {
    this.riveInstance?.play();
  }

  pause() {
    this.riveInstance?.pause();
  }

  dispose() {
    this.riveInstance?.cleanup();
    this.riveInstance = null;
  }
}
