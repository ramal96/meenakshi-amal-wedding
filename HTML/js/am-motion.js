/* Amal & Meenakshi: soft premium motion (scroll reveals, hero intro, parallax, light specks) */
(function () {
  'use strict';

  var root = document.documentElement;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!('IntersectionObserver' in window) || reduce) return;

  root.classList.add('am-motion');

  /* ---------- scroll reveal ----------
     [selector, variant, stagger step in seconds] */
  var groups = [
    ['#section-event .col-md-12 > *', '', .15],
    ['.am-events-pair > div:first-child', 'am-left', 0],
    ['.am-events-pair > div:last-child', 'am-right', 0],
    ['.am-event-text > *', '', .12],
    ['.am-giftfree', 'am-fade', 0],
    ['#section-countdown .container > *', '', .14],
    ['.am-person-inner .col-md-8 > *', '', .16],
    ['#section-moments .col-md-12 > *', '', .14],
    ['.am-then-photo', 'am-zoom', 0],
    ['#section-rsvp .col-md-12 > *', '', .14],
    ['#am-rsvp-form', '', 0],
    ['.am-poll', 'am-right', 0],
    ['#section-wishes .col-md-12 > *', '', .14],
    ['#am-wish-form', '', 0],
    ['.am-footer .container > *, .am-footer .col-md-12 > *', '', .12]
  ];

  var seen = [];
  function prepare() {
    groups.forEach(function (g) {
      var els = document.querySelectorAll(g[0]);
      var byParent = new Map();
      Array.prototype.forEach.call(els, function (el) {
        if (seen.indexOf(el) > -1) return;
        seen.push(el);
        var n = byParent.get(el.parentNode) || 0;
        byParent.set(el.parentNode, n + 1);
        el.classList.add('am-reveal');
        if (el.classList.contains('am-rule')) el.classList.remove('am-zoom');
        if (g[1]) el.classList.add(g[1]);
        // gallery: stagger by column so rows don't pile up long delays
        var step = g[0] === '.am-gallery .ph' ? (n % 4) : n;
        el.style.setProperty('--d', (step * g[2]).toFixed(2) + 's');
      });
    });
  }

  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting) {
        e.target.classList.add('is-in');
        io.unobserve(e.target);
      }
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: .12 });

  function observe() {
    Array.prototype.forEach.call(document.querySelectorAll('.am-reveal:not(.is-in)'), function (el) { io.observe(el); });
  }

  /* new wish cards get the reveal too */
  function watchWishes() {
    var wall = document.getElementById('am-wishes');
    if (!wall || !('MutationObserver' in window)) return;
    new MutationObserver(function () {
      Array.prototype.forEach.call(wall.children, function (el, i) {
        if (el.classList.contains('am-reveal')) return;
        el.classList.add('am-reveal');
        el.style.setProperty('--d', ((i % 3) * .1).toFixed(2) + 's');
        io.observe(el);
      });
    }).observe(wall, { childList: true });
  }

  /* ---------- hero intro: starts after the preloader fades ---------- */
  var introDone = false;
  function intro() {
    if (introDone) return;
    introDone = true;
    root.classList.add('am-intro');
  }

  /* ---------- scroll-linked: progress line + parallax ---------- */
  var bar, hero, heroInner, persons = [], ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(update);
  }
  function update() {
    ticking = false;
    var y = window.pageYOffset || root.scrollTop;
    var vh = window.innerHeight;
    var max = (document.body.scrollHeight - vh) || 1;
    if (bar) bar.style.transform = 'scaleX(' + Math.min(1, y / max).toFixed(4) + ')';

    if (heroInner && y < vh * 1.2) {
      var p = Math.min(1, y / vh);
      heroInner.style.setProperty('--hero-y', (y * .35).toFixed(1) + 'px');
      heroInner.style.setProperty('--hero-o', (1 - p * 1.1).toFixed(3));
    }

    persons.forEach(function (s) {
      var r = s.getBoundingClientRect();
      if (r.bottom < -100 || r.top > vh + 100) return;
      var c = (r.top + r.height / 2 - vh / 2); // distance of section centre from viewport centre
      s.style.setProperty('--py', (c * -.18).toFixed(1) + 'px');
      var inner = s.querySelector('.am-person-inner');
      if (inner) inner.style.setProperty('--pi', (c * .08).toFixed(1) + 'px');
    });
  }

  /* ---------- drifting light specks in the hero ---------- */
  function dust() {
    if (!hero) return;
    var c = document.createElement('canvas');
    c.className = 'am-dust';
    c.setAttribute('aria-hidden', 'true');
    hero.insertBefore(c, hero.querySelector('.am-hero-inner'));
    var ctx = c.getContext('2d');
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var w, h, specks = [];
    function size() {
      w = hero.offsetWidth; h = hero.offsetHeight;
      c.width = w * dpr; c.height = h * dpr;
      c.style.width = w + 'px'; c.style.height = h + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    function make(initial) {
      return {
        x: Math.random() * w,
        y: initial ? Math.random() * h : h + 10,
        r: Math.random() * 1.6 + .4,
        vy: -(Math.random() * .25 + .08),
        vx: (Math.random() - .5) * .12,
        a: Math.random() * .5 + .15,
        t: Math.random() * Math.PI * 2
      };
    }
    size();
    var count = w < 600 ? 28 : 55;
    for (var i = 0; i < count; i++) specks.push(make(true));
    window.addEventListener('resize', size);

    var visible = true;
    new IntersectionObserver(function (e) { visible = e[0].isIntersecting; }).observe(hero);

    (function frame() {
      requestAnimationFrame(frame);
      if (!visible || document.hidden) return;
      ctx.clearRect(0, 0, w, h);
      for (var i = 0; i < specks.length; i++) {
        var s = specks[i];
        s.t += .012;
        s.x += s.vx + Math.sin(s.t) * .15;
        s.y += s.vy;
        if (s.y < -10) specks[i] = s = make(false);
        var tw = .6 + Math.sin(s.t * 1.7) * .4;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(243, 238, 230,' + (s.a * tw).toFixed(3) + ')';
        ctx.shadowColor = 'rgba(243, 238, 230, .8)';
        ctx.shadowBlur = 6;
        ctx.fill();
      }
    })();
  }

  document.addEventListener('DOMContentLoaded', function () {
    bar = document.createElement('div');
    bar.className = 'am-progress';
    bar.setAttribute('aria-hidden', 'true');
    document.body.appendChild(bar);

    hero = document.getElementById('am-hero');
    heroInner = hero && hero.querySelector('.am-hero-inner');
    persons = Array.prototype.slice.call(document.querySelectorAll('.am-person-section'));

    prepare();
    observe();
    watchWishes();
    dust();
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
  });

  /* hero video: fade in once it is actually playing; keep it paused when off-screen */
  document.addEventListener('DOMContentLoaded', function () {
    var v = document.querySelector('.am-hero-video');
    if (!v) return;
    v.muted = true;
    v.addEventListener('playing', function () { v.classList.add('is-playing'); });
    var p = v.play(); if (p && p.catch) p.catch(function () {});
    new IntersectionObserver(function (e) {
      if (e[0].isIntersecting) { var q = v.play(); if (q && q.catch) q.catch(function () {}); } else { v.pause(); }
    }).observe(v);
  });

  window.addEventListener('load', function () { setTimeout(intro, 450); });
  setTimeout(intro, 4000); // safety net if a slow image delays the load event
})();
