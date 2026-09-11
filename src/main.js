'use strict';

/* ════════════════════════════════════════════════════
   ROHAN JOSHI — Portfolio v3 · main.js
════════════════════════════════════════════════════ */

const pref = window.matchMedia('(prefers-reduced-motion: reduce)');

/* ════════════════════════════════
   THEME — View Transitions ripple
════════════════════════════════ */
const html   = document.documentElement;
const toggle = document.getElementById('themeToggle');

function getStoredTheme() {
  try { return localStorage.getItem('rj-theme'); } catch { return null; }
}
function applyTheme(theme) {
  html.setAttribute('data-theme', theme);
  try { localStorage.setItem('rj-theme', theme); } catch {}
}

const savedTheme = getStoredTheme();
if (savedTheme) applyTheme(savedTheme);

toggle?.addEventListener('click', (e) => {
  const current = html.getAttribute('data-theme') || 'dark';
  const next    = current === 'dark' ? 'light' : 'dark';

  if (!pref.matches && document.startViewTransition) {
    const { clientX: x, clientY: y } = e;
    const radius = Math.hypot(
      Math.max(x, window.innerWidth  - x),
      Math.max(y, window.innerHeight - y)
    );
    const clipPath = [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`];
    const transition = document.startViewTransition(() => applyTheme(next));
    transition.ready.then(() => {
      document.documentElement.animate(
        { clipPath: next === 'light' ? clipPath : clipPath.toReversed() },
        {
          duration: 500,
          easing: 'cubic-bezier(0.4, 0, 0.2, 1)',
          pseudoElement: next === 'light'
            ? '::view-transition-new(root)'
            : '::view-transition-old(root)',
        }
      );
    });
  } else {
    applyTheme(next);
  }
});

(function injectVTStyles() {
  const s = document.createElement('style');
  s.textContent = `
    ::view-transition-old(root), ::view-transition-new(root) {
      animation: none; mix-blend-mode: normal;
    }
    [data-theme="light"]::view-transition-new(root),
    [data-theme="dark"]::view-transition-new(root) { z-index: 1; }
    [data-theme="light"]::view-transition-old(root),
    [data-theme="dark"]::view-transition-old(root) { z-index: 0; }
  `;
  document.head.appendChild(s);
})();


/* ════════════════════════════════
   SCRAMBLE CYCLING BADGE
   Cycles: Builder → Quick Learner → AI-native → Product Engineer → Explorer
════════════════════════════════ */
(function initScrambleBadge() {
  const label = document.getElementById('heroTagLabel');
  if (!label || pref.matches) return;

  const TRAITS = [
    'Builder',
    'Quick Learner',
    'AI-native',
    'Product Engineer',
    'Explorer',
  ];

  const CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789@#$%&';
  let currentIndex = 0;
  let scrambleRaf  = null;

  function scrambleTo(target, onDone) {
    const len = target.length;
    const totalFrames = 20;
    let frame = 0;

    function tick() {
      frame++;
      const resolved = Math.floor((frame / totalFrames) * len);
      let display = '';
      for (let i = 0; i < len; i++) {
        if (target[i] === ' ') {
          display += ' ';
        } else if (i < resolved) {
          display += target[i];
        } else {
          display += CHARS[Math.floor(Math.random() * CHARS.length)];
        }
      }
      label.textContent = display;
      if (frame < totalFrames) {
        scrambleRaf = requestAnimationFrame(tick);
      } else {
        label.textContent = target;
        if (onDone) onDone();
      }
    }

    if (scrambleRaf) cancelAnimationFrame(scrambleRaf);
    tick();
  }

  function cycle() {
    currentIndex = (currentIndex + 1) % TRAITS.length;
    scrambleTo(TRAITS[currentIndex], () => setTimeout(cycle, 2800));
  }

  setTimeout(() => {
    scrambleTo(TRAITS[0], () => setTimeout(cycle, 2800));
  }, 1200);
})();


/* ════════════════════════════════
   DOT GRID SPOTLIGHT
   Cursor-reactive canvas in hero
════════════════════════════════ */
(function initDotGrid() {
  const canvas = document.getElementById('dotGrid');
  if (!canvas) return;

  const ctx   = canvas.getContext('2d');
  const GAP   = 26;
  const R     = 1.5;
  const REACH = 140;

  let W, H, cols, rows;
  let mouse = { x: -999, y: -999 };

  function resize() {
    const rect = canvas.getBoundingClientRect();
    W = canvas.width  = Math.ceil(rect.width  * devicePixelRatio);
    H = canvas.height = Math.ceil(rect.height * devicePixelRatio);
    canvas.style.width  = rect.width  + 'px';
    canvas.style.height = rect.height + 'px';
    cols = Math.ceil(rect.width  / GAP) + 1;
    rows = Math.ceil(rect.height / GAP) + 1;
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    const dpr    = devicePixelRatio;
    const isDark = html.getAttribute('data-theme') !== 'light';

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const sx = c * GAP;
        const sy = r * GAP;
        const dx = sx - mouse.x;
        const dy = sy - mouse.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        const pct  = Math.max(0, 1 - dist / REACH);

        const base    = isDark ? 0.09 : 0.05;
        const lit     = isDark ? 0.65 : 0.45;
        const opacity = base + (lit - base) * pct;
        const radius  = (R + pct * 1.0) * dpr;

        ctx.beginPath();
        ctx.arc(sx * dpr, sy * dpr, radius, 0, Math.PI * 2);
        ctx.fillStyle = isDark
          ? `rgba(167,139,250,${opacity})`
          : `rgba(109,40,217,${opacity})`;
        ctx.fill();
      }
    }
  }

  if (pref.matches) { resize(); draw(); return; }

  function loop() { draw(); requestAnimationFrame(loop); }

  const hero = document.getElementById('hero');
  function onMove(ex, ey) {
    const rect = hero.getBoundingClientRect();
    mouse.x = ex - rect.left;
    mouse.y = ey - rect.top;
  }

  hero?.addEventListener('mousemove', e => onMove(e.clientX, e.clientY), { passive: true });
  hero?.addEventListener('touchmove', e => {
    const t = e.touches[0]; onMove(t.clientX, t.clientY);
  }, { passive: true });
  hero?.addEventListener('mouseleave', () => { mouse.x = -999; mouse.y = -999; });
  window.addEventListener('resize', resize, { passive: true });
  new MutationObserver(draw).observe(html, { attributes: true, attributeFilter: ['data-theme'] });

  resize();
  loop();
})();


/* ════════════════════════════════
   NAV — scroll state
════════════════════════════════ */
const nav = document.getElementById('nav');
function onScroll() { nav?.classList.toggle('scrolled', window.scrollY > 10); }
window.addEventListener('scroll', onScroll, { passive: true });
onScroll();

/* ════════════════════════════════
   NAV — mobile burger
════════════════════════════════ */
const burger   = document.getElementById('burger');
const navLinks = document.getElementById('navLinks');

burger?.addEventListener('click', () => {
  const open = navLinks.classList.toggle('open');
  burger.setAttribute('aria-expanded', String(open));
});
navLinks?.querySelectorAll('.nl').forEach(link => {
  link.addEventListener('click', () => {
    navLinks.classList.remove('open');
    burger?.setAttribute('aria-expanded', 'false');
  });
});

/* ════════════════════════════════
   NAV — active link tracking
════════════════════════════════ */
['hero', 'about', 'builds', 'stack', 'contact'].forEach(id => {
  const el = document.getElementById(id);
  if (!el) return;
  new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      navLinks?.querySelectorAll('.nl').forEach(link => {
        link.classList.toggle('active', link.getAttribute('href')?.slice(1) === id);
      });
    });
  }, { threshold: 0.4 }).observe(el);
});

/* ════════════════════════════════
   REVEAL ON SCROLL
════════════════════════════════ */
const revealEls = document.querySelectorAll('.reveal');
if (pref.matches) {
  revealEls.forEach(el => el.classList.add('in'));
} else {
  const ro = new IntersectionObserver(entries => {
    entries.forEach((entry, i) => {
      if (!entry.isIntersecting) return;
      entry.target.style.setProperty('--d', `${(i % 4) * 80}ms`);
      entry.target.classList.add('in');
      ro.unobserve(entry.target);
    });
  }, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });
  revealEls.forEach(el => ro.observe(el));
}

/* ════════════════════════════════
   STAT COUNTERS
════════════════════════════════ */
function animateCount(el, target) {
  if (pref.matches) { el.textContent = target; return; }
  const start = performance.now();
  const ease  = t => 1 - Math.pow(1 - t, 3);
  (function tick(now) {
    const p = Math.min((now - start) / 1200, 1);
    el.textContent = Math.round(ease(p) * target);
    if (p < 1) requestAnimationFrame(tick);
    else el.textContent = target;
  })(start);
}

document.querySelectorAll('[data-count]').forEach(el => {
  const co = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (e.isIntersecting) { animateCount(el, +el.dataset.count); co.unobserve(el); }
    });
  }, { threshold: 0.7 });
  co.observe(el);
});

/* ════════════════════════════════
   TACTILE BUTTON FEEDBACK
════════════════════════════════ */
document.querySelectorAll('.btn-primary, .btn-ghost, .nav-cta').forEach(btn => {
  btn.addEventListener('mousedown', () => { if (!pref.matches) btn.style.transform = 'scale(0.96)'; });
  ['mouseup', 'mouseleave'].forEach(ev => btn.addEventListener(ev, () => { btn.style.transform = ''; }));
});
