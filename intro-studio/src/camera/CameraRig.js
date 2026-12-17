import * as THREE from 'three';
import { gsap } from '../utils/motion.js';

export class CameraRig {
  constructor(aspect = 16 / 9) {
    this.camera = new THREE.PerspectiveCamera(45, aspect, 0.1, 100);
    this.basePos = new THREE.Vector3(0, 0, 8.4);
    this.camera.position.copy(this.basePos);
    this.shakeOffset = { x: 0, y: 0, z: 0 };
    this.preset = 'default';
  }

  resize(width, height) {
    this.camera.aspect = Math.max(0.1, width / Math.max(1, height));
    this.camera.updateProjectionMatrix();
  }

  setPreset(preset) {
    this.preset = preset;
    if (preset === 'wide') {
      gsap.to(this.basePos, { x: 0, y: 0, z: 10.6, duration: 0.65, ease: 'power3.out' });
    } else if (preset === 'hero-focus') {
      gsap.to(this.basePos, { x: 0.75, y: 0, z: 7.4, duration: 0.65, ease: 'power3.out' });
    } else {
      gsap.to(this.basePos, { x: 0, y: 0, z: 8.4, duration: 0.65, ease: 'power3.out' });
    }
  }

  shake(intensity = 0.28, duration = 0.48) {
    const tl = gsap.timeline();
    const steps = 8;
    const stepDur = duration / steps;
    for (let i = 0; i < steps; i++) {
      const decay = 1 - i / steps;
      tl.to(this.shakeOffset, {
        x: (Math.random() - 0.5) * intensity * decay,
        y: (Math.random() - 0.5) * intensity * decay,
        z: (Math.random() - 0.5) * intensity * 0.4 * decay,
        duration: stepDur,
        ease: 'power1.out'
      });
    }
    tl.to(this.shakeOffset, { x: 0, y: 0, z: 0, duration: 0.12 });
    return tl;
  }

  update(pointerX = 0, pointerY = 0) {
    this.camera.position.set(
      this.basePos.x + this.shakeOffset.x + pointerX * 0.18,
      this.basePos.y + this.shakeOffset.y - pointerY * 0.12,
      this.basePos.z + this.shakeOffset.z
    );
    this.camera.lookAt(this.basePos.x * 0.35, 0, 0);
  }

  reset() {
    this.setPreset('default');
    this.shakeOffset = { x: 0, y: 0, z: 0 };
  }
}
