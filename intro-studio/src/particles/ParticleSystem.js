import * as THREE from 'three';
import { CameraRig } from '../camera/CameraRig.js';

// Exact klass-bg.js dark palette
const KLASS_DARK_COLORS = [
  new THREE.Color('#1155CC'),
  new THREE.Color('#1E6FFB'),
  new THREE.Color('#38BDF8'),
  new THREE.Color('#F8FAFC'),
  new THREE.Color('#34D399')
];

const QUALITY_COUNTS = {
  low: 1200,
  balanced: 2200,
  high: 3400
};

const VERTEX_SHADER = /* glsl */ `
  attribute float aSize;
  attribute float aAlpha;
  attribute float aPhase;
  varying vec3 vColor;
  varying float vAlpha;
  uniform float uPixelRatio;
  uniform float uTime;

  void main() {
    vColor = color;
    float shimmer = 0.85 + 0.15 * sin(uTime * 2.2 + aPhase);
    vAlpha = aAlpha * shimmer;
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = clamp(aSize * uPixelRatio * (8.5 / max(1.0, -mvPosition.z)), 1.2, 26.0);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec2 uv = gl_PointCoord - vec2(0.5);
    float d = length(uv);
    if (d > 0.5) discard;
    float core = smoothstep(0.5, 0.08, d);
    float glow = smoothstep(0.5, 0.0, d) * 0.45;
    gl_FragColor = vec4(vColor, (core + glow) * vAlpha);
  }
`;

export class ParticleSystem {
  constructor(canvas, options = {}) {
    this.canvas = canvas;
    this.reducedMotion = Boolean(options.reducedMotion);
    this.quality = options.quality || (window.innerWidth < 640 ? 'low' : 'high');
    this.count = QUALITY_COUNTS[this.quality] || 2200;

    // Mode: 'ambient' (Scenes 01-04) | 'explode' (Scene 05 impact) | 'vortex1K' (Scenes 06-07)
    this.mode = 'ambient';
    this.morphProgress = 0; // 0 = center scatter/logo, 1 = assembled 1K right-side vortex
    this.pointer = { x: 0, y: 0 };

    this.scene = new THREE.Scene();
    this.cameraRig = new CameraRig(canvas.clientWidth / Math.max(1, canvas.clientHeight));

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance'
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(canvas.clientWidth || window.innerWidth, canvas.clientHeight || window.innerHeight, false);

    this.geometry = null;
    this.points = null;
    this.material = new THREE.ShaderMaterial({
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
        uTime: { value: 0 }
      }
    });

    this._buildParticleBuffers();

    this._rafId = null;
    this._lastTime = performance.now();
    this._onResize = () => this.resize();
    this._onVisibility = () => {
      if (document.hidden) this.stop();
      else this.start();
    };
    this._onPointerMove = (e) => {
      this.pointer.x = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      this.pointer.y = (e.clientY / Math.max(1, window.innerHeight)) * 2 - 1;
    };

