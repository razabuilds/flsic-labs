/**
 * 1klass Interactive 3D Particle & Scroll Background
 * Zero-dependency Global Script (window.KlassBackground)
 *
 * One continuous particle system driving:
 *   Stage 0: #hero             -> 1K Topographic Vortex (right)
 *   Stage 1: #dashboard        -> Scattered 3D bubble field
 *   Stage 2: #story-platform   -> 01 The Platform (3 isometric planes + spine + orbit rings, left)
 *   Stage 3: #story-advantage  -> 02 The Advantage (5 ascending 3D columns + luminous stream + orb, right)
 *   Stage 4: #story-connection -> 03 The Connection (interconnected 3D cluster network + pulses, left)
 *   Stage 5: #ecosystem        -> Dispersed 3D bubble field
 * With organic flowing particle-river transitions between every formation.
 */
((global) => {
  'use strict';

  class KlassBackground {
    constructor(options = {}) {
      this.options = {
        container: document.body,
        theme: 'dark', // 'dark' | 'light'
        particleCount: 3400,
        interactionMode: 'repel', // 'repel' | 'vortex' | 'attract' | 'none'
        scrollContainer: window,
        zIndex: 0,
        ...options
      };

      this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      this.canvas = document.createElement('canvas');
      this.canvas.id = 'klass-particle-canvas';
      this.canvas.setAttribute('aria-hidden', 'true');
      this.ctx = this.canvas.getContext('2d', { alpha: false });
      this._setupCanvas();

      this.width = 0;
      this.height = 0;
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.time = 0;
      this.scrollProgress = 0;
      this.stagePos = 0;
      this.smoothStage = 0;

      this.pointer = { x: 0, y: 0, tx: 0, ty: 0, active: false };
      this.ripples = [];
      this.particles = [];
      this.rafId = null;

      this.palettes = {
        dark: {
          bg: '#040914',
          glow: 'rgba(17, 85, 204, 0.16)',
          line: '56, 189, 248',
          colors: ['#1155CC', '#1E6FFB', '#38BDF8', '#F8FAFC', '#34D399']
        },
        light: {
          bg: '#F6F4EF',
          glow: 'rgba(30, 111, 251, 0.10)',
          line: '26, 94, 235',
          colors: ['#1155CC', '#1E6FFB', '#0284C7', '#0F172A', '#059669']
        }
      };

      this._scaleCache = null;
      this._ecoCache = null;
      this._anchors = [];
      this._maxScroll = 1;
      this._refreshLayoutCache();
      this._bindEvents();
      this._resize();
      this._initParticles();
      this._updateScroll();
      this.smoothStage = this.stagePos;
      this.start();
    }

    _setupCanvas() {
      Object.assign(this.canvas.style, {
        position: 'fixed',
        inset: '0',
        width: '100%',
        height: '100%',
        zIndex: String(this.options.zIndex),
        pointerEvents: 'none',
        display: 'block'
      });
      this.options.container.prepend(this.canvas);
    }

    _bindEvents() {
      this._onResize = () => {
        this._resize();
        this._refreshLayoutCache();
        this._updateScroll();
      };
      this._onScroll = () => this._updateScroll();
      this._onPointerMove = (e) => {
        this.pointer.tx = (e.clientX / Math.max(1, this.width)) * 2 - 1;
        this.pointer.ty = (e.clientY / Math.max(1, this.height)) * 2 - 1;
        this.pointer.active = true;
      };
      this._onPointerDown = (e) => {
        if (this.options.interactionMode === 'none' || this.reducedMotion) return;
        this.triggerRipple(e.clientX, e.clientY);
      };

      window.addEventListener('resize', this._onResize, { passive: true });
      window.addEventListener('scroll', this._onScroll, { passive: true });
      window.addEventListener('pointermove', this._onPointerMove, { passive: true });
      window.addEventListener('pointerdown', this._onPointerDown, { passive: true });
      if ('ResizeObserver' in window && document.body) {
        this._bodyObserver = new ResizeObserver(() => {
          this._refreshLayoutCache();
          this._updateScroll();
        });
        this._bodyObserver.observe(document.body);
      }
    }

    _refreshLayoutCache() {
      const sy = window.scrollY;
      const doc = document.documentElement;
      this._maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight);

      const preIds = ['hero', 'dashboard', 'story-platform', 'story-advantage', 'story-connection'];
      const anchors = [];
      for (let i = 0; i < preIds.length; i++) {
        const el = document.getElementById(preIds[i]);
        if (el) {
          const r = el.getBoundingClientRect();
          anchors.push(r.top + sy + r.height * 0.5);
        }
      }
      const modStack = document.getElementById('modulesShowcase');
      if (modStack) {
        const sr = modStack.getBoundingClientRect();
        let acc = sr.top + sy;
        const panels = modStack.querySelectorAll('.module-panel');
        for (let m = 0; m < panels.length; m++) {
          const ph = panels[m].offsetHeight || (sr.height / 5);
          const mb = parseFloat(window.getComputedStyle(panels[m]).marginBottom) || 0;
          anchors.push(acc + ph * 0.5);
          acc += ph + mb;
        }
      }
      const scaleEl = document.getElementById('scale');
      if (scaleEl) {
        const scr = scaleEl.getBoundingClientRect();
        anchors.push(scr.top + sy + Math.min(scr.height * 0.25, window.innerHeight * 0.5));
        this._scaleCache = { top: scr.top + sy, bottom: scr.bottom + sy, height: scr.height };
      } else {
        this._scaleCache = null;
      }
      const eco = document.getElementById('ecosystem');
      if (eco) {
        const er = eco.getBoundingClientRect();
        anchors.push(er.top + sy + er.height * 0.5);
        this._ecoCache = { top: er.top + sy, bottom: er.bottom + sy, height: er.height };
      } else {
        this._ecoCache = null;
      }
      this._anchors = anchors;
    }

    _resize() {
      this.width = window.innerWidth;
      this.height = window.innerHeight;
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = Math.round(this.width * this.dpr);
      this.canvas.height = Math.round(this.height * this.dpr);
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    }

    _updateScroll() {
      const sy = window.scrollY;
      this.scrollProgress = Math.min(1, Math.max(0, sy / this._maxScroll));

      const anchors = this._anchors;
      if (anchors && anchors.length >= 2) {
        const viewCenter = sy + window.innerHeight * 0.5;
        if (viewCenter <= anchors[0]) {
          this.stagePos = 0;
        } else if (viewCenter >= anchors[anchors.length - 1]) {
          this.stagePos = anchors.length - 1;
        } else {
          for (let i = 0; i < anchors.length - 1; i++) {
            if (viewCenter >= anchors[i] && viewCenter <= anchors[i + 1]) {
              const span = Math.max(1, anchors[i + 1] - anchors[i]);
              this.stagePos = i + (viewCenter - anchors[i]) / span;
              break;
            }
          }
        }
      } else {
        this.stagePos = this.scrollProgress * 11;
      }
    }

    _sampleLogoPoints(count) {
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
            solid.push({ x: (x - 160) * 1.45, y: (y - 100) * 1.45 });
          }
        }
      }

      const pts = [];
      const logoShare = Math.floor(count * 0.52);
      const contourShare = Math.floor(count * 0.92);
      for (let i = 0; i < count; i++) {
        if (i < logoShare && solid.length) {
          const p = solid[Math.floor(Math.random() * solid.length)];
          pts.push({
            x: p.x + (Math.random() - 0.5) * 2.5,
            y: p.y + (Math.random() - 0.5) * 2.5,
            z: (Math.random() - 0.5) * 36,
            role: 0
          });
        } else if (i < contourShare) {
          const ring = (i % 8) + 1;
          const angle = (i * 2.39996) % (Math.PI * 2);
          const radius = 152 + ring * 26 + Math.sin(angle * 3 + ring * 0.9) * 22 + Math.cos(angle * 5 - ring) * 9;
          pts.push({
            x: Math.cos(angle) * radius,
            y: Math.sin(angle) * radius * 0.72,
            z: Math.sin(angle * 2 + ring * 0.8) * 44,
            role: 1
          });
        } else {
          pts.push({
            x: (Math.random() - 0.5) * 1850,
            y: (Math.random() - 0.5) * 1050,
            z: (Math.random() - 0.5) * 520,
            role: 2
          });
        }
      }
      return pts;
    }

    // State 2: 01 — THE PLATFORM (3 crisp isometric rectangular layers + corner/spine connections + subtle orbit)
    _buildPlatformTargets(count) {
      const pts = [];
      const planeYs = [-92, 0, 92];
      const halfW = 128;
      const halfD = 98;
      const corners = [
        { x: -halfW, z: -halfD },
        { x: halfW, z: -halfD },
        { x: halfW, z: halfD },
        { x: -halfW, z: halfD }
      ];
      this.platformMeta = { planeYs, corners };

      const edgeCount = Math.floor(count * 0.50);
      const gridCount = Math.floor(count * 0.18);
      const connCount = Math.floor(count * 0.08);
      const orbitCount = Math.floor(count * 0.08);

      // 1. Crisp evenly-spaced rectangular outlines (50%)
      for (let i = 0; i < edgeCount; i++) {
        const layer = i % 3;
        const edge = Math.floor(i / 3) % 4;
        const perEdge = Math.max(1, Math.floor(edgeCount / 12));
        const t = (Math.floor(i / 12) % perEdge) / perEdge;
        const a = corners[edge];
        const b = corners[(edge + 1) % 4];
        pts.push({
          x: a.x + (b.x - a.x) * t,
          y: planeYs[layer],
          z: a.z + (b.z - a.z) * t,
          ambient: false
        });
      }

      // 2. Structured interior lattice lines inside each layer (18%)
      for (let i = 0; i < gridCount; i++) {
        const layer = i % 3;
        const lineIdx = Math.floor(i / 3) % 6;
        const t = ((Math.floor(i / 18) % 24) / 23) * 2 - 1;
        if (lineIdx < 3) {
          const z = ((lineIdx - 1) * 0.5) * halfD;
          pts.push({ x: t * halfW * 0.92, y: planeYs[layer], z, ambient: false });
        } else {
          const x = ((lineIdx - 4) * 0.5) * halfW;
          pts.push({ x, y: planeYs[layer], z: t * halfD * 0.92, ambient: false });
        }
      }

      // 3. Four vertical corner connectors + central spine (8%)
      for (let i = 0; i < connCount; i++) {
        const col = i % 5;
        const t = (Math.floor(i / 5) % 40) / 39;
        const y = -92 + t * 184;
        if (col < 4) {
          pts.push({ x: corners[col].x, y, z: corners[col].z, ambient: false });
        } else {
          pts.push({ x: 0, y: -120 + t * 240, z: 0, ambient: false });
        }
      }

      // 4. Subtle orbital ring + outer ambient particles (24%)
      for (let i = pts.length; i < count; i++) {
        if (i < edgeCount + gridCount + connCount + orbitCount) {
          const idx = i - (edgeCount + gridCount + connCount);
          const a = (idx / Math.max(1, orbitCount)) * Math.PI * 2;
          pts.push({
            x: Math.cos(a) * 212,
            y: Math.sin(a * 2) * 14,
            z: Math.sin(a) * 176,
            ambient: true
          });
        } else {
          pts.push({
            x: (Math.random() - 0.5) * 620,
            y: (Math.random() - 0.5) * 420,
            z: (Math.random() - 0.5) * 340,
            ambient: true
          });
        }
      }
      return pts;
    }

    // State 3: 02 — THE ADVANTAGE (5 sharply separated ascending 3D columns + clean ascending trajectory)
    _buildAdvantageTargets(count) {
      const pts = [];
      const barConfigs = [
        { x: -180, h: 52 },
        { x: -90, h: 92 },
        { x: 0, h: 134 },
        { x: 90, h: 178 },
        { x: 180, h: 224 }
      ];
      const halfW = 17;
      const baseY = 118;

      // Sweeps cleanly below the front base and arcs above the peaks to the upper-right focal orb
      const streamPoints = Array.from({ length: 140 }, (_, idx) => {
        const u = idx / 139;
        return {
          x: -228 + u * 452,
          y: 138 - Math.pow(u, 1.55) * 288 + Math.sin(u * Math.PI) * 22,
          z: 74 - u * 44
        };
      });
      this.advantageMeta = { barConfigs, halfW, baseY, streamPoints };

      const barsCount = Math.floor(count * 0.64);
      const streamCount = Math.floor(count * 0.09);
      const orbCount = Math.floor(count * 0.04);

      // 1. Crisp 12-edge 3D wireframe + top cap for each of the 5 columns (64%)
      for (let i = 0; i < barsCount; i++) {
        const bIdx = i % 5;
        const bar = barConfigs[bIdx];
        const topY = baseY - bar.h;
        const seg = Math.floor(i / 5) % 12;
        const step = (Math.floor(i / 60) % 28) / 27;
        let px = bar.x, py = topY, pz = 0;

        if (seg < 4) {
          px = bar.x + (seg === 1 || seg === 2 ? halfW : -halfW);
          pz = seg >= 2 ? halfW : -halfW;
          py = topY + step * bar.h;
        } else if (seg < 8) {
          const e = seg - 4;
          const xs = [-halfW, halfW, halfW, -halfW];
          const zs = [-halfW, -halfW, halfW, halfW];
          px = bar.x + xs[e] + (xs[(e + 1) % 4] - xs[e]) * step;
          pz = zs[e] + (zs[(e + 1) % 4] - zs[e]) * step;
          py = topY;
        } else {
          const e = seg - 8;
          const xs = [-halfW, halfW, halfW, -halfW];
          const zs = [-halfW, -halfW, halfW, halfW];
          px = bar.x + xs[e] + (xs[(e + 1) % 4] - xs[e]) * step;
          pz = zs[e] + (zs[(e + 1) % 4] - zs[e]) * step;
          py = baseY;
        }
        pts.push({ x: px, y: py, z: pz, ambient: false });
      }

      // 2. Light luminous ascending trajectory curve (9%)
      for (let i = 0; i < streamCount; i++) {
        const u = i / Math.max(1, streamCount - 1);
        const idx = Math.min(streamPoints.length - 1, Math.floor(u * (streamPoints.length - 1)));
        const sp = streamPoints[idx];
        pts.push({
          x: sp.x + (Math.random() - 0.5) * 3,
          y: sp.y + (Math.random() - 0.5) * 3,
          z: sp.z + (Math.random() - 0.5) * 3,
          ambient: false
        });
      }

      // 3. Peak focal orb (4%)
      const peak = streamPoints[streamPoints.length - 1];
      for (let i = 0; i < orbCount; i++) {
        const phi = Math.acos(1 - (2 * (i + 0.5)) / Math.max(1, orbCount));
        const theta = Math.PI * (1 + Math.sqrt(5)) * i;
        const r = 12;
        pts.push({
          x: peak.x + Math.sin(phi) * Math.cos(theta) * r,
          y: peak.y + Math.sin(phi) * Math.sin(theta) * r,
          z: peak.z + Math.cos(phi) * r,
          ambient: false
        });
      }

      // 4. Ambient particles outside formation (23%)
      for (let i = pts.length; i < count; i++) {
        pts.push({
          x: (Math.random() - 0.5) * 640,
          y: (Math.random() - 0.5) * 420,
          z: (Math.random() - 0.5) * 340,
          ambient: true
        });
      }
      return pts;
    }

    // State 4: 03 — THE CONNECTION (1 prominent central hub + 6 well-separated surrounding nodes)
    _buildConnectionTargets(count) {
      const nodes = [
        { x: 0, y: 0, z: 0, r: 36, phase: 0 },
        { x: -176, y: -88, z: 26, r: 18, phase: 0.9 },
        { x: 0, y: -158, z: -22, r: 18, phase: 1.7 },
        { x: 176, y: -88, z: 26, r: 18, phase: 2.4 },
        { x: 176, y: 88, z: -26, r: 18, phase: 3.1 },
        { x: 0, y: 158, z: 22, r: 18, phase: 4.0 },
        { x: -176, y: 88, z: -26, r: 18, phase: 4.9 }
      ];
      const edges = [
        [0, 1], [0, 2], [0, 3], [0, 4], [0, 5], [0, 6],
        [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 1]
      ];
      const pulses = edges.map((edge, idx) => ({
        edge,
        offset: (idx * 0.19) % 1,
        speed: idx < 6 ? 0.34 : 0.22
      }));
      this.connectionMeta = { nodes, edges, pulses };

      const pts = [];
      const hubCount = Math.floor(count * 0.20);
      const outerCount = Math.floor(count * 0.42);
      const pathCount = Math.floor(count * 0.14);

      // 1. Central prominent cluster (20%)
      for (let i = 0; i < hubCount; i++) {
        const phi = Math.acos(1 - (2 * (i + 0.5)) / hubCount);
        const theta = Math.PI * (1 + Math.sqrt(5)) * i;
        const r = nodes[0].r * (i % 4 === 0 ? 0.65 : 1.0);
        pts.push({
          x: Math.sin(phi) * Math.cos(theta) * r,
          y: Math.sin(phi) * Math.sin(theta) * r,
          z: Math.cos(phi) * r,
          ambient: false
        });
      }

      // 2. Six distinct surrounding nodes (42% -> ~7% each)
      for (let i = 0; i < outerCount; i++) {
        const nIdx = 1 + (i % 6);
        const node = nodes[nIdx];
        const k = Math.floor(i / 6);
        const perNode = Math.max(1, Math.floor(outerCount / 6));
        const phi = Math.acos(1 - (2 * ((k % perNode) + 0.5)) / perNode);
        const theta = Math.PI * (1 + Math.sqrt(5)) * k;
        const r = node.r * (k % 5 === 0 ? 0.62 : 1.0);
        pts.push({
          x: node.x + Math.sin(phi) * Math.cos(theta) * r,
          y: node.y + Math.sin(phi) * Math.sin(theta) * r,
          z: node.z + Math.cos(phi) * r,
          ambient: false
        });
      }

      // 3. Particles along connecting paths (14%)
      for (let i = 0; i < pathCount; i++) {
        const [aIdx, bIdx] = edges[i % edges.length];
        const a = nodes[aIdx];
        const b = nodes[bIdx];
        const u = ((Math.floor(i / edges.length) % 24) + 1) / 25;
        pts.push({
          x: a.x + (b.x - a.x) * u,
          y: a.y + (b.y - a.y) * u,
          z: a.z + (b.z - a.z) * u,
          ambient: false
        });
      }

      // 4. Ambient particles outside network (24%)
      for (let i = pts.length; i < count; i++) {
        pts.push({
          x: (Math.random() - 0.5) * 620,
          y: (Math.random() - 0.5) * 420,
          z: (Math.random() - 0.5) * 340,
          ambient: true
        });
      }
      return pts;
    }

    // States 5–9: Five Official 1klass Product Module Logos (sampled directly from exact logo geometry & colors)
    _sampleModuleLogo(kind, count) {
      const off = document.createElement('canvas');
      off.width = 260;
      off.height = 260;
      const octx = off.getContext('2d');
      octx.save();
      octx.translate(130, 130);

      if (kind === 'academics') {
        // White top diamond + Pink, Purple, Pink chevrons
        octx.fillStyle = '#FFF1F5';
        octx.beginPath();
        octx.moveTo(0, -108);
        octx.lineTo(54, -72);
        octx.lineTo(0, -36);
        octx.lineTo(-54, -72);
        octx.closePath();
        octx.fill();

        const chevrons = [
          { dy: -42, w: 68, color: '#FF0055' },
          { dy: -2, w: 84, color: '#8B2FC9' },
          { dy: 38, w: 100, color: '#FF0055' }
        ];
        chevrons.forEach((ch) => {
          octx.fillStyle = ch.color;
          octx.beginPath();
          octx.moveTo(-ch.w, ch.dy);
          octx.lineTo(0, ch.dy + 44);
          octx.lineTo(ch.w, ch.dy);
          octx.lineTo(ch.w, ch.dy + 26);
          octx.lineTo(0, ch.dy + 70);
          octx.lineTo(-ch.w, ch.dy + 26);
          octx.closePath();
          octx.fill();
        });
      } else if (kind === 'finance') {
        // Rounded orange diamond + cream & amber S-curves
        octx.save();
        octx.rotate(Math.PI / 4);
        octx.strokeStyle = '#FF6B00';
        octx.lineWidth = 24;
        octx.beginPath();
        octx.roundRect(-72, -72, 144, 144, 30);
        octx.stroke();
        octx.restore();

        octx.lineCap = 'round';
        octx.strokeStyle = '#FFF3D6';
        octx.lineWidth = 24;
        octx.beginPath();
        octx.moveTo(-42, -4);
        octx.bezierCurveTo(-10, -32, 34, -14, 68, -68);
        octx.stroke();

        octx.strokeStyle = '#FFA800';
        octx.beginPath();
        octx.moveTo(-68, 68);
        octx.bezierCurveTo(-34, 14, 10, 32, 42, 4);
        octx.stroke();
      } else if (kind === 'operations') {
        // Interlocking green arcs & square brackets around white center circle
        octx.fillStyle = '#00E676';
        octx.beginPath();
        octx.arc(0, 0, 96, Math.PI, Math.PI * 1.5);
        octx.arc(0, 0, 56, Math.PI * 1.5, Math.PI, true);
        octx.closePath();
        octx.fill();

        octx.fillStyle = '#00C853';
        octx.beginPath();
        octx.arc(0, 0, 96, 0, Math.PI * 0.5);
        octx.arc(0, 0, 56, Math.PI * 0.5, 0, true);
        octx.closePath();
        octx.fill();

        octx.fillStyle = '#10B981';
        octx.fillRect(0, -82, 82, 28);
        octx.fillRect(54, -82, 28, 82);

        octx.fillStyle = '#00E676';
        octx.fillRect(-82, 54, 82, 28);
        octx.fillRect(-82, 0, 28, 82);

        octx.fillStyle = '#FFFFFF';
        octx.beginPath();
        octx.arc(0, 0, 22, 0, Math.PI * 2);
        octx.fill();
      } else if (kind === 'enrollment') {
        // Cyan '[' bracket + white inner chevron + sky/royal '>>' chevrons
        octx.strokeStyle = '#00D4FF';
        octx.lineWidth = 20;
        octx.lineJoin = 'round';
        octx.beginPath();
        octx.moveTo(-26, -44);
        octx.lineTo(-76, -44);
        octx.lineTo(-76, 44);
        octx.lineTo(-26, 44);
        octx.stroke();

        octx.fillStyle = '#FFFFFF';
        octx.beginPath();
        octx.moveTo(-42, -26);
        octx.lineTo(-16, -26);
        octx.lineTo(4, 0);
        octx.lineTo(-16, 26);
        octx.lineTo(-42, 26);
        octx.lineTo(-22, 0);
        octx.closePath();
        octx.fill();

        octx.fillStyle = '#0EA5E9';
        octx.beginPath();
        octx.moveTo(-12, -88);
        octx.lineTo(18, -88);
        octx.lineTo(58, 0);
        octx.lineTo(18, 88);
        octx.lineTo(-12, 88);
        octx.lineTo(28, 0);
        octx.closePath();
        octx.fill();

        octx.fillStyle = '#1D4ED8';
        octx.beginPath();
        octx.moveTo(36, -88);
        octx.lineTo(66, -88);
        octx.lineTo(106, 0);
        octx.lineTo(66, 88);
        octx.lineTo(36, 88);
        octx.lineTo(76, 0);
        octx.closePath();
        octx.fill();
      } else {
        // People: 3-loop golden-amber trefoil knot + 3 white vertex nodes
        octx.lineCap = 'round';
        octx.lineJoin = 'round';
        octx.lineWidth = 26;

        octx.strokeStyle = '#FFB800';
        octx.beginPath();
        octx.moveTo(-34, 34);
        octx.lineTo(-34, -36);
        octx.arc(0, -36, 34, Math.PI, 0);
        octx.lineTo(34, 34);
        octx.stroke();

        octx.strokeStyle = '#F59E0B';
        octx.beginPath();
        octx.moveTo(-34, -10);
        octx.lineTo(32, 28);
        octx.arc(15, 58, 34, -Math.PI / 3, (2 * Math.PI) / 3);
        octx.lineTo(-50, 20);
        octx.stroke();

        octx.strokeStyle = '#FF6B00';
        octx.beginPath();
        octx.moveTo(34, -10);
        octx.lineTo(-32, 28);
        octx.arc(-15, 58, 34, Math.PI / 3, (4 * Math.PI) / 3);
        octx.lineTo(50, 20);
        octx.stroke();

        octx.fillStyle = '#FFFFFF';
        [[0, -28], [-32, 28], [32, 28]].forEach(([nx, ny]) => {
          octx.beginPath();
          octx.arc(nx, ny, 14, 0, Math.PI * 2);
          octx.fill();
        });
      }

      octx.restore();
      const img = octx.getImageData(0, 0, 260, 260).data;
      const solid = [];
      for (let y = 0; y < 260; y += 3) {
        for (let x = 0; x < 260; x += 3) {
          const offIdx = (y * 260 + x) * 4;
          if (img[offIdx + 3] > 110) {
            solid.push({
              x: (x - 130) * 1.48,
              y: (y - 130) * 1.48,
              r: img[offIdx],
              g: img[offIdx + 1],
              b: img[offIdx + 2]
            });
          }
        }
      }

      const pts = [];
      const logoShare = Math.floor(count * 0.76);
      for (let i = 0; i < count; i++) {
        if (i < logoShare && solid.length) {
          const sp = solid[(i * 7 + Math.floor(Math.random() * 5)) % solid.length];
          pts.push({
            x: sp.x + (Math.random() - 0.5) * 2.2,
            y: sp.y + (Math.random() - 0.5) * 2.2,
            z: (Math.random() - 0.5) * 24,
            rgb: [sp.r, sp.g, sp.b],
            ambient: false
          });
        } else {
          pts.push({
            x: (Math.random() - 0.5) * 720,
            y: (Math.random() - 0.5) * 480,
            z: (Math.random() - 0.5) * 340,
            rgb: null,
            ambient: true
          });
        }
      }
      return pts;
    }

    // State 10: Architectural Dot-Matrix Grid behind #cockpit
    _buildGridTargets(count) {
      const pts = [];
      const cols = 46;
      const rows = 26;
      const gridCount = Math.min(count, cols * rows);
      const spanX = 1480;
      const spanY = 820;

      for (let i = 0; i < count; i++) {
        if (i < gridCount) {
          const c = i % cols;
          const r = Math.floor(i / cols);
          pts.push({
            x: (c / (cols - 1) - 0.5) * spanX,
            y: (r / (rows - 1) - 0.5) * spanY,
            z: 0,
            ambient: false
          });
        } else {
          pts.push({
            x: (Math.random() - 0.5) * 1650,
            y: (Math.random() - 0.5) * 950,
            z: (Math.random() - 0.5) * 420,
            ambient: true
          });
        }
      }
      return pts;
    }

    _initParticles() {
      const count = this.options.particleCount;
      const t0List = this._sampleLogoPoints(count);
      const t2List = this._buildPlatformTargets(count);
      const t3List = this._buildAdvantageTargets(count);
      const t4List = this._buildConnectionTargets(count);
      const t5List = this._sampleModuleLogo('academics', count);
      const t6List = this._sampleModuleLogo('finance', count);
      const t7List = this._sampleModuleLogo('operations', count);
      const t8List = this._sampleModuleLogo('enrollment', count);
      const t9List = this._sampleModuleLogo('people', count);
      const t10List = this._buildGridTargets(count);

      this.moduleStagePalettes = [
        { bg: [18, 5, 18], glow: [255, 0, 85], accent: [255, 0, 85] },    // 5: Academics
        { bg: [20, 9, 3], glow: [255, 107, 0], accent: [255, 107, 0] },   // 6: Finance
        { bg: [3, 20, 10], glow: [0, 230, 118], accent: [0, 230, 118] },  // 7: Operations
        { bg: [3, 13, 28], glow: [0, 212, 255], accent: [0, 212, 255] },  // 8: Enrollment
        { bg: [20, 14, 3], glow: [255, 184, 0], accent: [255, 184, 0] }   // 9: People
      ];

      this.particles = Array.from({ length: count }, (_, i) => {
        const t0 = t0List[i];
        const scatter1 = {
          x: (Math.random() - 0.5) * 1650,
          y: (Math.random() - 0.5) * 950,
          z: (Math.random() - 0.5) * 700
        };
        const scatter10 = {
          x: (Math.random() - 0.5) * 1650,
          y: (Math.random() - 0.5) * 950,
          z: (Math.random() - 0.5) * 700
        };

        const weight = Math.random();
        const colorIdx = weight > 0.94 ? 4 : weight > 0.78 ? 3 : weight > 0.5 ? 2 : weight > 0.25 ? 1 : 0;

        const wSize = Math.random();
        const grainSize = wSize < 0.75
          ? 0.38 + Math.random() * 0.40
          : wSize < 0.95
            ? 0.80 + Math.random() * 0.35
            : 1.20 + Math.random() * 0.28;

        return {
          x: t0.x, y: t0.y, z: t0.z,
          ox: 0, oy: 0, vx: 0, vy: 0,
          role: t0.role,
          stagger: (i / count + Math.random() * 0.22) % 1,
          targets: [t0, scatter1, t2List[i], t3List[i], t4List[i], t5List[i], t6List[i], t7List[i], t8List[i], t9List[i], t10List[i], scatter10],
          size: grainSize,
          colorIdx,
          phase: Math.random() * Math.PI * 2
        };
      });
    }

    _getStageFocal(stageIdx, width, height) {
      const isDesktop = width >= 960;
      const isTablet = width >= 640 && width < 960;
      if (stageIdx === 0) {
        return {
          cx: width * (isDesktop ? 0.72 : isTablet ? 0.64 : 0.5),
          cy: height * (width >= 640 ? 0.52 : 0.62)
        };
      }
      if (stageIdx === 2 || stageIdx === 4) {
        return {
          cx: width * (isDesktop ? 0.28 : 0.5),
          cy: height * (isDesktop ? 0.52 : 0.32)
        };
      }
      if (stageIdx === 3 || (stageIdx >= 5 && stageIdx <= 9)) {
        // Advantage (3) & All 5 Modules (5..9): RIGHT on desktop, TOP on mobile/tablet
        return {
          cx: width * (isDesktop ? 0.72 : 0.5),
          cy: height * (isDesktop ? (stageIdx >= 5 ? 0.55 : 0.52) : 0.35)
        };
      }
      return { cx: width * 0.5, cy: height * 0.5 };
    }

    _project(x, y, z, cosY, sinY, cosX, sinX, fov, cx, cy, fitScale) {
      const x1 = x * cosY - z * sinY;
      const z1 = z * cosY + x * sinY;
      const y2 = y * cosX - z1 * sinX;
      const z2 = z1 * cosX + y * sinX;
      const scale = (fov / Math.max(120, fov + z2)) * fitScale;
      return { sx: cx + x1 * scale, sy: cy + y2 * scale, scale };
    }

    _drawStoryOverlays(ctx, pal, cx, cy, cosY, sinY, cosX, sinX, fov, fitScale) {
      const wPlatform = Math.max(0, 1 - Math.abs(this.smoothStage - 2) * 1.65);
      const wAdvantage = Math.max(0, 1 - Math.abs(this.smoothStage - 3) * 1.65);
      const wConnection = Math.max(0, 1 - Math.abs(this.smoothStage - 4) * 1.65);

      // 01 — Platform rectangular layer outlines + 4 corner vertical connectors + central spine
      if (wPlatform > 0.05 && this.platformMeta) {
        const { planeYs, corners } = this.platformMeta;
        ctx.lineWidth = 1.25;
        ctx.strokeStyle = `rgba(${pal.line}, ${0.34 * wPlatform})`;
        for (let l = 0; l < planeYs.length; l++) {
          ctx.beginPath();
          for (let c = 0; c < corners.length; c++) {
            const p = this._project(corners[c].x, planeYs[l], corners[c].z, cosY, sinY, cosX, sinX, fov, cx, cy, fitScale);
            if (c === 0) ctx.moveTo(p.sx, p.sy);
            else ctx.lineTo(p.sx, p.sy);
          }
          ctx.closePath();
          ctx.stroke();
        }
        ctx.lineWidth = 1;
        ctx.strokeStyle = `rgba(${pal.line}, ${0.22 * wPlatform})`;
        for (let c = 0; c < corners.length; c++) {
          const topC = this._project(corners[c].x, planeYs[0], corners[c].z, cosY, sinY, cosX, sinX, fov, cx, cy, fitScale);
          const botC = this._project(corners[c].x, planeYs[2], corners[c].z, cosY, sinY, cosX, sinX, fov, cx, cy, fitScale);
          ctx.beginPath();
          ctx.moveTo(topC.sx, topC.sy);
          ctx.lineTo(botC.sx, botC.sy);
          ctx.stroke();
        }
        const topP = this._project(0, -120, 0, cosY, sinY, cosX, sinX, fov, cx, cy, fitScale);
        const botP = this._project(0, 120, 0, cosY, sinY, cosX, sinX, fov, cx, cy, fitScale);
        ctx.strokeStyle = `rgba(${pal.line}, ${0.32 * wPlatform})`;
        ctx.beginPath();
        ctx.moveTo(topP.sx, topP.sy);
        ctx.lineTo(botP.sx, botP.sy);
        ctx.stroke();
      }

      // 02 — Advantage column outlines + ascending luminous curve + peak orb glow
      if (wAdvantage > 0.05 && this.advantageMeta) {
        const { barConfigs, halfW, baseY, streamPoints } = this.advantageMeta;
        ctx.lineWidth = 1;
        ctx.strokeStyle = `rgba(${pal.line}, ${0.24 * wAdvantage})`;
        for (let b = 0; b < barConfigs.length; b++) {
          const bar = barConfigs[b];
          const topY = baseY - bar.h;
          const topPts = [
            this._project(bar.x - halfW, topY, -halfW, cosY, sinY, cosX, sinX, fov, cx, cy, fitScale),
            this._project(bar.x + halfW, topY, -halfW, cosY, sinY, cosX, sinX, fov, cx, cy, fitScale),
            this._project(bar.x + halfW, topY, halfW, cosY, sinY, cosX, sinX, fov, cx, cy, fitScale),
            this._project(bar.x - halfW, topY, halfW, cosY, sinY, cosX, sinX, fov, cx, cy, fitScale)
          ];
          const botPts = [
            this._project(bar.x - halfW, baseY, -halfW, cosY, sinY, cosX, sinX, fov, cx, cy, fitScale),
            this._project(bar.x + halfW, baseY, -halfW, cosY, sinY, cosX, sinX, fov, cx, cy, fitScale),
            this._project(bar.x + halfW, baseY, halfW, cosY, sinY, cosX, sinX, fov, cx, cy, fitScale),
            this._project(bar.x - halfW, baseY, halfW, cosY, sinY, cosX, sinX, fov, cx, cy, fitScale)
          ];
          ctx.beginPath();
          for (let k = 0; k < 4; k++) {
            if (k === 0) ctx.moveTo(topPts[k].sx, topPts[k].sy);
            else ctx.lineTo(topPts[k].sx, topPts[k].sy);
          }
          ctx.closePath();
          ctx.stroke();
          for (let k = 0; k < 4; k++) {
            ctx.beginPath();
            ctx.moveTo(topPts[k].sx, topPts[k].sy);
            ctx.lineTo(botPts[k].sx, botPts[k].sy);
            ctx.stroke();
          }
        }

        ctx.lineWidth = 1.6;
        ctx.strokeStyle = `rgba(${pal.line}, ${0.42 * wAdvantage})`;
        ctx.beginPath();
        for (let i = 0; i < streamPoints.length; i++) {
          const sp = streamPoints[i];
          const p = this._project(sp.x, sp.y, sp.z, cosY, sinY, cosX, sinX, fov, cx, cy, fitScale);
          if (i === 0) ctx.moveTo(p.sx, p.sy);
          else ctx.lineTo(p.sx, p.sy);
        }
        ctx.stroke();

        const peak = streamPoints[streamPoints.length - 1];
        const pk = this._project(peak.x, peak.y, peak.z, cosY, sinY, cosX, sinX, fov, cx, cy, fitScale);
        const og = ctx.createRadialGradient(pk.sx, pk.sy, 0, pk.sx, pk.sy, 24 * pk.scale);
        og.addColorStop(0, pal.colors[3]);
        og.addColorStop(0.4, pal.colors[2]);
        og.addColorStop(1, 'transparent');
        ctx.globalAlpha = 0.9 * wAdvantage;
        ctx.fillStyle = og;
        ctx.beginPath();
        ctx.arc(pk.sx, pk.sy, 24 * pk.scale, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }

      // 03 — Connection cluster edges + pulsing node halos + travelling light pulses
      if (wConnection > 0.05 && this.connectionMeta) {
        const { nodes, edges, pulses } = this.connectionMeta;
        ctx.lineWidth = 1.3;
        ctx.strokeStyle = `rgba(${pal.line}, ${0.38 * wConnection})`;
        for (let i = 0; i < edges.length; i++) {
          const [aIdx, bIdx] = edges[i];
          const a = this._project(nodes[aIdx].x, nodes[aIdx].y, nodes[aIdx].z, cosY, sinY, cosX, sinX, fov, cx, cy, fitScale);
          const b = this._project(nodes[bIdx].x, nodes[bIdx].y, nodes[bIdx].z, cosY, sinY, cosX, sinX, fov, cx, cy, fitScale);
          ctx.beginPath();
          ctx.moveTo(a.sx, a.sy);
          ctx.lineTo(b.sx, b.sy);
          ctx.stroke();
        }
        // Subtle pulsing halos at connection nodes
        for (let i = 0; i < nodes.length; i++) {
          const n = nodes[i];
          const p = this._project(n.x, n.y, n.z, cosY, sinY, cosX, sinX, fov, cx, cy, fitScale);
          const pulseR = (n.r + 8 + (this.reducedMotion ? 0 : Math.sin(this.time * 2.2 + n.phase) * 4)) * p.scale;
          ctx.strokeStyle = `rgba(${pal.line}, ${0.22 * wConnection})`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(p.sx, p.sy, pulseR, 0, Math.PI * 2);
          ctx.stroke();
        }
        if (!this.reducedMotion) {
          for (let i = 0; i < pulses.length; i++) {
            const pulse = pulses[i];
            const a = nodes[pulse.edge[0]];
            const b = nodes[pulse.edge[1]];
            const u = (pulse.offset + this.time * pulse.speed) % 1;
            const p = this._project(
              a.x + (b.x - a.x) * u,
              a.y + (b.y - a.y) * u,
              a.z + (b.z - a.z) * u,
              cosY, sinY, cosX, sinX, fov, cx, cy, fitScale
            );
            const pg = ctx.createRadialGradient(p.sx, p.sy, 0, p.sx, p.sy, 7 * p.scale);
            pg.addColorStop(0, pal.colors[3]);
            pg.addColorStop(0.45, pal.colors[2]);
            pg.addColorStop(1, 'transparent');
            ctx.globalAlpha = 0.95 * wConnection;
            ctx.fillStyle = pg;
            ctx.beginPath();
            ctx.arc(p.sx, p.sy, 7 * p.scale, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.globalAlpha = 1;
        }
      }
    }

    _getActiveBgAndGlow(pal) {
      const baseBg = this.options.theme === 'light' ? [246, 244, 239] : [4, 9, 20];
      const baseGlow = this.options.theme === 'light' ? [30, 111, 251] : [17, 85, 204];
      const baseGlowA = this.options.theme === 'light' ? 0.10 : 0.16;

      if (this.smoothStage <= 4.3 || this.smoothStage >= 9.7 || !this.moduleStagePalettes) {
        return {
          bg: pal.bg,
          glow: `rgba(${baseGlow[0]}, ${baseGlow[1]}, ${baseGlow[2]}, ${baseGlowA})`,
          modBlend: 0,
          modAccent: baseGlow
        };
      }

      const mix = (a, b, t) => [
        Math.round(a[0] + (b[0] - a[0]) * t),
        Math.round(a[1] + (b[1] - a[1]) * t),
        Math.round(a[2] + (b[2] - a[2]) * t)
      ];

      let bgRgb, glowRgb, modBlend = 1;
      if (this.smoothStage < 5) {
        const t = Math.min(1, Math.max(0, (this.smoothStage - 4.3) / 0.7));
        modBlend = t;
        bgRgb = mix(baseBg, this.moduleStagePalettes[0].bg, t);
        glowRgb = mix(baseGlow, this.moduleStagePalettes[0].glow, t);
      } else if (this.smoothStage > 9) {
        const t = Math.min(1, Math.max(0, (this.smoothStage - 9) / 0.7));
        modBlend = 1 - t;
        bgRgb = mix(this.moduleStagePalettes[4].bg, baseBg, t);
        glowRgb = mix(this.moduleStagePalettes[4].glow, baseGlow, t);
      } else {
        const mIdx = Math.min(3, Math.floor(this.smoothStage - 5));
        const mFrac = (this.smoothStage - 5) - mIdx;
        const mEase = mFrac * mFrac * (3 - 2 * mFrac);
        bgRgb = mix(this.moduleStagePalettes[mIdx].bg, this.moduleStagePalettes[mIdx + 1].bg, mEase);
        glowRgb = mix(this.moduleStagePalettes[mIdx].glow, this.moduleStagePalettes[mIdx + 1].glow, mEase);
      }

      return {
        bg: `rgb(${bgRgb[0]}, ${bgRgb[1]}, ${bgRgb[2]})`,
        glow: `rgba(${glowRgb[0]}, ${glowRgb[1]}, ${glowRgb[2]}, ${0.22 * modBlend + baseGlowA * (1 - modBlend)})`,
        modBlend,
        modAccent: glowRgb
      };
    }

    _getScaleGridState(width, height) {
      const sc = this._scaleCache;
      if (!sc) return { strength: 0, sweep: 0 };
      const sy = window.scrollY;
      const top = sc.top - sy;
      const bottom = sc.bottom - sy;
      if (top >= height * 0.85 || bottom <= 0) return { strength: 0, sweep: 0 };
      const span = Math.max(1, sc.height - height);
      const enterSweep = Math.max(0, Math.min(1, (height * 0.65 - top) / (height * 0.65 + span * 0.16)));
      const enterStrength = top > 0 ? Math.max(0, Math.min(1, (height * 0.85 - top) / (height * 0.85))) : 1;
      const exitFade = bottom < height ? Math.max(0, Math.min(1, bottom / height)) : 1;
      return {
        strength: Math.min(enterStrength, exitFade),
        sweep: this.reducedMotion ? 1 : enterSweep
      };
    }

    _drawScaleArchGrid(ctx, width, height, reveal, pulseGlow, pxScreen, pyScreen) {
      if (reveal <= 0.01) return;
      const GRID_SIZE = 56;
      const ox = (width % GRID_SIZE) / 2;
      const oy = (height % GRID_SIZE) / 2;
      const baseAlpha = reveal * (0.09 + pulseGlow * 0.04);

      ctx.save();
      ctx.lineWidth = 1;
      ctx.strokeStyle = `rgba(255, 255, 255, ${baseAlpha.toFixed(3)})`;
      ctx.beginPath();
      for (let x = ox; x <= width; x += GRID_SIZE) {
        ctx.moveTo(x + 0.5, 0);
        ctx.lineTo(x + 0.5, height);
      }
      for (let y = oy; y <= height; y += GRID_SIZE) {
        ctx.moveTo(0, y + 0.5);
        ctx.lineTo(width, y + 0.5);
      }
      ctx.stroke();

      ctx.strokeStyle = `rgba(56, 189, 248, ${(reveal * 0.20).toFixed(3)})`;
      ctx.beginPath();
      for (let c = 0, x = ox; x <= width; c++, x += GRID_SIZE) {
        if (c % 4 === 0) {
          ctx.moveTo(x + 0.5, 0);
          ctx.lineTo(x + 0.5, height);
        }
      }
      for (let r = 0, y = oy; y <= height; r++, y += GRID_SIZE) {
        if (r % 4 === 0) {
          ctx.moveTo(0, y + 0.5);
          ctx.lineTo(width, y + 0.5);
        }
      }
      ctx.stroke();

      if (this.pointer.active && reveal > 0.25) {
        const spot = ctx.createRadialGradient(pxScreen, pyScreen, 0, pxScreen, pyScreen, 220);
        spot.addColorStop(0, `rgba(34, 211, 238, ${(reveal * 0.14).toFixed(3)})`);
        spot.addColorStop(1, 'rgba(34, 211, 238, 0)');
        ctx.fillStyle = spot;
        ctx.fillRect(0, 0, width, height);
      }
      ctx.restore();
    }

    _getEcoGridState(width, height) {
      const ec = this._ecoCache;
      if (!ec) return 0;
      const sy = window.scrollY;
      const top = ec.top - sy;
      const bottom = ec.bottom - sy;
      if (top >= height * 0.9 || bottom <= 0) return 0;
      const enter = top > 0 ? Math.max(0, Math.min(1, (height * 0.9 - top) / (height * 0.65))) : 1;
      const exit = bottom < height * 0.3 ? Math.max(0, Math.min(1, bottom / (height * 0.3))) : 1;
      return Math.min(enter, exit);
    }

    _drawEcoIsoTiles(ctx, width, height, strength, pxScreen, pyScreen) {
      if (strength <= 0.01) return;
      const stepX = 152;
      const stepY = 84;
      const cols = Math.ceil(width / stepX) + 2;
      const rows = Math.ceil(height / stepY) + 2;
      const hoverRadius = 195;

      ctx.save();
      ctx.lineWidth = 1;
      for (let r = -1; r < rows; r++) {
        for (let c = -1; c < cols; c++) {
          const x = c * stepX + (r % 2) * (stepX * 0.5);
          const y = r * stepY;
          let lift = 0;
          let glow = 0;
          if (this.pointer.active) {
            const d = Math.hypot(pxScreen - x, pyScreen - y);
            if (d < hoverRadius) {
              const t = 1 - d / hoverRadius;
              lift = t * 12;
              glow = t;
            }
          }
          const rx = 43;
          const ry = 23.5;
          const yPos = y - lift;
          const depth = 7 + lift * 0.45;

          ctx.globalAlpha = strength;
          ctx.beginPath();
          ctx.moveTo(x - rx, yPos);
          ctx.lineTo(x, yPos + ry);
          ctx.lineTo(x + rx, yPos);
          ctx.lineTo(x + rx, yPos + depth);
          ctx.lineTo(x, yPos + ry + depth);
          ctx.lineTo(x - rx, yPos + depth);
          ctx.closePath();
          ctx.fillStyle = `rgba(5, 10, 22, ${(0.42 + glow * 0.35).toFixed(3)})`;
          ctx.fill();

          ctx.beginPath();
          ctx.moveTo(x, yPos - ry);
          ctx.lineTo(x + rx, yPos);
          ctx.lineTo(x, yPos + ry);
          ctx.lineTo(x - rx, yPos);
          ctx.closePath();
          ctx.fillStyle = `rgba(11, 19, 36, ${(0.32 + glow * 0.42).toFixed(3)})`;
          ctx.fill();

          ctx.strokeStyle = glow > 0.05
            ? `rgba(56, 189, 248, ${(0.10 + glow * 0.40).toFixed(3)})`
            : 'rgba(59, 130, 246, 0.09)';
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    _drawFrame() {
      const pal = this.palettes[this.options.theme] || this.palettes.dark;
      const { ctx, width, height } = this;
      const activeEnv = this._getActiveBgAndGlow(pal);
      const scaleState = this._getScaleGridState(width, height);
      const ecoStrength = this._getEcoGridState(width, height);

      ctx.fillStyle = activeEnv.bg;
      ctx.fillRect(0, 0, width, height);

      if (scaleState.strength > 0.01) {
        ctx.fillStyle = `rgba(9, 9, 11, ${scaleState.strength.toFixed(3)})`;
        ctx.fillRect(0, 0, width, height);
      }

      if (ecoStrength > 0.01) {
        ctx.fillStyle = `rgba(2, 6, 18, ${(ecoStrength * 0.92).toFixed(3)})`;
        ctx.fillRect(0, 0, width, height);
      }

      const segIdx = Math.min(10, Math.floor(this.smoothStage));
      const segFrac = this.smoothStage - segIdx;
      const focalEase = segFrac * segFrac * (3 - 2 * segFrac);
      const fA = this._getStageFocal(segIdx, width, height);
      const fB = this._getStageFocal(segIdx + 1, width, height);
      const cx = fA.cx + (fB.cx - fA.cx) * focalEase;
      const cy = fA.cy + (fB.cy - fA.cy) * focalEase;
      const fitScale = width < 640 ? Math.min(0.68, width / 520) : Math.min(1.06, Math.max(0.82, width / 1440));

      const grad = ctx.createRadialGradient(
        cx + this.pointer.x * 55,
        cy + this.pointer.y * 35,
        20,
        cx,
        cy,
        Math.max(width, height) * 0.56
      );
      grad.addColorStop(0, activeEnv.glow);
      grad.addColorStop(1, 'transparent');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);

      const isStoryBand = this.smoothStage >= 1.5 && this.smoothStage <= 4.5;
      const isModuleBand = this.smoothStage >= 4.5 && this.smoothStage <= 9.5;
      const baseRotY = this.smoothStage >= 1.5 && this.smoothStage <= 2.5 ? 0.56
        : this.smoothStage >= 2.5 && this.smoothStage <= 3.5 ? -0.18
        : 0;
      const baseRotX = isStoryBand ? (this.smoothStage <= 2.5 ? 0.36 : 0.18) : 0;

      const isGridBand = this.smoothStage >= 9.6 && this.smoothStage <= 10.45;
      const rotY = baseRotY + this.pointer.x * (isGridBand ? 0.04 : isModuleBand ? 0.16 : isStoryBand ? 0.14 : 0.30) + Math.sin(this.time * 0.35) * (isGridBand ? 0.01 : isModuleBand ? 0.08 : isStoryBand ? 0.05 : 0.14);
      const rotX = baseRotX - this.pointer.y * (isGridBand ? 0.04 : isModuleBand ? 0.12 : isStoryBand ? 0.10 : 0.20) + Math.cos(this.time * 0.3) * (isGridBand ? 0.01 : isModuleBand ? 0.04 : isStoryBand ? 0.03 : 0.08);
      const cosY = Math.cos(rotY);
      const sinY = Math.sin(rotY);
      const cosX = Math.cos(rotX);
      const sinX = Math.sin(rotX);
      const fov = 580;

      const pxScreen = (this.pointer.x + 1) * 0.5 * width;
      const pyScreen = (this.pointer.y + 1) * 0.5 * height;
      const isLight = this.options.theme === 'light';
      const riverAmp = Math.sin(segFrac * Math.PI);

      if (ecoStrength > 0.01) {
        this._drawEcoIsoTiles(ctx, width, height, ecoStrength, pxScreen, pyScreen);
      }

      // Draw fine geometric lines / network connections inside the active storytelling diagram
      this._drawStoryOverlays(ctx, pal, cx, cy, cosY, sinY, cosX, sinX, fov, fitScale);

      const scaleGridCols = Math.ceil(width / 56) + 1;
      const scaleGridRows = Math.ceil(height / 56) + 1;
      const scaleGridOx = (width % 56) / 2;
      const scaleGridOy = (height % 56) / 2;
      const scaleMaxDiag = Math.max(1, width + height);
      const scaleWaveFront = scaleState.sweep * 1.45 - 0.2;

      if (scaleState.strength > 0.01) {
        this._drawScaleArchGrid(
          ctx,
          width,
          height,
          Math.min(1, scaleState.sweep * 1.15) * scaleState.strength,
          Math.sin(scaleState.sweep * Math.PI),
          pxScreen,
          pyScreen
        );
        if (scaleState.sweep > 0.01 && scaleState.sweep < 0.99) {
          const bandCenter = scaleWaveFront * (width + height);
          const bandGrad = ctx.createLinearGradient(bandCenter - 180, 0, bandCenter + 180, height * 0.65);
          bandGrad.addColorStop(0, 'rgba(34, 211, 238, 0)');
          bandGrad.addColorStop(0.5, `rgba(34, 211, 238, ${(0.14 * scaleState.strength).toFixed(3)})`);
          bandGrad.addColorStop(1, 'rgba(26, 94, 235, 0)');
          ctx.fillStyle = bandGrad;
          ctx.fillRect(0, 0, width, height);
        }
      }

      const dtScale = this._dtScale || 1;
      const pLerp = 1 - Math.pow(1 - 0.078, dtScale);
      // Hold module logo formations crisp until the next section is ~42% up into view
      const effectiveSegFrac = (segIdx >= 4 && segIdx <= 9)
        ? Math.min(1, Math.max(0, (segFrac - 0.40) / 0.48))
        : segFrac;
      const activeRiverAmp = Math.sin(effectiveSegFrac * Math.PI);

      for (let i = 0; i < this.particles.length; i++) {
        const p = this.particles[i];
        const a = p.targets[segIdx];
        const b = p.targets[segIdx + 1];

        // Sand-dust erosion & wind-blown stream between formations
        const stagger = p.stagger * 0.52;
        const localFrac = Math.min(1, Math.max(0, (effectiveSegFrac - stagger) / 0.48));
        const ease = localFrac * localFrac * (3 - 2 * localFrac);

        const gust = activeRiverAmp * (0.65 + 0.35 * Math.sin(p.phase + this.time * 1.4));
        const riverX = gust * (Math.sin(p.stagger * Math.PI * 5 + this.time * 0.9) * 72 + Math.cos(p.phase * 2) * 28);
        const riverY = gust * (Math.sin(p.stagger * Math.PI * 3 + this.time * 1.8) * 115 - 24 * Math.sin(effectiveSegFrac * Math.PI));
        const riverZ = gust * Math.cos(p.stagger * Math.PI * 2 + this.time * 1.3) * 125;

        const goalX = a.x + (b.x - a.x) * ease + riverX;
        const goalY = a.y + (b.y - a.y) * ease + riverY;
        const goalZ = a.z + (b.z - a.z) * ease + riverZ;

        const isAmbient = (isStoryBand || isModuleBand || isGridBand) && (effectiveSegFrac < 0.5 ? a.ambient : b.ambient);
        const flowAmp = this.smoothStage < 0.8
          ? (p.role === 0 ? 1.5 : p.role === 1 ? 6.0 : 11.5)
          : (isGridBand ? (isAmbient ? 7.5 : 0.30) : isModuleBand ? (isAmbient ? 10.0 : 0.20) : isStoryBand ? (isAmbient ? 11.0 : 0.36) : 5.2);
        const duneWind = this.reducedMotion ? 0 : Math.sin(this.time * 0.52 + p.y * 0.007 + p.phase * 0.4) * flowAmp * 1.25;
        const wave = this.reducedMotion ? 0 : Math.sin(this.time * 1.15 + p.phase) * flowAmp + duneWind;
        const cosWave = this.reducedMotion ? 0 : Math.cos(this.time * 0.85 + p.phase) * flowAmp * 0.78;
        p.x += (goalX + wave - p.x) * pLerp;
        p.y += (goalY + cosWave - p.y) * pLerp;
        p.z += (goalZ - p.z) * pLerp;

        const x1 = p.x * cosY - p.z * sinY;
        const z1 = p.z * cosY + p.x * sinY;
        const y2 = p.y * cosX - z1 * sinX;
        const z2 = z1 * cosX + p.y * sinX;

        const scale = (fov / Math.max(120, fov + z2)) * fitScale;
        let sx = cx + x1 * scale;
        let sy = cy + y2 * scale;
        let proximityGlow = 0;

        if (this.pointer.active && this.options.interactionMode !== 'none' && !this.reducedMotion) {
          const dx = sx + p.ox - pxScreen;
          const dy = sy + p.oy - pyScreen;
          const dist = Math.hypot(dx, dy);
          if (dist < 185 && dist > 0.1) {
            const t = 1 - dist / 185;
            const force = t * t * 4.8;
            proximityGlow = t * 0.28;
            if (this.options.interactionMode === 'repel') {
              p.vx += ((dx / dist) * force + (-dy / dist) * force * 0.32) * dtScale;
              p.vy += ((dy / dist) * force + (dx / dist) * force * 0.32 - 0.18 * t) * dtScale;
            } else if (this.options.interactionMode === 'attract') {
              p.vx -= (dx / dist) * force * 0.75 * dtScale;
              p.vy -= (dy / dist) * force * 0.75 * dtScale;
            } else if (this.options.interactionMode === 'vortex') {
              p.vx += (-dy / dist) * force * 1.1 * dtScale;
              p.vy += (dx / dist) * force * 1.1 * dtScale;
            }
          }
        }

        const drag = Math.pow(0.89, dtScale);
        p.vx = (p.vx - p.ox * 0.042 * dtScale) * drag;
        p.vy = (p.vy - p.oy * 0.042 * dtScale) * drag;
        p.ox += p.vx * dtScale;
        p.oy += p.vy * dtScale;
        sx += p.ox;
        sy += p.oy;

        for (let r = 0; r < this.ripples.length; r++) {
          const rip = this.ripples[r];
          const dx = sx - rip.x;
          const dy = sy - rip.y;
          const dist = Math.hypot(dx, dy);
          const band = Math.abs(dist - rip.radius);
          if (band < 48 && dist > 0.1) {
            const push = (1 - band / 48) * rip.strength;
            sx += (dx / dist) * push;
            sy += (dy / dist) * push;
          }
        }

        let scaleLockWeight = 0;
        let scaleCrestFlare = 0;
        if (scaleState.strength > 0.01) {
          const totalGridPts = Math.max(1, scaleGridCols * scaleGridRows);
          const gIdx = i % totalGridPts;
          const gc = gIdx % scaleGridCols;
          const gr = Math.floor(gIdx / scaleGridCols);
          const gx = scaleGridOx + gc * 56;
          const gy = scaleGridOy + gr * 56;
          const diagNorm = (gx + gy) / scaleMaxDiag;
          const localT = Math.max(0, Math.min(1, (scaleWaveFront - diagNorm + 0.22) / 0.28));
          const eased = localT === 1 ? 1 : 1 - Math.pow(2, -10 * localT);
          scaleLockWeight = eased * scaleState.strength;
          scaleCrestFlare = Math.sin(localT * Math.PI) * scaleState.strength;
          sx = sx + (gx - sx) * scaleLockWeight;
          sy = sy + (gy - sy) * scaleLockWeight;
        }

        const shimmer = this.reducedMotion ? 1 : (0.84 + 0.16 * Math.sin(this.time * 2.2 + p.phase));
        const baseAlpha = ((this.smoothStage < 0.8 && p.role === 2) || isAmbient ? 0.28 : 0.92) * shimmer;
        const alpha = Math.min(1, Math.max(0.10, scale * (isLight && !isModuleBand ? (isAmbient ? 0.22 : 0.68) : baseAlpha) + proximityGlow));
        ctx.globalAlpha = scaleLockWeight > 0.05 ? alpha * (1 - scaleLockWeight * 0.45) + scaleLockWeight * 0.45 : alpha;
        const targetRgb = (effectiveSegFrac < 0.5 ? a.rgb : b.rgb);
        if (isModuleBand && targetRgb) {
          ctx.fillStyle = `rgb(${targetRgb[0]}, ${targetRgb[1]}, ${targetRgb[2]})`;
        } else if (isModuleBand && isAmbient) {
          ctx.fillStyle = `rgb(${activeEnv.modAccent[0]}, ${activeEnv.modAccent[1]}, ${activeEnv.modAccent[2]})`;
        } else {
          ctx.fillStyle = pal.colors[p.colorIdx];
        }
        const drawRadius = Math.max(0.42, p.size * scale * (1 - scaleLockWeight * 0.35));
        if (drawRadius < 1.15) {
          const d = drawRadius * 2;
          ctx.fillRect(sx - drawRadius, sy - drawRadius, d, d);
        } else {
          ctx.beginPath();
          ctx.arc(sx, sy, drawRadius, 0, Math.PI * 2);
          ctx.fill();
        }

        if (scaleCrestFlare > 0.06 && i % 2 === 0) {
          ctx.globalAlpha = scaleCrestFlare * 0.8;
          ctx.strokeStyle = '#22D3EE';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(sx - 8, sy);
          ctx.lineTo(sx + 8, sy);
          ctx.moveTo(sx, sy - 8);
          ctx.lineTo(sx, sy + 8);
          ctx.stroke();
        }
      }

      ctx.globalAlpha = 1;
      this.ripples = this.ripples.filter((r) => {
        r.radius += 11;
        r.strength *= 0.94;
        return r.strength > 0.4;
      });
    }

    _render = (now = performance.now()) => {
      const dtMs = this._lastNow ? Math.min(48, Math.max(4, now - this._lastNow)) : 16.67;
      this._lastNow = now;
      const dtScale = dtMs / 16.67;
      this._dtScale = dtScale;

      this.time += 0.014 * dtScale;
      const stageLerp = 1 - Math.pow(1 - 0.068, dtScale);
      const ptrLerp = 1 - Math.pow(1 - 0.06, dtScale);
      this.smoothStage += (this.stagePos - this.smoothStage) * stageLerp;
      this.pointer.x += (this.pointer.tx - this.pointer.x) * ptrLerp;
      this.pointer.y += (this.pointer.ty - this.pointer.y) * ptrLerp;

      this._drawFrame();
      if (!this.reducedMotion) {
        this.rafId = requestAnimationFrame(this._render);
      }
    };

    start() {
      if (this.reducedMotion) {
        this._drawFrame();
        return;
      }
      if (!this.rafId) this.rafId = requestAnimationFrame(this._render);
    }

    stop() {
      if (this.rafId) {
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
    }

    setTheme(theme) {
      if (this.palettes[theme]) {
        this.options.theme = theme;
        if (this.reducedMotion) this._drawFrame();
      }
    }

    setInteractionMode(mode) {
      this.options.interactionMode = mode;
    }

    setScrollProgress(progress0to1) {
      this.scrollProgress = Math.min(1, Math.max(0, progress0to1));
      this.stagePos = this.scrollProgress * 11;
      if (this.reducedMotion) {
        this.smoothStage = this.stagePos;
        this._drawFrame();
      }
    }

    triggerRipple(x = this.width * 0.5, y = this.height * 0.5) {
      this.ripples.push({ x, y, radius: 10, strength: 28 });
    }

    destroy() {
      this.stop();
      window.removeEventListener('resize', this._onResize);
      window.removeEventListener('scroll', this._onScroll);
      window.removeEventListener('pointermove', this._onPointerMove);
      window.removeEventListener('pointerdown', this._onPointerDown);
      this.canvas.remove();
    }
  }

  global.KlassBackground = KlassBackground;
})(typeof window !== 'undefined' ? window : globalThis);
