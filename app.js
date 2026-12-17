(() => {
  'use strict';

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const rootEl = document.documentElement;

  // Sticky Header (visible only in Hero and final Ecosystem/Footer section)
  const header = document.getElementById('siteHeader');
  const menuToggle = document.getElementById('menuToggle');
  const navLinks = document.getElementById('navLinks');
  const closeMenu = () => {
    if (!menuToggle || !navLinks) return;
    navLinks.classList.remove('open');
    menuToggle.setAttribute('aria-expanded', 'false');
  };

  const heroHeaderBoundEl = document.getElementById('hero');
  const ecoHeaderBoundEl = document.getElementById('ecosystem');
  const syncHeader = () => {
    if (!header) return;
    header.classList.toggle('scrolled', window.scrollY > 14);
    const vh = Math.max(1, window.innerHeight);
    const inHero = heroHeaderBoundEl ? heroHeaderBoundEl.getBoundingClientRect().bottom > 110 : window.scrollY < vh * 0.7;
    const inFooter = ecoHeaderBoundEl ? ecoHeaderBoundEl.getBoundingClientRect().top <= vh * 0.35 : false;
    const shouldShow = inHero || inFooter;
    header.classList.toggle('is-hidden', !shouldShow);
    header.setAttribute('aria-hidden', String(!shouldShow));
    if (!shouldShow) closeMenu();
  };
  syncHeader();

  // Mobile Menu
  if (menuToggle && navLinks) {
    menuToggle.addEventListener('click', () => {
      const open = navLinks.classList.toggle('open');
      menuToggle.setAttribute('aria-expanded', String(open));
    });
    navLinks.querySelectorAll('a').forEach((a) => a.addEventListener('click', closeMenu));
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && navLinks.classList.contains('open')) {
        closeMenu();
        menuToggle.focus();
      }
    });
  }

  // Active Nav Link Observer
  const navAnchors = Array.from(document.querySelectorAll('.nav-links a[data-nav]'));
  const sections = navAnchors.map((a) => document.getElementById(a.getAttribute('href').slice(1))).filter(Boolean);
  if (sections.length && 'IntersectionObserver' in window) {
    const navObs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          navAnchors.forEach((a) => a.classList.toggle('active', a.dataset.nav === entry.target.id));
        });
      },
      { rootMargin: '-38% 0px -52% 0px' }
    );
    sections.forEach((s) => navObs.observe(s));
  }

  // Cinematic Chapter Reveals (Hero, Dashboard, Storytelling, Ecosystem)
  const chapterTargets = Array.from(document.querySelectorAll('#hero, #dashboard, .story-section, #ecosystem'));
  const heroSection = document.getElementById('hero');
  if (heroSection) heroSection.classList.add('is-visible');

  const revealVisibleChapters = () => {
    const vh = Math.max(1, window.innerHeight);
    chapterTargets.forEach((sec) => {
      if (sec.classList.contains('is-visible')) return;
      if (reducedMotion || sec.getBoundingClientRect().top < vh * 0.92) {
        sec.classList.add('is-visible');
      }
    });
  };

  if (chapterTargets.length && 'IntersectionObserver' in window && !reducedMotion) {
    const chapterObs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            chapterObs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: '0px 0px -4% 0px' }
    );
    chapterTargets.forEach((sec) => chapterObs.observe(sec));
    window.addEventListener('hashchange', () => setTimeout(revealVisibleChapters, 60), { passive: true });
    window.addEventListener('load', revealVisibleChapters, { passive: true });
  } else {
    chapterTargets.forEach((sec) => sec.classList.add('is-visible'));
  }
  revealVisibleChapters();

  // Five Product Modules: Apple-Style Sticky Card Stack Depth + Floating Horizontal Dock
  const modulesShowcase = document.getElementById('modulesShowcase');
  const modulePanels = Array.from(document.querySelectorAll('.module-panel[data-mod-index]'));
  const dockItems = Array.from(document.querySelectorAll('.dock-item[data-mod-target]'));
  if (modulesShowcase && modulePanels.length) {
    const syncModuleStack = () => {
      const isDesktop = window.innerWidth >= 960;
      const vh = Math.max(1, window.innerHeight);
      let currentIdx = 0;

      modulePanels.forEach((panel, idx) => {
        const container = panel.querySelector('.module-container');
        const rect = panel.getBoundingClientRect();

        if (!isDesktop) {
          panel.classList.add('is-active');
          panel.style.transform = 'none';
          panel.style.filter = 'none';
          panel.style.opacity = '1';
          panel.style.setProperty('--dim-opacity', '0');
          if (container) {
            container.style.opacity = '1';
            container.style.transform = 'none';
          }
          if (rect.top <= vh * 0.45) currentIdx = idx;
          return;
        }

        const enter = Math.min(1, Math.max(0, (vh - rect.top) / Math.max(1, vh)));
        panel.classList.toggle('is-active', enter > 0.25);
        if (enter > 0.52) currentIdx = idx;

        const nextPanel = modulePanels[idx + 1];
        if (!nextPanel || reducedMotion) {
          panel.style.transform = 'scale(1) translate3d(0, 0, 0)';
          panel.style.filter = 'none';
          panel.style.opacity = '1';
          panel.style.setProperty('--dim-opacity', '0');
        } else {
          const nextRect = nextPanel.getBoundingClientRect();
          const progress = Math.max(0, Math.min(1, 1 - nextRect.top / vh));
          const scale = 1 - progress * 0.055;
          const translateY = -progress * 14;
          const dimOpacity = progress * 0.36;
          const cardOpacity = progress > 0.85 ? Math.max(0, 1 - (progress - 0.85) / 0.15) : 1;
          panel.style.transform = `scale(${scale.toFixed(4)}) translate3d(0, ${translateY.toFixed(1)}px, 0)`;
          panel.style.filter = 'none';
          panel.style.opacity = cardOpacity.toFixed(3);
          panel.style.setProperty('--dim-opacity', dimOpacity.toFixed(3));
        }

        if (container) {
          container.style.opacity = '1';
          container.style.transform = 'none';
        }
      });

      dockItems.forEach((item, idx) => {
        item.classList.toggle('is-unlocked', !isDesktop || idx <= currentIdx);
        item.classList.toggle('is-current', idx === currentIdx);
      });
    };

    syncModuleStack();
    let stackTicking = false;
    window.addEventListener('scroll', () => {
      if (!stackTicking) {
        window.requestAnimationFrame(() => {
          syncHeader();
          syncModuleStack();
          revealVisibleChapters();
          stackTicking = false;
        });
        stackTicking = true;
      }
    }, { passive: true });
    window.addEventListener('resize', () => {
      syncHeader();
      syncModuleStack();
      revealVisibleChapters();
    }, { passive: true });

    dockItems.forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.modTarget);
        const panel = modulePanels[idx];
        if (!panel) return;
        if (window.innerWidth >= 960) {
          let targetY = 0;
          for (let i = 0; i < idx; i++) {
            const mb = parseFloat(getComputedStyle(modulePanels[i]).marginBottom) || 0;
            targetY += modulePanels[i].offsetHeight + mb;
          }
          const stackTop = modulesShowcase.getBoundingClientRect().top + window.scrollY;
          window.scrollTo({ top: stackTop + targetY + 2, behavior: reducedMotion ? 'auto' : 'smooth' });
        } else {
          panel.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' });
        }
      });
    });
  }

  // Dark / Light Mode Toggle + Reusable 3D Particle Background
  const themeToggleBtn = document.getElementById('themeToggle');
  const brandLogos = document.querySelectorAll('.brand img, .cap-hub-inner img');
  let currentTheme = rootEl.classList.contains('theme-dark') ? 'dark' : 'light';

  const KlassBg = window.KlassBackground;
  const klassBg = KlassBg ? new KlassBg({
    theme: currentTheme,
    interactionMode: 'repel',
    particleCount: window.innerWidth < 640 ? 1600 : 3400
  }) : null;
  window.klassBg = klassBg;

  const applyThemeUI = (theme) => {
    currentTheme = theme;
    const isDark = theme === 'dark';
    rootEl.classList.toggle('theme-dark', isDark);
    if (klassBg) klassBg.setTheme(theme);
    if (themeToggleBtn) {
      themeToggleBtn.setAttribute('aria-pressed', String(isDark));
      themeToggleBtn.setAttribute('aria-label', isDark ? 'Switch to light mode' : 'Switch to dark mode');
    }
    brandLogos.forEach((img) => {
      img.setAttribute('src', isDark ? 'assets/1klass-logo-dark.svg' : 'assets/1klass-logo.svg');
    });
    try { localStorage.setItem('1klass-theme', theme); } catch {}
  };
  applyThemeUI(currentTheme);

  if (themeToggleBtn) {
    themeToggleBtn.addEventListener('click', () => {
      applyThemeUI(currentTheme === 'dark' ? 'light' : 'dark');
    });
  }

  // =========================================================================
  // EXPERIENCE 1: AUTOMATIC MOTION PRODUCT DASHBOARD (7 SCREENS)
  // =========================================================================
  const showcaseFrame = document.getElementById('showcaseFrame');
  const amsShell = document.getElementById('amsShell');
  const demoCursor = document.getElementById('demoCursor');
  const demoRipple = document.getElementById('demoRipple');
  const amsSkeleton = document.getElementById('amsSkeleton');
  const amsNavBtns = document.querySelectorAll('.ams-nav-btn[data-ams-nav]');
  const mobileTabs = document.querySelectorAll('.m-tab[data-ams-nav]');
  const amsScenes = document.querySelectorAll('[data-ams-scene]');
  const showcaseUrlPath = document.getElementById('showcaseUrlPath');
  const showcaseRoleChip = document.getElementById('showcaseRoleChip');
  const amsPageTitle = document.getElementById('amsPageTitle');
  const amsPageSub = document.getElementById('amsPageSub');
  const demoPlayBtn = document.getElementById('demoPlayBtn');
  const demoPlayIcon = document.getElementById('demoPlayIcon');
  const demoPlayLabel = document.getElementById('demoPlayLabel');
  const demoStatusPill = document.getElementById('demoStatusPill');
  const demoStatusText = document.getElementById('demoStatusText');

  const amsFocusBar = document.getElementById('amsFocusBar');
  const amsBarTooltip = document.getElementById('amsBarTooltip');
  const feeCollectedVal = document.getElementById('feeCollectedVal');
  const feeCollectedPct = document.getElementById('feeCollectedPct');
  const feeDuesVal = document.getElementById('feeDuesVal');
  const feeTargetStatus = document.getElementById('feeTargetStatus');
  const facMarkBtn = document.getElementById('facMarkBtn');
  const facStatusPill = document.getElementById('facStatusPill');
  const facSessionCount = document.getElementById('facSessionCount');
  const facSessionSub = document.getElementById('facSessionSub');
  const amsConfirmTransferBtn = document.getElementById('amsConfirmTransferBtn');
  const amsHandoverNote = document.getElementById('amsHandoverNote');
  const amsSendBroadcastBtn = document.getElementById('amsSendBroadcastBtn');
  const broadcastStatusPill = document.getElementById('broadcastStatusPill');

  const sceneMeta = [
    { url: 'admin/dashboard', role: 'Admin Portal', title: '1klass Admin', sub: 'Dashboard' },
    { url: 'admin/fees', role: 'Accounts & Audit', title: '1klass Admin', sub: 'Fees & Accounts' },
    { url: 'admin/attendance-report', role: 'Analytics', title: '1klass Admin', sub: 'Attendance Report' },
    { url: 'faculty/tracker', role: 'Faculty Workspace', title: '1klass Faculty', sub: 'Faculty Tracker' },
    { url: 'faculty/timetables', role: 'Academics', title: '1klass Timetable', sub: 'Time Tables' },
    { url: 'admin/mid-marks', role: 'Records & Exams', title: '1klass Admin', sub: 'Students & Mid Marks' },
    { url: 'admin/broadcast', role: 'Communication', title: '1klass Admin', sub: 'Broadcast Center' }
  ];

  let currentScene = 0;
  let isPlaying = !reducedMotion;
  let sceneTimer = null;
  let actionTimer = null;

  const moveCursorTo = (el) => {
    if (!demoCursor || !amsShell || !el || window.innerWidth < 960 || reducedMotion) return;
    const sRect = amsShell.getBoundingClientRect();
    const eRect = el.getBoundingClientRect();
    if (!eRect.width || !eRect.height) return;
    const x = eRect.left - sRect.left + eRect.width * 0.55;
    const y = eRect.top - sRect.top + eRect.height * 0.55;
    demoCursor.style.transform = `translate3d(${Math.round(x)}px, ${Math.round(y)}px, 0)`;
  };

  const triggerClickRipple = () => {
    if (!demoRipple || reducedMotion) return;
    demoRipple.classList.remove('pop');
    void demoRipple.offsetWidth;
    demoRipple.classList.add('pop');
  };

  const resetSceneStates = () => {
    if (amsBarTooltip) amsBarTooltip.classList.remove('show');
    if (feeCollectedVal) feeCollectedVal.textContent = '₹1.86 L';
    if (feeCollectedPct) feeCollectedPct.textContent = '73.5% collected to date';
    if (feeDuesVal) feeDuesVal.textContent = '₹0.67 L';
    if (feeTargetStatus) {
      feeTargetStatus.textContent = 'Unpaid';
      feeTargetStatus.className = 'ams-status-pill rose';
    }
    if (facStatusPill) {
      facStatusPill.textContent = 'Pending';
      facStatusPill.className = 'ams-status-pill pending';
    }
    if (facSessionCount) facSessionCount.textContent = '0 / 1';
    if (facSessionSub) facSessionSub.textContent = '1 pending';
    if (amsHandoverNote) amsHandoverNote.textContent = 'Ready to notify substitute faculty';
    if (amsConfirmTransferBtn) amsConfirmTransferBtn.textContent = 'Confirm & Send Transfer';
    if (broadcastStatusPill) {
      broadcastStatusPill.textContent = 'Ready';
      broadcastStatusPill.className = 'ams-status-pill ok';
    }
  };

  const runSceneChoreography = (idx) => {
    window.clearTimeout(actionTimer);
    if (reducedMotion) return;

    if (idx === 0) {
      actionTimer = window.setTimeout(() => {
        moveCursorTo(amsFocusBar);
        window.setTimeout(() => { if (amsBarTooltip) amsBarTooltip.classList.add('show'); }, 450);
      }, 900);
    } else if (idx === 1) {
      actionTimer = window.setTimeout(() => {
        moveCursorTo(feeTargetStatus);
        window.setTimeout(() => {
          triggerClickRipple();
          if (feeCollectedVal) feeCollectedVal.textContent = '₹1.98 L';
          if (feeCollectedPct) feeCollectedPct.textContent = '78.4% collected to date';
          if (feeDuesVal) feeDuesVal.textContent = '₹0.55 L';
          if (feeTargetStatus) {
            feeTargetStatus.textContent = 'Cleared';
            feeTargetStatus.className = 'ams-status-pill ok';
          }
        }, 620);
      }, 950);
    } else if (idx === 3) {
      actionTimer = window.setTimeout(() => {
        moveCursorTo(facMarkBtn);
        window.setTimeout(() => {
          triggerClickRipple();
          if (facStatusPill) {
            facStatusPill.textContent = 'Conducted · 48/52';
            facStatusPill.className = 'ams-status-pill ok';
          }
          if (facSessionCount) facSessionCount.textContent = '1 / 1';
          if (facSessionSub) facSessionSub.textContent = 'Completed';
        }, 620);
      }, 950);
    } else if (idx === 4) {
      actionTimer = window.setTimeout(() => {
        moveCursorTo(amsConfirmTransferBtn);
        window.setTimeout(() => {
          triggerClickRipple();
          if (amsHandoverNote) amsHandoverNote.textContent = '✓ Handover sent to colleague';
          if (amsConfirmTransferBtn) amsConfirmTransferBtn.textContent = 'Transferred ✓';
        }, 620);
      }, 950);
    } else if (idx === 6) {
      actionTimer = window.setTimeout(() => {
        moveCursorTo(amsSendBroadcastBtn);
        window.setTimeout(() => {
          triggerClickRipple();
          if (broadcastStatusPill) broadcastStatusPill.textContent = 'Sent · 1,280';
        }, 620);
      }, 950);
    }
  };

  const syncPlayControls = () => {
    if (demoPlayBtn) demoPlayBtn.setAttribute('aria-pressed', String(isPlaying));
    if (demoPlayIcon) demoPlayIcon.textContent = isPlaying ? '❚❚' : '▶';
    if (demoPlayLabel) demoPlayLabel.textContent = isPlaying ? 'Pause' : 'Resume';
    if (demoStatusPill) demoStatusPill.classList.toggle('paused', !isPlaying);
    if (demoStatusText) {
      demoStatusText.textContent = isPlaying
        ? `Auto-touring · ${currentScene + 1} / ${sceneMeta.length}`
        : `Paused · ${currentScene + 1} / ${sceneMeta.length}`;
    }
  };

  const switchScene = (idx, withSkeleton = true) => {
    currentScene = idx;
    resetSceneStates();
    syncPlayControls();

    amsNavBtns.forEach((btn) => {
      btn.classList.toggle('active', Number(btn.dataset.amsNav) === idx);
    });
    const activeNavBtn = Array.from(amsNavBtns).find((b) => Number(b.dataset.amsNav) === idx);
    if (activeNavBtn) moveCursorTo(activeNavBtn);

    mobileTabs.forEach((t) => {
      t.classList.toggle('active', Number(t.dataset.amsNav) === idx);
    });

    const meta = sceneMeta[idx];
    if (meta) {
      if (showcaseUrlPath) showcaseUrlPath.textContent = meta.url;
      if (showcaseRoleChip) showcaseRoleChip.textContent = meta.role;
      if (amsPageTitle) amsPageTitle.textContent = meta.title;
      if (amsPageSub) amsPageSub.textContent = meta.sub;
    }

    const reveal = () => {
      amsScenes.forEach((sc) => {
        const match = Number(sc.dataset.amsScene) === idx;
        sc.hidden = !match;
        sc.classList.toggle('active', match);
      });
      if (amsSkeleton) amsSkeleton.classList.remove('show');
      runSceneChoreography(idx);
    };

    if (withSkeleton && amsSkeleton && !reducedMotion) {
      triggerClickRipple();
      amsSkeleton.classList.add('show');
      window.setTimeout(reveal, 160);
    } else {
      reveal();
    }
  };

  const scheduleNextScene = () => {
    window.clearTimeout(sceneTimer);
    if (!isPlaying || reducedMotion) return;
    sceneTimer = window.setTimeout(() => {
      switchScene((currentScene + 1) % sceneMeta.length, true);
      scheduleNextScene();
    }, 4000);
  };

  if (showcaseFrame) {
    const handleManualNav = (idx) => {
      isPlaying = false;
      window.clearTimeout(sceneTimer);
      switchScene(idx, true);
    };

    amsNavBtns.forEach((btn) => btn.addEventListener('click', () => handleManualNav(Number(btn.dataset.amsNav))));
    mobileTabs.forEach((tab) => tab.addEventListener('click', () => handleManualNav(Number(tab.dataset.amsNav))));

    if (demoPlayBtn) {
      demoPlayBtn.addEventListener('click', () => {
        isPlaying = !isPlaying;
        syncPlayControls();
        if (isPlaying) {
          scheduleNextScene();
        } else {
          window.clearTimeout(sceneTimer);
        }
      });
    }

    if (facMarkBtn) {
      facMarkBtn.addEventListener('click', () => {
        if (facStatusPill) {
          facStatusPill.textContent = 'Conducted · 48/52';
          facStatusPill.className = 'ams-status-pill ok';
        }
        if (facSessionCount) facSessionCount.textContent = '1 / 1';
        if (facSessionSub) facSessionSub.textContent = 'Completed';
      });
    }

    if (amsConfirmTransferBtn) {
      amsConfirmTransferBtn.addEventListener('click', () => {
        if (amsHandoverNote) amsHandoverNote.textContent = '✓ Handover sent to colleague';
        amsConfirmTransferBtn.textContent = 'Transferred ✓';
      });
    }

    if (amsSendBroadcastBtn) {
      amsSendBroadcastBtn.addEventListener('click', () => {
        if (broadcastStatusPill) broadcastStatusPill.textContent = 'Sent · 1,280';
      });
    }

    syncPlayControls();
    runSceneChoreography(0);
    if (!reducedMotion) scheduleNextScene();
  }

  // =========================================================================
  // EXPERIENCE 2: ANIMATED 1KLASS ECOSYSTEM ARCHITECTURE DIAGRAM
  // =========================================================================
  const ecoSection = document.getElementById('ecosystem');
  if (ecoSection) {
    const CX = 580;
    const CY = 280;
    const ISO_RATIO = 0.54;

    const ECO_MODULES = [
      { id: 'fees', title: 'Fee & Payment Management', desc: 'Structures, installments & dues ledger', sector: 'Academic & Finance', direction: 'Core \u21C4 Ledger', color: '#38bdf8', glow: 'rgba(56, 189, 248, 0.35)', angleDeg: -122, cardPos: { left: '19%', top: '13%' }, iconSvg: '<rect x="3" y="6" width="18" height="12" rx="2.5"/><path d="M3 10h18M7 15h4"/>' },
      { id: 'smart-attendance', title: 'Smart Attendance', desc: 'Daily, period & class-wise tracking', sector: 'Attendance & Cloud', direction: 'Biometric \u21C4 Core', color: '#10b981', glow: 'rgba(16, 185, 129, 0.35)', angleDeg: -58, cardPos: { left: '81%', top: '13%' }, iconSvg: '<rect x="3" y="4" width="18" height="18" rx="2.5"/><path d="M16 2v4M8 2v4M3 10h18M9 15l2 2 4-4"/>' },
      { id: 'geofence', title: 'Geofence Attendance', desc: 'Location-aware campus boundaries', sector: 'Attendance & Cloud', direction: 'GPS Perimeter \u2192 Core', color: '#14b8a6', glow: 'rgba(20, 184, 166, 0.35)', angleDeg: -18, cardPos: { left: '87%', top: '39%' }, iconSvg: '<path d="M12 21s-6-5.33-6-10a6 6 0 1 1 12 0c0 4.67-6 10-6 10z"/><circle cx="12" cy="11" r="2.2"/>' },
      { id: 'cloud', title: 'Cloud-Connected Access', desc: 'Always-synced institutional data', sector: 'Attendance & Cloud', direction: 'Multi-Region \u21C4 Core', color: '#0ea5e9', glow: 'rgba(14, 165, 233, 0.35)', angleDeg: 22, cardPos: { left: '87%', top: '66%' }, iconSvg: '<path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9z"/>' },
      { id: 'config', title: 'Campus Configuration', desc: 'Academic years, branches & policies', sector: 'Governance & Workspace', direction: 'Policy Engine \u2192 All', color: '#8b5cf6', glow: 'rgba(139, 92, 246, 0.35)', angleDeg: 64, cardPos: { left: '79%', top: '90%' }, iconSvg: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.604.852.997 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>' },
      { id: 'notifications', title: 'Notifications & Reminders', desc: 'Broadcasts, alerts & pending cues', sector: 'Governance & Workspace', direction: 'Core \u2192 Push / SMS', color: '#f59e0b', glow: 'rgba(245, 158, 11, 0.35)', angleDeg: 116, cardPos: { left: '21%', top: '90%' }, iconSvg: '<path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/>' },
      { id: 'workspace', title: 'Role-Based Workspace', desc: 'Admin, Faculty, Student & Parent views', sector: 'Governance & Workspace', direction: 'RBAC Guard \u21C4 Core', color: '#f43f5e', glow: 'rgba(244, 63, 94, 0.35)', angleDeg: 158, cardPos: { left: '13%', top: '66%' }, iconSvg: '<rect x="9" y="3" width="6" height="5" rx="1.2"/><rect x="3" y="16" width="6" height="5" rx="1.2"/><rect x="15" y="16" width="6" height="5" rx="1.2"/><path d="M12 8v4M6 16v-2a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v2"/>' },
      { id: 'student-info', title: 'Student Information', desc: 'Profiles, HTNO & academic records', sector: 'Academic & Finance', direction: 'SIS Vault \u21C4 Core', color: '#3b82f6', glow: 'rgba(59, 130, 246, 0.38)', angleDeg: -162, cardPos: { left: '13%', top: '39%' }, iconSvg: '<circle cx="12" cy="8" r="4"/><path d="M5 20a7 7 0 0 1 14 0"/>' }
    ];

    const SECTORS = [
      { startDeg: -185, endDeg: -92, fill: 'url(#klassSecFinanceGrad)', stroke: 'rgba(56, 189, 248, 0.35)' },
      { startDeg: -88, endDeg: 42, fill: 'url(#klassSecAttendanceGrad)', stroke: 'rgba(16, 185, 129, 0.35)' },
      { startDeg: 46, endDeg: 171, fill: 'url(#klassSecGovernanceGrad)', stroke: 'rgba(139, 92, 246, 0.35)' }
    ];

    const isoPoint = (radius, angleDeg) => {
      const rad = (angleDeg * Math.PI) / 180;
      return { x: CX + radius * Math.cos(rad), y: CY + radius * Math.sin(rad) * ISO_RATIO };
    };

    const createSvgEl = (tag, attrs = {}) => {
      const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
      Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v));
      return el;
    };

    const buildSectorWedgePath = (rInner, rOuter, startDeg, endDeg) => {
      const steps = 28;
      const ptsOuter = [];
      const ptsInner = [];
      for (let i = 0; i <= steps; i++) {
        const deg = startDeg + ((endDeg - startDeg) * i) / steps;
        ptsOuter.push(isoPoint(rOuter, deg));
        ptsInner.push(isoPoint(rInner, deg));
      }
      let d = `M ${ptsOuter[0].x.toFixed(1)} ${ptsOuter[0].y.toFixed(1)}`;
      for (let i = 1; i < ptsOuter.length; i++) d += ` L ${ptsOuter[i].x.toFixed(1)} ${ptsOuter[i].y.toFixed(1)}`;
      for (let i = ptsInner.length - 1; i >= 0; i--) d += ` L ${ptsInner[i].x.toFixed(1)} ${ptsInner[i].y.toFixed(1)}`;
      return `${d} Z`;
    };

    const layerSectors = document.getElementById('klass-layer-sectors');
    const layerCircuits = document.getElementById('klass-layer-circuits');
    const layerNodes = document.getElementById('klass-layer-nodes');
    const layerLeaders = document.getElementById('klass-layer-leaders');
    const cardsContainer = document.getElementById('klass-cards-layer');
    const mobileGrid = document.getElementById('klass-mobile-grid');
    const layerBlueprint = document.getElementById('klass-layer-blueprint');
    const coreGroup = document.getElementById('klass-core-group');
    const statusText = document.getElementById('klass-status-text');
    const telBar = document.getElementById('klass-telemetry');
    const telIcon = document.getElementById('klass-tel-icon');
    const telTitle = document.getElementById('klass-tel-title');
    const telSector = document.getElementById('klass-tel-sector');
    const telDesc = document.getElementById('klass-tel-desc');
    const telDirection = document.getElementById('klass-tel-direction');
    const autoTourBtn = document.getElementById('klass-autotour-btn');
    const autoTourLabel = document.getElementById('klass-autotour-label');
    const autoTourDot = document.getElementById('klass-autotour-dot');
    const replayBtn = document.getElementById('klass-replay-btn');

    const nodeRefs = {};
    const cardRefs = {};
    const mobileBtnRefs = {};
    let autoTourActive = true;
    let autoTourInterval = null;
    let autoTourIdx = 0;
    let ecoTimers = [];

    SECTORS.forEach((sec) => {
      const d = buildSectorWedgePath(122, 322, sec.startDeg, sec.endDeg);
      layerSectors.appendChild(createSvgEl('path', { d, transform: 'translate(0, 10)', fill: 'rgba(4, 9, 22, 0.85)', stroke: 'rgba(15, 23, 42, 0.9)', 'stroke-width': '1' }));
      layerSectors.appendChild(createSvgEl('path', { d, fill: sec.fill, stroke: sec.stroke, 'stroke-width': '1.2' }));
    });

    const activateModule = (id) => {
      const mod = ECO_MODULES.find((m) => m.id === id) || ECO_MODULES[0];
      ECO_MODULES.forEach((item) => {
        const isMatch = item.id === id;
        const n = nodeRefs[item.id];
        const c = cardRefs[item.id];
        const mb = mobileBtnRefs[item.id];
        n.group.classList.toggle('is-active', isMatch);
        n.group.classList.toggle('is-dimmed', !isMatch);
        n.topDiamond.setAttribute('fill', isMatch ? '#16274b' : '#0f1930');
        n.topDiamond.setAttribute('stroke-width', isMatch ? '2.4' : '1.5');
        n.flowLine.classList.toggle('fast-flow', isMatch);
        n.flowLine.setAttribute('stroke-opacity', isMatch ? '1' : '0.28');
        n.baseLine.setAttribute('stroke-opacity', isMatch ? '0.65' : '0.14');
        n.leaderLine.setAttribute('stroke-opacity', isMatch ? '0.9' : '0.22');
        n.leaderLine.setAttribute('stroke-width', isMatch ? '1.8' : '1.1');
        c.classList.toggle('is-active', isMatch);
        c.classList.toggle('is-dimmed', !isMatch);
        mb.classList.toggle('is-active', isMatch);
      });

      if (telBar) telBar.style.borderColor = mod.color;
      if (telIcon) {
        telIcon.style.color = mod.color;
        telIcon.style.borderColor = mod.color;
        telIcon.style.background = mod.glow;
        telIcon.innerHTML = `<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">${mod.iconSvg}</svg>`;
      }
      if (telTitle) telTitle.textContent = mod.title;
      if (telSector) {
        telSector.textContent = mod.sector;
        telSector.style.color = mod.color;
        telSector.style.borderColor = mod.color;
      }
      if (telDesc) telDesc.textContent = mod.desc;
      if (telDirection) telDirection.textContent = mod.direction;
    };

    const startAutoTour = () => {
      autoTourActive = true;
      if (autoTourLabel) autoTourLabel.textContent = 'Auto-Tour: ON';
      if (autoTourDot) autoTourDot.style.background = '#34d399';
      clearInterval(autoTourInterval);
      autoTourInterval = setInterval(() => {
        autoTourIdx = (autoTourIdx + 1) % ECO_MODULES.length;
        activateModule(ECO_MODULES[autoTourIdx].id);
      }, 2600);
    };

    const stopAutoTour = () => {
      autoTourActive = false;
      if (autoTourLabel) autoTourLabel.textContent = 'Auto-Tour: OFF';
      if (autoTourDot) autoTourDot.style.background = '#64748b';
      clearInterval(autoTourInterval);
    };

    autoTourBtn?.addEventListener('click', () => {
      if (autoTourActive) stopAutoTour();
      else startAutoTour();
    });

    ECO_MODULES.forEach((mod) => {
      const innerPt = isoPoint(104, mod.angleDeg);
      const midPt = isoPoint(175, mod.angleDeg);
      const nodePt = isoPoint(244, mod.angleDeg);
      const rimPt = isoPoint(335, mod.angleDeg);
      const spokeD = `M ${innerPt.x.toFixed(1)} ${innerPt.y.toFixed(1)} L ${midPt.x.toFixed(1)} ${midPt.y.toFixed(1)} L ${nodePt.x.toFixed(1)} ${nodePt.y.toFixed(1)}`;

      const baseLine = createSvgEl('path', { d: spokeD, fill: 'none', stroke: mod.color, 'stroke-width': '2', 'stroke-opacity': '0.24', 'stroke-linecap': 'round' });
      const flowLine = createSvgEl('path', { d: spokeD, fill: 'none', stroke: mod.color, 'stroke-width': '2.4', 'stroke-opacity': '0.88', 'stroke-linecap': 'round', class: 'klass-spoke-flow' });
      layerCircuits.appendChild(baseLine);
      layerCircuits.appendChild(flowLine);

      const nodeGroup = createSvgEl('g', { class: 'klass-iso-node', 'data-id': mod.id });
      const rx = 44;
      const ry = 24;
      const depth = 11;
      const nx = nodePt.x;
      const ny = nodePt.y;

      nodeGroup.appendChild(createSvgEl('path', { d: `M ${nx} ${ny - ry + 13} L ${nx + rx} ${ny + 13} L ${nx} ${ny + ry + 13} L ${nx - rx} ${ny + 13} Z`, fill: 'rgba(0, 0, 0, 0.68)', filter: 'url(#klassNodeGlow)' }));
      nodeGroup.appendChild(createSvgEl('path', { d: `M ${nx - rx} ${ny} L ${nx} ${ny + ry} L ${nx} ${ny + ry + depth} L ${nx - rx} ${ny + depth} Z`, fill: '#0a1224', stroke: mod.color, 'stroke-opacity': '0.55', 'stroke-width': '1' }));
      nodeGroup.appendChild(createSvgEl('path', { d: `M ${nx + rx} ${ny} L ${nx} ${ny + ry} L ${nx} ${ny + ry + depth} L ${nx + rx} ${ny + depth} Z`, fill: '#070d1a', stroke: mod.color, 'stroke-opacity': '0.4', 'stroke-width': '1' }));
      const topDiamond = createSvgEl('path', { d: `M ${nx} ${ny - ry} L ${nx + rx} ${ny} L ${nx} ${ny + ry} L ${nx - rx} ${ny} Z`, fill: '#0f1930', stroke: mod.color, 'stroke-width': '1.6' });
      nodeGroup.appendChild(topDiamond);

      const iconHolder = createSvgEl('g', { transform: `translate(${(nx - 10).toFixed(1)}, ${(ny - 10).toFixed(1)}) scale(0.84)`, fill: 'none', stroke: mod.color, 'stroke-width': '2', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
      iconHolder.innerHTML = mod.iconSvg;
      nodeGroup.appendChild(iconHolder);
      layerNodes.appendChild(nodeGroup);

      const cardX = (parseFloat(mod.cardPos.left) / 100) * 1160;
      const cardY = (parseFloat(mod.cardPos.top) / 100) * 560;
      const elbowX = cardX < CX ? cardX + 115 : cardX - 115;
      const leaderLine = createSvgEl('polyline', { points: `${nx.toFixed(1)},${(ny - 6).toFixed(1)} ${rimPt.x.toFixed(1)},${rimPt.y.toFixed(1)} ${elbowX.toFixed(1)},${cardY.toFixed(1)}`, fill: 'none', stroke: mod.color, 'stroke-width': '1.2', 'stroke-opacity': '0.36', 'stroke-dasharray': '3 4' });
      layerLeaders.appendChild(leaderLine);
      layerLeaders.appendChild(createSvgEl('circle', { cx: rimPt.x.toFixed(1), cy: rimPt.y.toFixed(1), r: '3', fill: mod.color }));

      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'klass-module-card';
      card.style.left = mod.cardPos.left;
      card.style.top = mod.cardPos.top;
      card.style.setProperty('--mod-color', mod.color);
      card.style.setProperty('--mod-glow', mod.glow);
      card.innerHTML = `<div class="klass-mod-icon"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${mod.iconSvg}</svg></div><div class="klass-mod-text"><div class="klass-mod-title">${mod.title}</div><div class="klass-mod-desc">${mod.desc}</div></div>`;
      cardsContainer.appendChild(card);

      const mBtn = document.createElement('button');
      mBtn.type = 'button';
      mBtn.className = 'klass-mobile-chip';
      mBtn.style.setProperty('--mod-color', mod.color);
      mBtn.innerHTML = `<span style="color:${mod.color};display:flex;"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${mod.iconSvg}</svg></span><span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${mod.title}</span>`;
      mobileGrid.appendChild(mBtn);

      nodeRefs[mod.id] = { group: nodeGroup, topDiamond, flowLine, baseLine, leaderLine };
      cardRefs[mod.id] = card;
      mobileBtnRefs[mod.id] = mBtn;

      const handleSelect = () => {
        stopAutoTour();
        activateModule(mod.id);
      };
      nodeGroup.addEventListener('mouseenter', handleSelect);
      nodeGroup.addEventListener('click', handleSelect);
      card.addEventListener('mouseenter', handleSelect);
      card.addEventListener('click', handleSelect);
      mBtn.addEventListener('click', handleSelect);
    });

    const forceShowAllElements = () => {
      [layerBlueprint, layerSectors, layerCircuits, layerLeaders, coreGroup, telBar].forEach((el) => el?.classList.add('is-visible'));
      ECO_MODULES.forEach((m) => {
        nodeRefs[m.id].group.classList.add('is-visible');
        cardRefs[m.id].classList.add('is-visible');
      });
    };

    const startBubbleToDiagramSequence = () => {
      ecoTimers.forEach((t) => clearTimeout(t));
      ecoTimers = [];
      clearInterval(autoTourInterval);

      if (reducedMotion) {
        forceShowAllElements();
        if (statusText) statusText.textContent = 'ALL 8 INSTITUTIONAL MODULES IN SYNC';
        activateModule(ECO_MODULES[0].id);
        return;
      }

      if (statusText) statusText.textContent = 'PHASE 1 \u2022 FLOATING DATA BUBBLES';
      [layerBlueprint, layerSectors, layerCircuits, layerLeaders, coreGroup, telBar].forEach((el) => el?.classList.remove('is-visible'));
      ECO_MODULES.forEach((m) => {
        nodeRefs[m.id].group.classList.remove('is-visible', 'is-active', 'is-dimmed');
        cardRefs[m.id].classList.remove('is-visible', 'is-active', 'is-dimmed');
      });

      window.__klassEcoPhase = 'vortex';
      ecoTimers.push(setTimeout(() => {
        if (statusText) statusText.textContent = 'PHASE 2 \u2022 VORTEX CONVERGENCE INTO CORE';
        window.klassBg?.triggerRipple?.(window.innerWidth * 0.5, window.innerHeight * 0.52);
      }, 450));

      ecoTimers.push(setTimeout(() => {
        window.__klassEcoPhase = 'assembling';
        if (statusText) statusText.textContent = 'PHASE 3 \u2022 DEPLOYING ISOMETRIC ARCHITECTURE';
        coreGroup?.classList.add('is-visible');
        layerBlueprint?.classList.add('is-visible');
        layerSectors?.classList.add('is-visible');
      }, 950));

      ecoTimers.push(setTimeout(() => {
        layerCircuits?.classList.add('is-visible');
        layerLeaders?.classList.add('is-visible');
      }, 1250));

      ECO_MODULES.forEach((mod, idx) => {
        ecoTimers.push(setTimeout(() => {
          nodeRefs[mod.id].group.classList.add('is-visible');
          cardRefs[mod.id].classList.add('is-visible');
        }, 1350 + idx * 75));
      });

      ecoTimers.push(setTimeout(() => {
        window.__klassEcoPhase = 'ready';
        forceShowAllElements();
        if (statusText) statusText.textContent = 'ALL 8 INSTITUTIONAL MODULES IN SYNC';
        activateModule(ECO_MODULES[0].id);
        startAutoTour();
      }, 2100));
    };

    replayBtn?.addEventListener('click', startBubbleToDiagramSequence);

    let hasTriggeredEco = false;
    if ('IntersectionObserver' in window) {
      const ecoObs = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && !hasTriggeredEco) {
            hasTriggeredEco = true;
            startBubbleToDiagramSequence();
          }
        });
      }, { threshold: 0.18 });
      ecoObs.observe(ecoSection);
    } else {
      startBubbleToDiagramSequence();
    }
  }

  // =========================================================================
  // STANDARD TO SCALE: 3D INTERACTIVE PLANS & DEPLOYMENT TRACK (#scale)
  // =========================================================================
  const scrollRunway = document.getElementById('scale');
  const deckViewport = document.getElementById('deckViewport');
  const deckTrack = document.getElementById('deckTrack');
  if (scrollRunway && deckViewport && deckTrack) {
    const TRACK_CARDS = [
      {
        planKey: 'Standard Plan',
        badge: '01 / STANDARD PLAN',
        pillLabel: 'Single Campus',
        title: 'Standard',
        subtitle: 'Supporting a single campus or institution.',
        fit: 'Purpose-built for single campuses and standalone institutions launching unified Academics, Finance, Operations, Enrollment, and People on a fast, fully managed cloud deployment.',
        accent: '#2563EB',
        soft: 'rgba(37, 99, 235, 0.14)',
        exploreCta: 'Explore Standard',
        bookCta: 'Book Standard Demo →',
        pillars: ['Academics', 'Finance', 'Operations', 'Enrollment', 'People'],
        highlights: [
          'Single-campus & standalone institution setup',
          'Complete 5-pillar 1klass OS out of the box',
          'Managed cloud infrastructure with zero server overhead',
          'Rapid onboarding in weeks with guided data migration'
        ],
        deploymentNote: 'Fully managed cloud SaaS deployment designed for single-campus colleges and standalone institutions to go live rapidly with zero server maintenance.'
      },
      {
        planKey: 'Growth Plan',
        badge: '02 / GROWTH PLAN',
        pillLabel: 'Multi-Campus',
        title: 'Growth',
        subtitle: 'Supports multi-campus and multi-institution groups.',
        fit: 'Engineered for multi-campus networks, trusts, and sister institutions needing centralized oversight alongside campus-level academic and administrative autonomy.',
        accent: '#059669',
        soft: 'rgba(5, 150, 105, 0.14)',
        exploreCta: 'Explore Growth',
        bookCta: 'Book Growth Demo →',
        pillars: ['Academics', 'Finance', 'Operations', 'Enrollment', 'People'],
        highlights: [
          'Unified multi-campus & multi-institution hierarchy',
          'Cross-campus admissions, fee rollups & consolidated reporting',
          'Shared faculty & centralized academic governance',
          'Role-based access controls per campus & department'
        ],
        deploymentNote: 'Multi-campus command architecture allowing educational trusts and institutional groups to run shared governance while preserving campus-level autonomy.'
      },
      {
        planKey: 'Scale Plan',
        badge: '03 / SCALE PLAN',
        pillLabel: 'Full Control & Custom',
        title: 'Scale',
        subtitle: 'Fully customized — their data, their control.',
        fit: 'Bespoke enterprise architecture for large universities and flagship institutions requiring complete customization, sovereign data ownership, and full infrastructure control.',
        accent: '#7C3AED',
        soft: 'rgba(124, 58, 237, 0.14)',
        exploreCta: 'Explore Scale',
        bookCta: 'Book Scale Demo →',
        pillars: ['Academics', 'Finance', 'Operations', 'Enrollment', 'People'],
        highlights: [
          'Full workflow, UI & module customization tailored to your rules',
          'Their Data, Their Control — dedicated cloud or on-premise VPC hosting',
          'Custom ERP, LMS, biometric & payment gateway APIs',
          'Dedicated solution architects, custom SLAs & white-label branding'
        ],
        deploymentNote: 'Sovereign enterprise deployment offering dedicated VPC or on-premise hosting, bespoke workflow engineering, and complete institutional ownership over data and infrastructure.'
      }
    ];

    const headlineLeft = document.getElementById('headlinePartLeft');
    const headlineRight = document.getElementById('headlinePartRight');
    const headlineCenterTag = document.getElementById('headlineCenterTag');
    const headlineSubcopy = document.getElementById('headlineSubcopy');
    const scrubProgressBar = document.getElementById('scrubProgressBar');
    const activeCardCounter = document.getElementById('activeCardCounter');
    const focusedCardLabel = document.getElementById('focusedCardLabel');
    const cardDotsContainer = document.getElementById('cardDots');
    const jumpBtns = Array.from(document.querySelectorAll('.jump-btn[data-jump-index]'));

    let currentPos = 0;
    let targetPos = 0;
    let isSyncingScroll = false;
    let isDragging = false;
    let dragStartX = 0;
    let dragStartPos = 0;
    let didDragMove = false;
    const maxPos = TRACK_CARDS.length - 1;
    const clampPos = (v) => Math.max(0, Math.min(maxPos, v));

    deckTrack.innerHTML = TRACK_CARDS.map((card, idx) => `
      <article id="track-card-${idx}" class="track-card" data-index="${idx}" style="--card-accent:${card.accent};--card-soft:${card.soft}">
        <div>
          <div class="track-card-head">
            <span class="track-badge">${card.badge}</span>
            <span class="track-pill">${card.pillLabel}</span>
          </div>
          <h3>${card.title}</h3>
          <p class="track-sub">${card.subtitle}</p>
          <p class="track-fit">${card.fit}</p>
          <ul class="track-bullets">${card.highlights.map((h) => `<li><i aria-hidden="true"></i><span>${h}</span></li>`).join('')}</ul>
        </div>
        <div>
          <div class="track-pillars">${card.pillars.map((p) => `<span>${p}</span>`).join('')}</div>
          <div class="track-card-foot">
            <button type="button" class="cockpit-btn-ghost" data-card-action="details" data-card-idx="${idx}">${card.exploreCta}</button>
            <button type="button" class="track-btn-accent" data-card-action="demo" data-card-idx="${idx}">${card.bookCta}</button>
          </div>
        </div>
      </article>
    `).join('');

    cardDotsContainer.innerHTML = TRACK_CARDS.map((c, idx) => `<button type="button" class="card-dot ${idx === 0 ? 'is-active' : ''}" aria-label="Go to ${c.title} Plan" data-dot-idx="${idx}"></button>`).join('');

    const INTRO_SPLIT = 0.24; // First 24% of #scale scroll: plasma wave forms grid, then content rises

    const getRunwayProgress = () => {
      const top = scrollRunway.getBoundingClientRect().top + window.scrollY;
      const span = Math.max(1, scrollRunway.offsetHeight - window.innerHeight);
      return Math.max(0, Math.min(1, (window.scrollY - top) / span));
    };

    const syncFromPageScroll = () => {
      if (isSyncingScroll) return;
      const progress = getRunwayProgress();
      const deckProg = Math.max(0, Math.min(1, (progress - INTRO_SPLIT) / (1 - INTRO_SPLIT)));
      targetPos = deckProg * maxPos;
    };

    const syncPageScrollToPos = (pos) => {
      const top = scrollRunway.getBoundingClientRect().top + window.scrollY;
      const span = Math.max(1, scrollRunway.offsetHeight - window.innerHeight);
      const deckProg = clampPos(pos) / maxPos;
      const desiredY = top + (INTRO_SPLIT + deckProg * (1 - INTRO_SPLIT)) * span;
      isSyncingScroll = true;
      window.scrollTo({ top: desiredY, behavior: 'auto' });
      scheduleDeckTick();
      requestAnimationFrame(() => { isSyncingScroll = false; });
    };

    const jumpToCard = (idx) => {
      const clamped = clampPos(idx);
      targetPos = clamped;
      syncPageScrollToPos(clamped);
    };

    const renderTrackFrame = (pos) => {
      const vw = deckViewport.clientWidth || window.innerWidth;
      const spacing = Math.min(460, Math.max(290, vw * 0.36));
      const focused = Math.round(clampPos(pos));

      TRACK_CARDS.forEach((_, idx) => {
        const el = document.getElementById(`track-card-${idx}`);
        if (!el) return;
        const delta = idx - pos;
        const abs = Math.abs(delta);
        const tx = delta * spacing;
        const tz = reducedMotion ? 0 : -Math.min(240, abs * 100);
        const ty = reducedMotion ? 0 : Math.min(22, abs * abs * 8);
        const ry = reducedMotion ? 0 : Math.max(-22, Math.min(22, -delta * 14));
        const sc = reducedMotion ? 1 : Math.max(0.82, 1 - abs * 0.095);
        const op = abs > 2.2 ? 0 : Math.max(0.24, 1 - abs * 0.34);
        el.style.transform = `translate3d(calc(-50% + ${tx}px), calc(-50% + ${ty}px), ${tz}px) rotateY(${ry}deg) scale(${sc})`;
        el.style.opacity = op.toFixed(3);
        el.style.zIndex = String(Math.round(50 - abs * 14));
        el.style.pointerEvents = abs < 1.35 ? 'auto' : 'none';
        el.classList.toggle('is-focused', idx === focused);
      });

      const pct = (clampPos(pos) / Math.max(1, maxPos)) * 100;
      if (scrubProgressBar) scrubProgressBar.style.width = `${pct.toFixed(1)}%`;
      if (activeCardCounter) activeCardCounter.textContent = `0${focused + 1} / 0${TRACK_CARDS.length}`;
      if (focusedCardLabel) focusedCardLabel.textContent = `${TRACK_CARDS[focused].badge} — ${TRACK_CARDS[focused].pillLabel.toUpperCase()}`;

      cardDotsContainer.querySelectorAll('.card-dot').forEach((d, i) => d.classList.toggle('is-active', i === focused));
      jumpBtns.forEach((b) => b.classList.toggle('is-active', Number(b.dataset.jumpIndex) === focused));

      const prog = clampPos(pos) / Math.max(1, maxPos);
      if (!reducedMotion && headlineLeft && headlineRight) {
        const split = prog * Math.min(200, window.innerWidth * 0.15);
        const fade = Math.max(0.24, 1 - prog * 0.72);
        headlineLeft.style.transform = `translate3d(${-split}px, ${prog * -6}px, 0)`;
        headlineRight.style.transform = `translate3d(${split}px, ${prog * -6}px, 0)`;
        headlineLeft.style.opacity = fade.toFixed(3);
        headlineRight.style.opacity = fade.toFixed(3);
        if (headlineCenterTag) headlineCenterTag.style.opacity = Math.max(0.35, 1 - prog * 0.6).toFixed(3);
        if (headlineSubcopy) headlineSubcopy.style.opacity = Math.max(0.35, 1 - prog * 0.65).toFixed(3);
      }
    };

    let deckRafId = null;
    const isScaleNearViewport = () => {
      const r = scrollRunway.getBoundingClientRect();
      return r.bottom > -200 && r.top < window.innerHeight + 200;
    };

    const scheduleDeckTick = () => {
      if (!deckRafId) {
        deckRafId = requestAnimationFrame(tickDeck);
      }
    };

    const tickDeck = () => {
      deckRafId = null;
      currentPos += (targetPos - currentPos) * (reducedMotion ? 1 : 0.085);
      const settled = Math.abs(targetPos - currentPos) < 0.0008;
      if (settled) currentPos = targetPos;
      renderTrackFrame(currentPos);
      if (!settled || isScaleNearViewport()) {
        scheduleDeckTick();
      }
    };

    let scaleScrollTicking = false;
    window.addEventListener('scroll', () => {
      if (!scaleScrollTicking) {
        requestAnimationFrame(() => {
          syncFromPageScroll();
          scheduleDeckTick();
          scaleScrollTicking = false;
        });
        scaleScrollTicking = true;
      }
    }, { passive: true });
    window.addEventListener('resize', () => {
      renderTrackFrame(currentPos);
      scheduleDeckTick();
    }, { passive: true });

    jumpBtns.forEach((b) => b.addEventListener('click', () => jumpToCard(Number(b.dataset.jumpIndex))));
    cardDotsContainer.addEventListener('click', (e) => {
      const d = e.target.closest('[data-dot-idx]');
      if (d) jumpToCard(Number(d.dataset.dotIdx));
    });
    document.getElementById('prevCardBtn')?.addEventListener('click', () => jumpToCard(Math.round(targetPos) - 1));
    document.getElementById('nextCardBtn')?.addEventListener('click', () => jumpToCard(Math.round(targetPos) + 1));

    deckViewport.addEventListener('wheel', (e) => {
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY) && Math.abs(e.deltaX) > 4) {
        e.preventDefault();
        targetPos = clampPos(targetPos + e.deltaX / 240);
        syncPageScrollToPos(targetPos);
      }
    }, { passive: false });

    deckViewport.addEventListener('pointerdown', (e) => {
      if (e.target.closest('button')) return;
      isDragging = true;
      didDragMove = false;
      dragStartX = e.clientX;
      dragStartPos = targetPos;
      deckViewport.classList.add('is-dragging');
      deckViewport.setPointerCapture(e.pointerId);
    });
    deckViewport.addEventListener('pointermove', (e) => {
      if (!isDragging) return;
      const dx = e.clientX - dragStartX;
      if (Math.abs(dx) > 6) didDragMove = true;
      const cw = Math.min(420, deckViewport.clientWidth * 0.75 || 360);
      targetPos = clampPos(dragStartPos - dx / cw);
      syncPageScrollToPos(targetPos);
    });
    const endDeckDrag = (e) => {
      if (!isDragging) return;
      isDragging = false;
      deckViewport.classList.remove('is-dragging');
      if (deckViewport.hasPointerCapture?.(e.pointerId)) deckViewport.releasePointerCapture(e.pointerId);
      targetPos = Math.round(targetPos);
      syncPageScrollToPos(targetPos);
    };
    deckViewport.addEventListener('pointerup', endDeckDrag);
    deckViewport.addEventListener('pointercancel', endDeckDrag);
    deckViewport.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') { e.preventDefault(); jumpToCard(Math.round(targetPos) + 1); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); jumpToCard(Math.round(targetPos) - 1); }
    });

    // Modal wiring
    const actionModal = document.getElementById('actionModal');
    const modalDetailsView = document.getElementById('modalDetailsView');
    const modalDemoView = document.getElementById('modalDemoView');
    const tabDetailsBtn = document.getElementById('tabDetailsBtn');
    const tabDemoBtn = document.getElementById('tabDemoBtn');
    const planSelectInput = document.getElementById('planSelectInput');

    const switchModalTab = (tab) => {
      const isDetails = tab === 'details';
      if (modalDetailsView) modalDetailsView.hidden = !isDetails;
      if (modalDemoView) modalDemoView.hidden = isDetails;
      tabDetailsBtn?.classList.toggle('is-active', isDetails);
      tabDemoBtn?.classList.toggle('is-active', !isDetails);
    };

    const syncPlanLabel = (name) => {
      const l = document.getElementById('formSelectedPlanLabel');
      const c = document.getElementById('confirmedPlanText');
      if (l) l.textContent = name;
      if (c) c.textContent = name;
    };

    const openActionModal = (idx, tab = 'details') => {
      const card = TRACK_CARDS[idx] || TRACK_CARDS[0];
      document.getElementById('modalPlanBadge').textContent = `${card.badge} • ${card.pillLabel.toUpperCase()}`;
      document.getElementById('modalTitle').textContent = `${card.title} Plan`;
      document.getElementById('modalFit').textContent = `${card.subtitle} ${card.fit}`;
      document.getElementById('modalHighlightsList').innerHTML = card.highlights.map((h) => `<li><i style="background:${card.accent}"></i><span>${h}</span></li>`).join('');
      document.getElementById('modalDeploymentNote').textContent = card.deploymentNote;
      if (planSelectInput) planSelectInput.value = card.planKey;
      syncPlanLabel(card.planKey);
      document.getElementById('modalFormContainer').hidden = false;
      document.getElementById('modalSuccessContainer').hidden = true;
      switchModalTab(tab);
      if (actionModal) actionModal.hidden = false;
    };

    const closeActionModal = () => { if (actionModal) actionModal.hidden = true; };

    deckTrack.addEventListener('click', (e) => {
      const actionBtn = e.target.closest('[data-card-action]');
      if (actionBtn) {
        e.stopPropagation();
        openActionModal(Number(actionBtn.dataset.cardIdx), actionBtn.dataset.cardAction);
        return;
      }
      const cardEl = e.target.closest('.track-card');
      if (cardEl && !didDragMove) {
        const idx = Number(cardEl.dataset.index);
        if (idx !== Math.round(currentPos)) jumpToCard(idx);
        else openActionModal(idx, 'details');
      }
    });

    document.getElementById('plansTopBookBtn')?.addEventListener('click', () => openActionModal(Math.round(clampPos(currentPos)), 'demo'));
    document.getElementById('closeActionModalBtn')?.addEventListener('click', closeActionModal);
    document.getElementById('modalCloseFooterBtn')?.addEventListener('click', closeActionModal);
    document.getElementById('modalSuccessCloseBtn')?.addEventListener('click', closeActionModal);
    document.getElementById('modalSwitchToDemoBtn')?.addEventListener('click', () => switchModalTab('demo'));
    tabDetailsBtn?.addEventListener('click', () => switchModalTab('details'));
    tabDemoBtn?.addEventListener('click', () => switchModalTab('demo'));
    planSelectInput?.addEventListener('change', (e) => syncPlanLabel(e.target.value));
    actionModal?.addEventListener('click', (e) => { if (e.target === actionModal) closeActionModal(); });
    document.getElementById('plansDemoForm')?.addEventListener('submit', (e) => {
      e.preventDefault();
      document.getElementById('modalFormContainer').hidden = true;
      document.getElementById('modalSuccessContainer').hidden = false;
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && actionModal && !actionModal.hidden) closeActionModal();
    });

    syncFromPageScroll();
    renderTrackFrame(0);
    requestAnimationFrame(tickDeck);

    // Delayed Content Rise for #scale (waits for #klass-particle-canvas plasma grid sweep)
    const plansStageContent = document.getElementById('plansStageContent');
    if (plansStageContent) {
      const easeOutExpo = (x) => (x === 1 ? 1 : 1 - Math.pow(2, -10 * x));
      const syncContentEntrance = () => {
        const prog = getRunwayProgress();
        if (reducedMotion) {
          plansStageContent.style.opacity = '1';
          plansStageContent.style.transform = 'none';
          plansStageContent.style.pointerEvents = 'auto';
          return;
        }
        const contentT = Math.max(0, Math.min(1, (prog - INTRO_SPLIT * 0.55) / (INTRO_SPLIT * 0.45)));
        const eased = easeOutExpo(contentT);
        const ty = (1 - eased) * 84;
        const sc = 0.96 + eased * 0.04;
        plansStageContent.style.opacity = eased.toFixed(3);
        plansStageContent.style.transform = `translate3d(0, ${ty.toFixed(1)}px, 0) scale(${sc.toFixed(4)})`;
        plansStageContent.style.pointerEvents = contentT > 0.2 ? 'auto' : 'none';
      };

      window.addEventListener('scroll', () => {
        requestAnimationFrame(syncContentEntrance);
      }, { passive: true });
      window.addEventListener('resize', syncContentEntrance, { passive: true });
      syncContentEntrance();
    }
  }
})();
