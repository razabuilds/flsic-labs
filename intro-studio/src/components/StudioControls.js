export function mountStudioControls(container, { scenes, controller, particleSystem, videoLayer }) {
  container.innerHTML = `
    <div class="hud-row">
      <div class="hud-group" data-playback></div>
      <div class="hud-group" data-settings></div>
    </div>
    <div class="hud-progress-wrap">
      <span class="hud-status" data-status>Ready</span>
      <input class="hud-scrubber" type="range" min="0" max="1" step="0.002" value="0" aria-label="Intro Timeline Progress" data-scrubber />
    </div>
    <div class="hud-row">
      <div class="hud-group" data-scenes></div>
    </div>
  `;

  const playbackGroup = container.querySelector('[data-playback]');
  const settingsGroup = container.querySelector('[data-settings]');
  const scenesGroup = container.querySelector('[data-scenes]');
  const statusEl = container.querySelector('[data-status]');
  const scrubber = container.querySelector('[data-scrubber]');

  const makeBtn = (label, primary, onClick) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = primary ? 'hud-btn hud-btn--primary' : 'hud-btn';
    b.textContent = label;
    b.addEventListener('click', onClick);
    return b;
  };

  const soundBtn = makeBtn('Sound: Muted', false, () => {
    const nextMuted = !videoLayer.muted;
    videoLayer.setMuted(nextMuted);
    soundBtn.textContent = nextMuted ? 'Sound: Muted' : 'Sound: ON';
  });

  playbackGroup.append(
    makeBtn('Play Full Intro', true, () => controller.play()),
    makeBtn('Pause', false, () => controller.pause()),
    makeBtn('Restart', false, () => controller.restart()),
    makeBtn('Preview Impact→1K', false, () => controller.seekScene('SceneHammerImpact')),
    soundBtn
  );

  const qualitySelect = document.createElement('select');
  qualitySelect.className = 'hud-select';
  qualitySelect.setAttribute('aria-label', 'Particle Quality');
  qualitySelect.innerHTML = `
    <option value="high">Particles: High (3400)</option>
    <option value="balanced">Particles: Balanced (2200)</option>
    <option value="low">Particles: Low (1200)</option>
  `;
  qualitySelect.value = particleSystem.quality;
  qualitySelect.addEventListener('change', (e) => particleSystem.setQuality(e.target.value));

  const camSelect = document.createElement('select');
  camSelect.className = 'hud-select';
  camSelect.setAttribute('aria-label', 'Camera Preset');
  camSelect.innerHTML = `
    <option value="default">Camera: Default</option>
    <option value="wide">Camera: Wide</option>
    <option value="hero-focus">Camera: Hero Focus</option>
  `;
  camSelect.addEventListener('change', (e) => particleSystem.cameraRig.setPreset(e.target.value));

  settingsGroup.append(qualitySelect, camSelect);

  const sceneButtons = new Map();
  scenes.forEach((scene) => {
    const btn = makeBtn(scene.shortLabel || scene.id, false, () => controller.seekScene(scene.id));
    sceneButtons.set(scene.id, btn);
    scenesGroup.appendChild(btn);
  });

  scrubber.addEventListener('input', () => {
    if (!controller.timeline) return;
    controller.pause();
    controller.timeline.progress(Number(scrubber.value));
  });

  return {
    setActiveScene(scene) {
      statusEl.textContent = scene.id;
      sceneButtons.forEach((btn, id) => btn.classList.toggle('is-active', id === scene.id));
    },
    setProgress(p) {
      if (document.activeElement !== scrubber) {
        scrubber.value = String(p);
      }
    },
    setStatus(text) {
      statusEl.textContent = text;
    }
  };
}
