# 1klass Intro Studio

Isolated development workspace for building and testing the **1klass** cinematic animated introduction without modifying the production website (`../index.html`, `../styles.css`, `../app.js`, `../klass-bg.js`).

## 1. Installed Dependencies

| Package | Version | Role |
| :--- | :--- | :--- |
| `gsap` | `^3.12.7` | Master animation timeline (`IntroController`), scene sequencing, `ScrollTrigger`, `Flip` |
| `three` | `^0.174.0` | WebGL 3D `Points` particle system, `1K` silhouette sampling, fragmentation & bubble morphing |
| `@rive-app/canvas` | `^2.24.0` | Official Rive JavaScript Canvas runtime for interactive hand-drawn character animations |
| `vite` | `^6.2.0` | Isolated dev server (`localhost:5179`) and ES module bundler (`devDependency`) |

> **Architecture Note:** The main 1klass website is pure static HTML5 + CSS3 + vanilla JavaScript (no React). `@rive-app/react-canvas`, Theatre.js, and `lottie-web` were intentionally omitted to avoid duplicate runtimes and unnecessary bundle bloat.

## 2. Folder Architecture

```text
intro-studio/
├── index.html                  # Isolated studio entry point
├── package.json                # Independent workspace dependencies & scripts
├── vite.config.js              # Dev server on port 5179 (read-only access to ../assets)
├── README.md
├── public/
└── src/
    ├── main.js                 # Studio bootstrap
    ├── animations/
    │   └── IntroController.js  # Master GSAP timeline, playback & hero handoff
    ├── camera/
    │   └── CameraRig.js        # PerspectiveCamera resize & reset rig
    ├── characters/
    │   └── CharacterRig.js     # @rive-app/canvas wrapper with play/pause/dispose
    ├── components/
    │   └── StudioControls.js   # Play, Pause, Restart & per-scene jump HUD
    ├── particles/
    │   └── ParticleSystem.js   # Three.js WebGL 1K silhouette -> bubble morph engine
    ├── scenes/
    │   ├── createBaseScene.js
    │   ├── SceneAttendance.js
    │   ├── SceneAccounts.js
    │   ├── ScenePrincipal.js
    │   ├── SceneLogoReveal.js
    │   ├── SceneHammerImpact.js
    │   ├── SceneParticleTransformation.js
    │   └── SceneHeroTransition.js
    ├── assets/
    │   ├── logos/
    │   ├── characters/
    │   ├── illustrations/
    │   └── references/
    ├── styles/
    │   └── studio.css
    └── utils/
        └── motion.js           # GSAP plugin registration + prefers-reduced-motion
```

## 3. Running the Intro Studio vs. Main Website

- **Run Intro Studio (isolated on port `5179`):**
  ```bash
  cd "D:\flasic labs\intro-studio"
  npm run dev
  ```
  Open `http://localhost:5179/`.

- **Build Intro Studio:**
  ```bash
  cd "D:\flasic labs\intro-studio"
  npm run build
  ```

- **Run Main 1klass Website (unchanged):**
  Serve `D:\flasic labs` with any static server (e.g. `python -m http.server 4200 --directory "D:\flasic labs"`) and open `http://localhost:4200/`.

## 4. Adding Character & Logo Assets

- Drop `.riv` character files (Teacher, Accountant, Principal, Hammer character) into `intro-studio/src/assets/characters/` and pass their URL to `CharacterRig`.
- Drop custom intro SVGs/PNGs into `intro-studio/src/assets/logos/` or reference the existing main-site logos read-only from `../assets/1klass-logo.svg`, `../assets/1klass-logo-dark.svg`, and `../assets/1klass-icon.svg`. Never edit the originals in `../assets/`.

## 5. Testing Individual Scenes

- Click any scene button (`01 Attendance` – `07 Hero Handoff`) in the bottom Studio HUD, **or**
- Open a scene directly via URL query parameter, e.g. `http://localhost:5179/?scene=SceneLogoReveal`.

## 6. Future Main-Website Integration Plan

1. Build and polish all 7 scenes inside `intro-studio/`.
2. Export a self-contained bundle (`npm run build`) or mount `IntroController` as an overlay pre-roll before `#hero` in `../index.html`.
3. On `SceneHeroTransition` completion (`onComplete`), fade out the intro overlay, release WebGL resources (`particleSystem.dispose()`, `controller.destroy()`), and hand off smoothly to the main site's `#klass-particle-canvas` (`../klass-bg.js`) without blocking initial hero interactivity or `prefers-reduced-motion`.
