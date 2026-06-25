(function elainaHero() {
  'use strict';

  var BASE    = './src/img/elaina/';
  var AUTO_MS = 5500;
  var TOTAL   = 8;
  var INITIAL = 0; /* index 0 = kv9 (newest) — shown first, matching majotabi.jp */

  /* Slides ordered kv9→kv1 (newest-first). Slide 6 removed from nav bar (files kept).
     Slide 5 has no charA image in assets, so charA is null (bg-only slide).
     Thumbnails left-to-right: kv9, kv8, kv7, kv5, kv4, kv3, kv2, kv1.
     Auto-advance goes forward through the array. */
  var SLIDES = [
    { id: 9, bg: '9/vis.webp', charA: '9/chara.webp',  charB: null,             th: '9/th.webp' },
    { id: 8, bg: '8/vis.jpg',  charA: '8/chara-a.png', charB: null,             th: '8/th.png'  },
    { id: 7, bg: '7/vis.jpg',  charA: '7/chara-a.png', charB: null,             th: '7/th.png'  },
    { id: 5, bg: '5/vis.jpg',  charA: null,             charB: null,             th: '5/th.png'  },
    { id: 4, bg: '4/vis.jpg',  charA: '4/chara-a.png', charB: null,             th: '4/th.png'  },
    { id: 3, bg: '3/vis.jpg',  charA: '3/chara-a.png', charB: '3/chara-b.png', th: '3/th.png'  },
    { id: 2, bg: '2/vis.jpg',  charA: '2/chara.png',   charB: null,             th: '2/th.png'  },
    { id: 1, bg: '1/vis.jpg',  charA: '1/chara-a.png', charB: '1/chara-b.png', th: '1/th.png'  }
  ];

  var heroEl = document.getElementById('elaina-hero');
  var loader = document.getElementById('eh-loader');
  if (!heroEl) return;

  /* ── Build slide track ─────────────────────────────────────────────── */
  var track = document.createElement('div');
  track.className = 'eh-slides';

  SLIDES.forEach(function (slide, i) {
    var div = document.createElement('div');
    div.className = 'eh-slide kv-' + slide.id;

    /* Background layer */
    var bgWrap = document.createElement('div');
    bgWrap.className = 'eh-slide__bg';
    var bgImg = document.createElement('img');
    bgImg.src = BASE + slide.bg;
    bgImg.alt = '';
    bgImg.setAttribute('aria-hidden', 'true');
    if (i === INITIAL) bgImg.setAttribute('fetchpriority', 'high');
    bgWrap.appendChild(bgImg);
    div.appendChild(bgWrap);

    /* Secondary character layer — charB sits behind charA (lower z-index) */
    if (slide.charB) {
      var charbWrap = document.createElement('div');
      charbWrap.className = 'eh-slide__charb';
      var charbImg = document.createElement('img');
      charbImg.src = BASE + slide.charB;
      charbImg.alt = '';
      charbImg.setAttribute('aria-hidden', 'true');
      charbImg.className = 'eh-charb';
      charbWrap.appendChild(charbImg);
      div.appendChild(charbWrap);
    }

    /* Primary character layer — charA in front (only if asset exists) */
    if (slide.charA) {
      var charaWrap = document.createElement('div');
      charaWrap.className = 'eh-slide__chara';
      var charaImg = document.createElement('img');
      charaImg.src = BASE + slide.charA;
      charaImg.alt = '';
      charaImg.setAttribute('aria-hidden', 'true');
      charaImg.className = 'eh-charA';
      if (i === INITIAL) charaImg.setAttribute('fetchpriority', 'high');
      charaWrap.appendChild(charaImg);
      div.appendChild(charaWrap);
    }

    track.appendChild(div);
  });

  heroEl.insertBefore(track, heroEl.firstChild);

  /* ── Build circular thumbnail navigation (majotabi.jp style) ──────── */
  var nav = document.createElement('nav');
  nav.className = 'eh-dots';
  nav.setAttribute('aria-label', 'Slide navigation');

  SLIDES.forEach(function (slide, i) {
    var btn = document.createElement('button');
    btn.className = 'eh-dot';
    btn.setAttribute('aria-label', 'Slide ' + slide.id);
    btn.setAttribute('type', 'button');

    /* Circular thumbnail */
    var thImg = document.createElement('img');
    thImg.src = BASE + slide.th;
    thImg.alt = '';
    thImg.setAttribute('aria-hidden', 'true');
    thImg.className = 'eh-dot__thumb';
    thImg.draggable = false;
    btn.appendChild(thImg);

    /* SVG ring — draws clockwise around the active thumbnail */
    var ns = 'http://www.w3.org/2000/svg';
    var svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('class', 'eh-dot__ring-svg');
    svg.setAttribute('viewBox', '0 0 44 44');
    svg.setAttribute('aria-hidden', 'true');

    var ringTrack = document.createElementNS(ns, 'circle');
    ringTrack.setAttribute('class', 'eh-dot__ring-track');
    ringTrack.setAttribute('cx', '22');
    ringTrack.setAttribute('cy', '22');
    ringTrack.setAttribute('r', '20');

    var ringProg = document.createElementNS(ns, 'circle');
    ringProg.setAttribute('class', 'eh-dot__ring-progress');
    ringProg.setAttribute('cx', '22');
    ringProg.setAttribute('cy', '22');
    ringProg.setAttribute('r', '20');

    svg.appendChild(ringTrack);
    svg.appendChild(ringProg);
    btn.appendChild(svg);

    btn.addEventListener('click', function () { goTo(i); resetTimer(); });
    nav.appendChild(btn);
  });

  heroEl.appendChild(nav);

  /* ── State ─────────────────────────────────────────────────────────── */
  var current  = -1;
  var moving   = false;
  var timer    = null;
  var slideEls = track.querySelectorAll('.eh-slide');
  var dotEls   = nav.querySelectorAll('.eh-dot');
  var leaving  = null;

  /* Restart CSS animations on a slide element by toggling kv-start with a
     forced reflow between — identical to the pattern on majotabi.jp. */
  function startAnimations(el) {
    el.classList.remove('kv-start');
    void el.offsetWidth;
    el.classList.add('kv-start');
  }

  function goTo(index) {
    if (moving || index === current) return;
    moving = true;

    var newEl  = slideEls[index];
    var newDot = dotEls[index];

    /* Fade out the leaving slide */
    if (current >= 0) {
      var oldEl = slideEls[current];
      oldEl.style.transition = 'opacity 1.0s ease';
      oldEl.style.zIndex     = '3';
      oldEl.style.opacity    = '0';
      oldEl.classList.remove('eh-slide--active');
      if (leaving) {
        clearTimeout(leaving._cleanTimer);
        leaving.style.cssText = '';
      }
      leaving = oldEl;
      oldEl._cleanTimer = setTimeout(function () {
        oldEl.style.cssText = '';
        if (leaving === oldEl) leaving = null;
      }, 1200);
      dotEls[current].classList.remove('eh-dot--active');
    }

    current = index;

    newEl.classList.add('eh-slide--active');
    startAnimations(newEl);

    /* Restart the ring progress animation on the active thumbnail */
    newDot.classList.remove('eh-dot--active');
    void newDot.offsetWidth;
    newDot.classList.add('eh-dot--active');

    setTimeout(function () { moving = false; }, 1400);
  }

  /* ── Auto-advance: kv9→kv8→…→kv1→kv9 (forward through array) ───── */
  function advance() {
    goTo((current + 1) % TOTAL);
  }

  function resetTimer() {
    clearInterval(timer);
    timer = setInterval(advance, AUTO_MS);
  }

  /* ── Preload first slide assets, then dismiss loader ──────────────── */
  var startTime  = Date.now();
  var dismissed  = false;

  function dismissLoader() {
    if (dismissed) return;
    dismissed = true;
    var elapsed = Date.now() - startTime;
    /* Keep loader visible for at least 1.8 s so the animation is seen */
    var wait = Math.max(0, 1800 - elapsed);
    setTimeout(function () {
      document.body.classList.add('page-loaded'); /* safety net */
      if (loader) {
        loader.classList.add('eh-loader--out');
        setTimeout(function () { loader.style.display = 'none'; }, 950);
      }
      goTo(INITIAL);
      resetTimer();
    }, wait);
  }

  /* Hard fallback — always dismiss after 5 s no matter what */
  var fallbackTimer = setTimeout(dismissLoader, 5000);

  var imgsNeeded = SLIDES[INITIAL].charA ? 2 : 1;
  function onPreloaded() {
    imgsNeeded--;
    if (imgsNeeded <= 0) {
      clearTimeout(fallbackTimer);
      dismissLoader();
    }
  }

  var preImg1 = new Image();
  preImg1.onload = preImg1.onerror = onPreloaded;
  preImg1.src = BASE + SLIDES[INITIAL].bg;
  if (preImg1.complete) onPreloaded();

  if (SLIDES[INITIAL].charA) {
    var preImg2 = new Image();
    preImg2.onload = preImg2.onerror = onPreloaded;
    preImg2.src = BASE + SLIDES[INITIAL].charA;
    if (preImg2.complete) onPreloaded();
  }

  /* ── Keyboard navigation ───────────────────────────────────────────── */
  heroEl.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowRight') { goTo((current + 1) % TOTAL);         resetTimer(); }
    if (e.key === 'ArrowLeft')  { goTo((current - 1 + TOTAL) % TOTAL); resetTimer(); }
  });
}());