    window.addEventListener('resize', this._onResize, { passive: true });
    document.addEventListener('visibilitychange', this._onVisibility);
    window.addEventListener('pointermove', this._onPointerMove, { passive: true });
  }

  _sample1KAndVortex(count) {
    const off = document.createElement('canvas');
    off.width = 320;
    off.height = 200;
    const octx = off.getContext('2d');
    octx.fillStyle = '#fff';
    octx.font = '900 132px system-ui, -apple-system, sans-serif';
    octx.textAlign = 'center';
    octx.textBaseline = 'middle';
    octx.fillText('1K', 160, 105);

    const img = octx.getImageData(0, 0, 320, 200).data;
    const solid = [];
    for (let y = 0; y < 200; y += 2) {
      for (let x = 0; x < 320; x += 2) {
        if (img[(y * 320 + x) * 4 + 3] > 128) {
          solid.push({ x: (x - 160) * 1.45, y: -(y - 100) * 1.45 });
        }
      }
    }

    // Map klass-bg.js px units (~ -250..250) to Three.js world units & shift to right-side focal (72% X)
    const WORLD_SCALE = 0.0086;
    const isDesktop = window.innerWidth >= 960;
    const centerOffsetX = isDesktop ? 2.05 : 0;
    const centerOffsetY = isDesktop ? -0.05 : -0.35;

    const logoShare = Math.floor(count * 0.52);
    const contourShare = Math.floor(count * 0.92);

    const target1K = new Float32Array(count * 3);
    const roles = new Uint8Array(count);

    for (let i = 0; i < count; i++) {
      const i3 = i * 3;
      if (i < logoShare && solid.length) {
        const p = solid[Math.floor(Math.random() * solid.length)];
        target1K[i3] = (p.x + (Math.random() - 0.5) * 2.5) * WORLD_SCALE + centerOffsetX;
        target1K[i3 + 1] = (p.y + (Math.random() - 0.5) * 2.5) * WORLD_SCALE + centerOffsetY;
        target1K[i3 + 2] = (Math.random() - 0.5) * 36 * WORLD_SCALE;
        roles[i] = 0;
      } else if (i < contourShare) {
        const ring = (i % 8) + 1;
        const angle = (i * 2.39996) % (Math.PI * 2);
        const radius = 152 + ring * 26 + Math.sin(angle * 3 + ring * 0.9) * 22 + Math.cos(angle * 5 - ring) * 9;
        target1K[i3] = Math.cos(angle) * radius * WORLD_SCALE + centerOffsetX;
        target1K[i3 + 1] = Math.sin(angle) * radius * 0.72 * WORLD_SCALE + centerOffsetY;
        target1K[i3 + 2] = Math.sin(angle * 2 + ring * 0.8) * 44 * WORLD_SCALE;
        roles[i] = 1;
      } else {
        target1K[i3] = (Math.random() - 0.5) * 14.0;
        target1K[i3 + 1] = (Math.random() - 0.5) * 8.0;
        target1K[i3 + 2] = (Math.random() - 0.5) * 3.5;
        roles[i] = 2;
      }
    }
    return { target1K, roles };
  }

  _buildParticleBuffers() {
    if (this.geometry) this.geometry.dispose();
    if (this.points) this.scene.remove(this.points);

    this.geometry = new THREE.BufferGeometry();
    const { target1K, roles } = this._sample1KAndVortex(this.count);
    this.target1K = target1K;
    this.roles = roles;

    this.positions = new Float32Array(this.count * 3);
    this.ambientPos = new Float32Array(this.count * 3);
    this.logoOrigins = new Float32Array(this.count * 3);
    this.velocities = new Float32Array(this.count * 3);
    this.colors = new Float32Array(this.count * 3);
    this.sizes = new Float32Array(this.count);
    this.alphas = new Float32Array(this.count);
    this.phases = new Float32Array(this.count);

    for (let i = 0; i < this.count; i++) {
      const i3 = i * 3;
      const ax = (Math.random() - 0.5) * 13.5;
      const ay = (Math.random() - 0.5) * 7.8;
      const az = (Math.random() - 0.5) * 3.2;

      this.ambientPos[i3] = ax;
      this.ambientPos[i3 + 1] = ay;
      this.ambientPos[i3 + 2] = az;
      this.positions[i3] = ax;
      this.positions[i3 + 1] = ay;
      this.positions[i3 + 2] = az;

      // Center logo bounds (~ -1.5..1.5 X, -0.45..0.45 Y) for hammer impact burst
      this.logoOrigins[i3] = (Math.random() - 0.5) * 2.6;
      this.logoOrigins[i3 + 1] = (Math.random() - 0.5) * 0.85;
      this.logoOrigins[i3 + 2] = (Math.random() - 0.5) * 0.3;

      const angle = Math.atan2(this.logoOrigins[i3 + 1], this.logoOrigins[i3]) + (Math.random() - 0.5) * 0.7;
      const speed = 1.6 + Math.random() * 4.4;
      this.velocities[i3] = Math.cos(angle) * speed;
      this.velocities[i3 + 1] = Math.sin(angle) * speed;
      this.velocities[i3 + 2] = (Math.random() - 0.5) * 3.0;

      const w = Math.random();
      const cIdx = w > 0.94 ? 4 : w > 0.78 ? 3 : w > 0.5 ? 2 : w > 0.25 ? 1 : 0;
      const col = KLASS_DARK_COLORS[cIdx];
      this.colors[i3] = col.r;
      this.colors[i3 + 1] = col.g;
      this.colors[i3 + 2] = col.b;

      const ws = Math.random();
      this.sizes[i] = ws < 0.72 ? 0.55 + Math.random() * 0.5 : ws < 0.94 ? 1.05 + Math.random() * 0.55 : 1.7 + Math.random() * 0.6;
      this.alphas[i] = roles[i] === 2 ? 0.28 : 0.88;
      this.phases[i] = Math.random() * Math.PI * 2;
    }

    this.geometry.setAttribute('position', new THREE.BufferAttribute(this.positions, 3));
    this.geometry.setAttribute('color', new THREE.BufferAttribute(this.colors, 3));
    this.geometry.setAttribute('aSize', new THREE.BufferAttribute(this.sizes, 1));
    this.geometry.setAttribute('aAlpha', new THREE.BufferAttribute(this.alphas, 1));
    this.geometry.setAttribute('aPhase', new THREE.BufferAttribute(this.phases, 1));

    this.points = new THREE.Points(this.geometry, this.material);
    this.scene.add(this.points);
  }

  setQuality(quality) {
    if (!QUALITY_COUNTS[quality] || quality === this.quality) return;
    this.quality = quality;
    this.count = QUALITY_COUNTS[quality];
    this._buildParticleBuffers();
  }

  setMode(mode) {
    this.mode = mode;
  }

  triggerImpactBurst() {
    this.mode = 'explode';
    const posAttr = this.geometry.getAttribute('position');
    const arr = posAttr.array;
    for (let i = 0; i < this.count; i++) {
      const i3 = i * 3;
      arr[i3] = this.logoOrigins[i3];
      arr[i3 + 1] = this.logoOrigins[i3 + 1];
      arr[i3 + 2] = this.logoOrigins[i3 + 2];
    }
    posAttr.needsUpdate = true;
  }

  setMorph(progress) {
    this.morphProgress = Math.max(0, Math.min(1, progress));
  }

  resize() {
    const w = this.canvas.clientWidth || window.innerWidth;
    const h = this.canvas.clientHeight || window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(w, h, false);
    this.material.uniforms.uPixelRatio.value = dpr;
    this.cameraRig.resize(w, h);
  }

  start() {
    if (this._rafId) return;
    this._lastTime = performance.now();
    const tick = (now) => {
      this._rafId = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - this._lastTime) * 0.001);
      this._lastTime = now;
      const t = now * 0.001;
      this.material.uniforms.uTime.value = t;

      const posAttr = this.geometry.getAttribute('position');
      const alphaAttr = this.geometry.getAttribute('aAlpha');
      const arr = posAttr.array;
      const aArr = alphaAttr.array;

      for (let i = 0; i < this.count; i++) {
        const i3 = i * 3;
        const phase = this.phases[i];

        if (this.mode === 'ambient') {
          const ax = this.ambientPos[i3] + Math.sin(t * 0.4 + phase) * 0.14;
          const ay = this.ambientPos[i3 + 1] + Math.cos(t * 0.35 + phase) * 0.12;
          const az = this.ambientPos[i3 + 2];
          arr[i3] += (ax - arr[i3]) * 0.08;
          arr[i3 + 1] += (ay - arr[i3 + 1]) * 0.08;
          arr[i3 + 2] += (az - arr[i3 + 2]) * 0.08;
          aArr[i] += (0.24 - aArr[i]) * 0.08;
        } else if (this.mode === 'explode') {
          arr[i3] += this.velocities[i3] * dt * (1.2 - this.morphProgress * 0.6);
          arr[i3 + 1] += this.velocities[i3 + 1] * dt * (1.2 - this.morphProgress * 0.6);
          arr[i3 + 2] += this.velocities[i3 + 2] * dt;
          aArr[i] += ((this.roles[i] === 2 ? 0.3 : 0.92) - aArr[i]) * 0.12;
        } else {
          // vortex1K: converge cleanly into right-side 1K Topographic Vortex
          const wave = this.reducedMotion ? 0 : Math.sin(t * 1.1 + phase) * (this.roles[i] === 0 ? 0.015 : 0.055);
          const tx = this.target1K[i3] + wave;
          const ty = this.target1K[i3 + 1] + wave * 0.7;
          const tz = this.target1K[i3 + 2];
          const ease = 0.065 + this.morphProgress * 0.045;
          arr[i3] += (tx - arr[i3]) * ease;
          arr[i3 + 1] += (ty - arr[i3 + 1]) * ease;
          arr[i3 + 2] += (tz - arr[i3 + 2]) * ease;
          aArr[i] += ((this.roles[i] === 2 ? 0.28 : 0.92) - aArr[i]) * 0.1;
        }
      }

      posAttr.needsUpdate = true;
      alphaAttr.needsUpdate = true;

      if (!this.reducedMotion && this.mode === 'vortex1K') {
        this.points.rotation.y = Math.sin(t * 0.35) * 0.08 + this.pointer.x * 0.06;
        this.points.rotation.x = -this.pointer.y * 0.04;
      } else {
        this.points.rotation.y *= 0.92;
        this.points.rotation.x *= 0.92;
      }

      this.cameraRig.update(this.pointer.x, this.pointer.y);
      this.renderer.render(this.scene, this.cameraRig.camera);
    };
    this._rafId = requestAnimationFrame(tick);
  }

  stop() {
    if (this._rafId) {
      cancelAnimationFrame(this._rafId);
      this._rafId = null;
    }
  }

  dispose() {
    this.stop();
    window.removeEventListener('resize', this._onResize);
    document.removeEventListener('visibilitychange', this._onVisibility);
    window.removeEventListener('pointermove', this._onPointerMove);
    this.geometry?.dispose();
    this.material.dispose();
    this.renderer.dispose();
  }
}
