(() => {
  'use strict';

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(pointer: fine)').matches;

  // Stagger attendance matrix cells & count up hero KPIs
  document.querySelectorAll('.att-matrix .cell').forEach((cell, idx) => {
    cell.style.transitionDelay = `${Math.min(idx * 18, 360)}ms`;
  });

  if (!reducedMotion) {
    document.querySelectorAll('[data-count]').forEach((el) => {
      const target = parseFloat(el.dataset.count);
      const decimals = parseInt(el.dataset.decimals || '0', 10);
      const suffix = el.dataset.suffix || '';
      if (Number.isNaN(target)) return;

      const duration = 900;
      const start = performance.now();
      const step = (now) => {
        const progress = Math.min((now - start) / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 3);
        el.textContent = `${(target * eased).toFixed(decimals)}${suffix}`;
        if (progress < 1) requestAnimationFrame(step);
      };
      window.setTimeout(() => requestAnimationFrame(step), 420);
    });
  }

  // Dynamic footer year
  const yearEl = document.getElementById('year');
  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }

  // Sticky header scroll state
  const header = document.getElementById('siteHeader');
  const syncHeader = () => {
    if (!header) return;
    header.classList.toggle('scrolled', window.scrollY > 18);
  };
  syncHeader();
  window.addEventListener('scroll', syncHeader, { passive: true });

  // Mobile navigation
  const menuToggle = document.getElementById('menuToggle');
  const navLinks = document.getElementById('navLinks');

  const closeMenu = () => {
    if (!menuToggle || !navLinks) return;
    navLinks.classList.remove('open');
    menuToggle.setAttribute('aria-expanded', 'false');
  };

  if (menuToggle && navLinks) {
    menuToggle.addEventListener('click', () => {
      const isOpen = navLinks.classList.toggle('open');
      menuToggle.setAttribute('aria-expanded', String(isOpen));
    });

    navLinks.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', closeMenu);
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && navLinks.classList.contains('open')) {
        closeMenu();
        menuToggle.focus();
      }
    });
  }

  // Scroll reveal observer
  const revealEls = document.querySelectorAll('.reveal');
  if (!reducedMotion && 'IntersectionObserver' in window) {
    const revealObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -36px 0px' }
    );
    revealEls.forEach((el) => revealObserver.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add('visible'));
  }

  // Active nav indicator based on visible section
  const navAnchors = Array.from(document.querySelectorAll('.nav-links a[data-nav]'));
  const sections = navAnchors
    .map((a) => document.getElementById(a.getAttribute('href').slice(1)))
    .filter(Boolean);

  if (sections.length && 'IntersectionObserver' in window) {
    const navObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const id = entry.target.id;
          navAnchors.forEach((a) => {
            a.classList.toggle('active', a.dataset.nav === id);
          });
        });
      },
      { rootMargin: '-38% 0px -52% 0px' }
    );
    sections.forEach((sec) => navObserver.observe(sec));
  }

  // Subtle pointer tilt + layered floating parallax for hero dashboard (desktop fine-pointer only)
  const heroVisual = document.getElementById('heroVisual');
  const heroDashboard = document.getElementById('heroDashboard');
  const heroFloatTop = document.getElementById('heroFloatTop');
  const heroFloatBottom = document.getElementById('heroFloatBottom');
  if (heroVisual && heroDashboard && finePointer && !reducedMotion && window.innerWidth >= 1024) {
    heroVisual.addEventListener('mousemove', (e) => {
      const rect = heroVisual.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width - 0.5;
      const y = (e.clientY - rect.top) / rect.height - 0.5;
      heroDashboard.style.transform = `rotateY(${(-5 + x * 8).toFixed(2)}deg) rotateX(${(2 - y * 6).toFixed(2)}deg)`;
      if (heroFloatTop) heroFloatTop.style.transform = `translate3d(${(x * 12).toFixed(1)}px, ${(y * 8).toFixed(1)}px, 0)`;
      if (heroFloatBottom) heroFloatBottom.style.transform = `translate3d(${(-x * 10).toFixed(1)}px, ${(-y * 8).toFixed(1)}px, 0)`;
    });

    heroVisual.addEventListener('mouseleave', () => {
      heroDashboard.style.transform = 'rotateY(-5deg) rotateX(2deg)';
      if (heroFloatTop) heroFloatTop.style.transform = 'translate3d(0, 0, 0)';
      if (heroFloatBottom) heroFloatBottom.style.transform = 'translate3d(0, 0, 0)';
    });
  }

  // Interactive Hero Dashboard Sidebar & Bar Chart Tooltip
  const heroNavItems = document.querySelectorAll('.dash-nav-item[data-hero-nav]');
  heroNavItems.forEach((btn) => {
    btn.addEventListener('click', () => {
      heroNavItems.forEach((b) => b.classList.toggle('active', b === btn));
    });
  });

  const heroBarChart = document.getElementById('heroBarChart');
  const heroBarTooltip = document.getElementById('heroBarTooltip');
  const heroBarCols = document.querySelectorAll('#heroBarChart .bar-col[data-dept]');
  if (heroBarChart && heroBarTooltip && heroBarCols.length) {
    const showBarTip = (col) => {
      const dept = col.dataset.dept || '';
      const val = col.dataset.val || '';
      const chartRect = heroBarChart.getBoundingClientRect();
      const colRect = col.getBoundingClientRect();
      const leftPct = ((colRect.left - chartRect.left + colRect.width / 2) / chartRect.width) * 100;
      heroBarTooltip.textContent = `${dept} · ${val}`;
      heroBarTooltip.style.left = `${Math.max(14, Math.min(86, leftPct)).toFixed(1)}%`;
      heroBarTooltip.classList.add('show');
    };

    const hideBarTip = () => heroBarTooltip.classList.remove('show');

    heroBarCols.forEach((col) => {
      col.addEventListener('mouseenter', () => showBarTip(col));
      col.addEventListener('focus', () => showBarTip(col));
      col.addEventListener('mouseleave', hideBarTip);
      col.addEventListener('blur', hideBarTip);
    });
  }

  // Connected Campus Ecosystem switcher
  const ecoData = {
    admin: {
      badge: 'Core Hub · Administration',
      title: 'Unified Institutional Control',
      desc: 'Configure academic years, departments, user access, and instant account recovery from a single administrative layer.',
      points: [
        'Role-aware access for Staff, Students & Parents',
        'Department & section-level configuration',
        'Instant admin-assisted password reset support'
      ]
    },
    faculty: {
      badge: 'Core Hub · Faculty',
      title: 'Streamlined Teaching Workflows',
      desc: 'Equip faculty with daily timetables, teaching diaries, attendance marking, and extra class logging in one workspace.',
      points: [
        'Today’s classes and period-wise schedules',
        'Structured teaching diary entries',
        'Pending attendance visibility & reminders'
      ]
    },
    students: {
      badge: 'Core Hub · Students',
      title: 'Organized Student Records',
      desc: 'Keep student profiles, roll numbers (HTNO), department enrollments, and academic attendance records aligned.',
      points: [
        'Centralized student enrollment profiles',
        'Unified Student / Staff email sign-in',
        'Clear attendance & fee status visibility'
      ]
    },
    attendance: {
      badge: 'Core Hub · Attendance',
      title: 'Accurate Daily & Class Tracking',
      desc: 'Record daily attendance, monitor class-wise participation, and support location-aware campus zones.',
      points: [
        'Daily & period-level attendance logs',
        'Class and department summaries',
        'Configurable campus geofence boundaries'
      ]
    },
    fees: {
      badge: 'Core Hub · Fees',
      title: 'Transparent Fee Operations',
      desc: 'Track tuition, lab, and exam fee categories alongside installment schedules and paid vs. pending balances.',
      points: [
        'Structured fee categories & installments',
        'Student-level fee history & receipts',
        'Administrative collection summaries'
      ]
    },
    operations: {
      badge: 'Core Hub · Campus Operations',
      title: 'Connected Campus & Parent Portal',
      desc: 'Bridge departments, campus policies, and parent communication with dedicated roll-number portal access.',
      points: [
        'Dedicated Parent Portal (HTNO + mobile)',
        'Consistent multi-device web experience',
        'Export-ready operational reporting'
      ]
    }
  };

  const ecoNodes = document.querySelectorAll('.eco-node');
  const ecoBadge = document.getElementById('ecoBadge');
  const ecoTitle = document.getElementById('ecoTitle');
  const ecoDesc = document.getElementById('ecoDesc');
  const ecoPoints = document.getElementById('ecoPoints');
  const ecoCard = document.getElementById('ecoDetailCard');

  ecoNodes.forEach((node) => {
    node.addEventListener('click', () => {
      const key = node.dataset.eco;
      const item = ecoData[key];
      if (!item || !ecoCard) return;

      ecoNodes.forEach((n) => {
        const active = n === node;
        n.classList.toggle('active', active);
        n.setAttribute('aria-selected', String(active));
      });

      ecoCard.style.opacity = '0.6';
      ecoCard.style.transform = 'translateY(4px)';

      window.setTimeout(() => {
        if (ecoBadge) ecoBadge.textContent = item.badge;
        if (ecoTitle) ecoTitle.textContent = item.title;
        if (ecoDesc) ecoDesc.textContent = item.desc;
        if (ecoPoints) {
          ecoPoints.innerHTML = item.points.map((pt) => `<li>${pt}</li>`).join('');
        }
        ecoCard.style.opacity = '1';
        ecoCard.style.transform = 'translateY(0)';
      }, reducedMotion ? 0 : 120);
    });
  });

  // Attendance tab switcher
  const attMeta = {
    daily: {
      title: 'Daily Attendance Grid',
      sub: 'Sample view · CSE Section A',
      chip: '38 / 42 Present'
    },
    pending: {
      title: 'Pending Attendance Queue',
      sub: 'Faculty follow-up view',
      chip: '2 Pending'
    },
    geofence: {
      title: 'Campus Geofence Zone',
      sub: 'Location-aware policy preview',
      chip: 'Zone Configured'
    }
  };

  const attTabs = document.querySelectorAll('[data-att-tab]');
  const attPanels = document.querySelectorAll('[data-att-panel]');
  const attTitle = document.getElementById('attPreviewTitle');
  const attSub = document.getElementById('attPreviewSub');
  const attChip = document.getElementById('attPreviewChip');

  attTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const key = tab.dataset.attTab;
      attTabs.forEach((t) => {
        const active = t === tab;
        t.classList.toggle('active', active);
        t.setAttribute('aria-selected', String(active));
      });
      attPanels.forEach((panel) => {
        const match = panel.dataset.attPanel === key;
        panel.hidden = !match;
        panel.classList.toggle('active', match);
      });
      const meta = attMeta[key];
      if (meta) {
        if (attTitle) attTitle.textContent = meta.title;
        if (attSub) attSub.textContent = meta.sub;
        if (attChip) attChip.textContent = meta.chip;
      }
    });
  });

  // Faculty workspace tab switcher
  const facTabs = document.querySelectorAll('[data-fac-tab]');
  const facPanels = document.querySelectorAll('[data-fac-panel]');

  facTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const key = tab.dataset.facTab;
      facTabs.forEach((t) => {
        const active = t === tab;
        t.classList.toggle('active', active);
        t.setAttribute('aria-selected', String(active));
      });
      facPanels.forEach((panel) => {
        const match = panel.dataset.facPanel === key;
        panel.hidden = !match;
        panel.classList.toggle('active', match);
      });
    });
  });

  // FAQ accordion
  const faqQuestions = document.querySelectorAll('.faq-q');
  faqQuestions.forEach((btn) => {
    btn.addEventListener('click', () => {
      const item = btn.closest('.faq-item');
      if (!item) return;
      const isOpen = item.classList.contains('active');

      document.querySelectorAll('.faq-item').forEach((other) => {
        other.classList.remove('active');
        const otherBtn = other.querySelector('.faq-q');
        if (otherBtn) otherBtn.setAttribute('aria-expanded', 'false');
      });

      if (!isOpen) {
        item.classList.add('active');
        btn.setAttribute('aria-expanded', 'true');
      }
    });
  });

  // Copy contact email
  const copyBtn = document.getElementById('copyEmailBtn');
  const copyFeedback = document.getElementById('copyFeedback');
  if (copyBtn && copyFeedback) {
    copyBtn.addEventListener('click', async () => {
      const email = copyBtn.dataset.email || 'hello@1klass.com';
      try {
        await navigator.clipboard.writeText(email);
        copyFeedback.textContent = `Copied ${email} to clipboard.`;
      } catch {
        copyFeedback.textContent = `Email address: ${email}`;
      }
      window.setTimeout(() => {
        copyFeedback.textContent = '';
      }, 3500);
    });
  }

  // Cinematic 1klass AMS Browser Showcase
  const showcaseFrame = document.getElementById('showcaseFrame');
  const amsShell = document.getElementById('amsShell');
  const demoCursor = document.getElementById('demoCursor');
  const demoRipple = document.getElementById('demoRipple');
  const amsSkeleton = document.getElementById('amsSkeleton');
  const scenePills = document.querySelectorAll('.scene-pill[data-scene]');
  const amsNavBtns = document.querySelectorAll('.ams-nav-btn[data-ams-nav]');
  const amsScenes = document.querySelectorAll('[data-ams-scene]');
  const showcaseUrlPath = document.getElementById('showcaseUrlPath');
  const showcaseRoleChip = document.getElementById('showcaseRoleChip');
  const amsPageTitle = document.getElementById('amsPageTitle');
  const amsPageSub = document.getElementById('amsPageSub');
  const amsBarTooltip = document.getElementById('amsBarTooltip');
  const amsFocusBar = document.getElementById('amsFocusBar');
  const facMarkBtn = document.getElementById('facMarkBtn');
  const facStatusPill = document.getElementById('facStatusPill');
  const facSessionCount = document.getElementById('facSessionCount');
  const facSessionSub = document.getElementById('facSessionSub');
  const amsConfirmTransferBtn = document.getElementById('amsConfirmTransferBtn');
  const amsHandoverNote = document.getElementById('amsHandoverNote');
  const showcasePlayBtn = document.getElementById('showcasePlayBtn');
  const showcasePlayIcon = document.getElementById('showcasePlayIcon');
  const showcasePlayText = document.getElementById('showcasePlayText');

  const sceneMeta = [
    { url: 'admin/dashboard', role: 'Admin Portal', title: '1klass Admin', sub: 'Dashboard' },
    { url: 'faculty/today-classes', role: 'Faculty Portal', title: '1klass Faculty', sub: 'Today Classes' },
    { url: 'faculty/timetable', role: 'Faculty Portal', title: '1klass Timetable', sub: 'My Timetable' },
    { url: 'admin/fees', role: 'Accounts & Audit', title: '1klass Admin', sub: 'Fees & Accounts' }
  ];

  let currentScene = 0;
  let isPlaying = !reducedMotion;
  let sceneTimer = null;
  let actionTimer = null;

  const moveCursorTo = (el) => {
    if (!demoCursor || !amsShell || !el || window.innerWidth < 641 || reducedMotion) return;
    const shellRect = amsShell.getBoundingClientRect();
    const elRect = el.getBoundingClientRect();
    if (!elRect.width || !elRect.height) return;
    const x = elRect.left - shellRect.left + elRect.width * 0.55;
    const y = elRect.top - shellRect.top + elRect.height * 0.55;
    demoCursor.style.transform = `translate3d(${Math.round(x)}px, ${Math.round(y)}px, 0)`;
  };

  const triggerClickRipple = () => {
    if (!demoRipple || reducedMotion) return;
    demoRipple.classList.remove('pop');
    void demoRipple.offsetWidth;
    demoRipple.classList.add('pop');
  };

  const resetSceneInteractiveStates = () => {
    if (amsBarTooltip) amsBarTooltip.classList.remove('show');
    if (facStatusPill) {
      facStatusPill.textContent = 'Pending';
      facStatusPill.className = 'ams-status-pill pending';
    }
    if (facSessionCount) facSessionCount.textContent = '0/1';
    if (facSessionSub) facSessionSub.textContent = '1 pending';
    if (amsHandoverNote) amsHandoverNote.textContent = 'Ready to notify substitute faculty';
    if (amsConfirmTransferBtn) amsConfirmTransferBtn.textContent = 'Confirm & Send Transfers';
  };

  const runSceneChoreography = (idx) => {
    window.clearTimeout(actionTimer);
    if (reducedMotion) return;

    if (idx === 0) {
      actionTimer = window.setTimeout(() => {
        moveCursorTo(amsFocusBar);
        window.setTimeout(() => {
          if (amsBarTooltip) amsBarTooltip.classList.add('show');
        }, 420);
      }, 950);
    } else if (idx === 1) {
      actionTimer = window.setTimeout(() => {
        moveCursorTo(facMarkBtn);
        window.setTimeout(() => {
          triggerClickRipple();
          if (facStatusPill) {
            facStatusPill.textContent = 'Conducted · 48/52';
            facStatusPill.className = 'ams-status-pill ok';
          }
          if (facSessionCount) facSessionCount.textContent = '1/1';
          if (facSessionSub) facSessionSub.textContent = 'Completed';
        }, 620);
      }, 950);
    } else if (idx === 2) {
      actionTimer = window.setTimeout(() => {
        moveCursorTo(amsConfirmTransferBtn);
        window.setTimeout(() => {
          triggerClickRipple();
          if (amsHandoverNote) amsHandoverNote.textContent = '✓ Handover sent to Dr. G. Jose Mary';
          if (amsConfirmTransferBtn) amsConfirmTransferBtn.textContent = 'Transferred ✓';
        }, 620);
      }, 950);
    }
  };

  const switchShowcaseScene = (idx, withSkeleton = true) => {
    currentScene = idx;
    resetSceneInteractiveStates();

    scenePills.forEach((p) => {
      const active = Number(p.dataset.scene) === idx;
      p.classList.toggle('active', active);
      p.setAttribute('aria-selected', String(active));
    });

    amsNavBtns.forEach((btn, i) => {
      const target = Number(btn.dataset.amsNav);
      const isPrimaryMatch = (idx === 0 && i === 0) || (idx === 1 && target === 1 && i === 2) || (idx === 2 && target === 2) || (idx === 3 && target === 3);
      btn.classList.toggle('active', isPrimaryMatch);
      if (isPrimaryMatch) moveCursorTo(btn);
    });

    const meta = sceneMeta[idx];
    if (meta) {
      if (showcaseUrlPath) showcaseUrlPath.textContent = meta.url;
      if (showcaseRoleChip) showcaseRoleChip.textContent = meta.role;
      if (amsPageTitle) amsPageTitle.textContent = meta.title;
      if (amsPageSub) amsPageSub.textContent = meta.sub;
    }

    const applyScene = () => {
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
      window.setTimeout(applyScene, 180);
    } else {
      applyScene();
    }
  };

  const updatePlayButtonUI = () => {
    if (!showcasePlayBtn || !showcasePlayIcon || !showcasePlayText) return;
    showcasePlayIcon.textContent = isPlaying ? '❚❚' : '▶';
    showcasePlayText.textContent = isPlaying ? 'Auto-play' : 'Paused';
    showcasePlayBtn.setAttribute('aria-label', isPlaying ? 'Pause showcase animation' : 'Play showcase animation');
  };

  const scheduleNextScene = () => {
    window.clearTimeout(sceneTimer);
    if (!isPlaying || reducedMotion) return;
    sceneTimer = window.setTimeout(() => {
      switchShowcaseScene((currentScene + 1) % 4, true);
      scheduleNextScene();
    }, 4200);
  };

  if (showcaseFrame) {
    scenePills.forEach((pill) => {
      pill.addEventListener('click', () => {
        isPlaying = false;
        updatePlayButtonUI();
        window.clearTimeout(sceneTimer);
        switchShowcaseScene(Number(pill.dataset.scene), true);
      });
    });

    amsNavBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        isPlaying = false;
        updatePlayButtonUI();
        window.clearTimeout(sceneTimer);
        switchShowcaseScene(Number(btn.dataset.amsNav), true);
      });
    });

    if (facMarkBtn) {
      facMarkBtn.addEventListener('click', () => {
        if (facStatusPill) {
          facStatusPill.textContent = 'Conducted · 48/52';
          facStatusPill.className = 'ams-status-pill ok';
        }
        if (facSessionCount) facSessionCount.textContent = '1/1';
        if (facSessionSub) facSessionSub.textContent = 'Completed';
      });
    }

    if (amsConfirmTransferBtn) {
      amsConfirmTransferBtn.addEventListener('click', () => {
        if (amsHandoverNote) amsHandoverNote.textContent = '✓ Handover sent to Dr. G. Jose Mary';
        amsConfirmTransferBtn.textContent = 'Transferred ✓';
      });
    }

    if (showcasePlayBtn) {
      showcasePlayBtn.addEventListener('click', () => {
        isPlaying = !isPlaying;
        updatePlayButtonUI();
        if (isPlaying) {
          scheduleNextScene();
        } else {
          window.clearTimeout(sceneTimer);
        }
      });
    }

    if ('IntersectionObserver' in window && !reducedMotion) {
      const showcaseObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting && isPlaying) {
              runSceneChoreography(currentScene);
              scheduleNextScene();
            } else {
              window.clearTimeout(sceneTimer);
            }
          });
        },
        { threshold: 0.25 }
      );
      showcaseObserver.observe(showcaseFrame);
    } else {
      updatePlayButtonUI();
    }
  }

  // Organization Contact Form (saves directly to 1klass Supabase + email fallback)
  const SUPABASE_URL = 'https://ngmcdyjcqqrgjzsqplsl.supabase.co';
  const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im5nbWNkeWpjcXFyZ2p6c3FwbHNsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU1MTc1ODUsImV4cCI6MjExMTA5MzU4NX0.rbi7sQ1xzcr6JDN1m2i8M-0EGVmoTQvy8rMY-87AZRQ';

  const orgContactForm = document.getElementById('orgContactForm');
  const contactFormStatus = document.getElementById('contactFormStatus');
  const contactFormStatusText = document.getElementById('contactFormStatusText');
  const formStatusActions = document.getElementById('formStatusActions');
  const openMailAppLink = document.getElementById('openMailAppLink');
  const copyInquiryBtn = document.getElementById('copyInquiryBtn');
  const submitBtn = orgContactForm?.querySelector('.btn-submit');
  let lastFormattedInquiry = '';

  if (orgContactForm && contactFormStatus && contactFormStatusText) {
    orgContactForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const firstName = (document.getElementById('firstName')?.value || '').trim();
      const lastName = (document.getElementById('lastName')?.value || '').trim();
      const orgName = (document.getElementById('orgName')?.value || '').trim();
      const workEmail = (document.getElementById('workEmail')?.value || '').trim();
      const phoneCode = document.getElementById('phoneCode')?.value || '+91';
      const phoneNumber = (document.getElementById('phoneNumber')?.value || '').trim();
      const message = (document.getElementById('contactMessage')?.value || '').trim();

      if (!firstName || !orgName || !workEmail || !message) {
        contactFormStatus.hidden = false;
        contactFormStatus.classList.add('error');
        contactFormStatusText.textContent = 'Please fill in your name, institution/organization, work email, and message.';
        if (formStatusActions) formStatusActions.hidden = true;
        return;
      }

      const fullName = [firstName, lastName].filter(Boolean).join(' ');
      const phoneText = phoneNumber ? `${phoneCode} ${phoneNumber}` : '';

      lastFormattedInquiry = [
        `Name: ${fullName}`,
        `Institution / Organization: ${orgName}`,
        `Work Email: ${workEmail}`,
        `Phone: ${phoneText || 'Not provided'}`,
        '',
        `Message:`,
        message
      ].join('\n');

      const subject = encodeURIComponent(`1klass Inquiry — ${orgName}`);
      const body = encodeURIComponent(lastFormattedInquiry);
      if (openMailAppLink) {
        openMailAppLink.href = `mailto:hello@1klass.com?subject=${subject}&body=${body}`;
      }

      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Sending...';
      }

      try {
        const res = await fetch(`${SUPABASE_URL}/rest/v1/contact_inquiries`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            apikey: SUPABASE_ANON_KEY,
            Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
            Prefer: 'return=minimal'
          },
          body: JSON.stringify({
            first_name: firstName,
            last_name: lastName || null,
            organization: orgName,
            work_email: workEmail,
            phone: phoneText || null,
            message
          })
        });

        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }

        orgContactForm.reset();
        contactFormStatus.hidden = false;
        contactFormStatus.classList.remove('error');
        contactFormStatusText.textContent = 'Thank you! Your details have been submitted to 1klass. Our team will reach out shortly.';
        if (formStatusActions) formStatusActions.hidden = true;
      } catch {
        contactFormStatus.hidden = false;
        contactFormStatus.classList.add('error');
        contactFormStatusText.textContent = 'Could not save automatically right now. You can open your email app or copy your formatted inquiry below.';
        if (formStatusActions) formStatusActions.hidden = false;
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = 'Send message';
        }
      }
    });

    if (copyInquiryBtn) {
      copyInquiryBtn.addEventListener('click', async () => {
        if (!lastFormattedInquiry) return;
        try {
          await navigator.clipboard.writeText(lastFormattedInquiry);
          contactFormStatusText.textContent = 'Formatted inquiry copied! Send it anytime to hello@1klass.com.';
        } catch {
          contactFormStatusText.textContent = 'Please email your details directly to hello@1klass.com.';
        }
      });
    }
  }
  // 8-Capability Ecosystem Hub Interactive Spotlight (hover, focus & touch)
  const capStage = document.getElementById('capabilityStage');
  const capCards = document.querySelectorAll('.cap-card[data-cap]');
  const capFlows = document.querySelectorAll('.cap-flow[data-cap-line]');
  const capBases = document.querySelectorAll('.cap-path[data-cap-base]');

  if (capStage && capCards.length) {
    let lockedCap = null;

    const setCapActive = (idx) => {
      const hasAny = idx !== null && idx !== undefined;
      capStage.classList.toggle('has-active', hasAny);
      capCards.forEach((c) => c.classList.toggle('is-active', hasAny && c.dataset.cap === idx));
      capFlows.forEach((f) => f.classList.toggle('is-active', hasAny && f.dataset.capLine === idx));
      capBases.forEach((b) => b.classList.toggle('is-active', hasAny && b.dataset.capBase === idx));
    };

    capCards.forEach((card) => {
      const idx = card.dataset.cap;
      card.addEventListener('mouseenter', () => {
        if (lockedCap === null) setCapActive(idx);
      });
      card.addEventListener('mouseleave', () => {
        if (lockedCap === null) setCapActive(null);
      });
      card.addEventListener('focus', () => setCapActive(idx));
      card.addEventListener('blur', () => {
        if (lockedCap === null) setCapActive(null);
      });
      card.addEventListener('click', () => {
        lockedCap = lockedCap === idx ? null : idx;
        setCapActive(lockedCap);
      });
    });

    document.addEventListener('click', (e) => {
      if (lockedCap !== null && !capStage.contains(e.target)) {
        lockedCap = null;
        setCapActive(null);
      }
    });
  }
})();
