/* Amal & Meenakshi: "Scratch to know the wedding date" */
(function () {
  'use strict';

  var KEY = 'am-date-revealed';
  var root = document.documentElement;

  function remember() { try { localStorage.setItem(KEY, '1'); } catch (e) {} }

  document.addEventListener('DOMContentLoaded', function () {
    var box = document.getElementById('am-scratch');
    if (!box) return;
    var card = box.querySelector('.am-scratch-card');
    var canvas = box.querySelector('.am-scratch-foil');
    var skip = box.querySelector('.am-scratch-skip');

    if (!root.classList.contains('am-date-locked') || !canvas.getContext) {
      reveal(true);
      return;
    }

    var ctx = canvas.getContext('2d');
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var w = 0, h = 0, done = false, drawing = false, last = null, moves = 0;

    /* ---------- the foil ---------- */
    function paintFoil() {
      var r = card.getBoundingClientRect();
      w = Math.round(r.width); h = Math.round(r.height);
      canvas.width = w * dpr; canvas.height = h * dpr;
      canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.globalCompositeOperation = 'source-over';

      // brushed ivory-silver metal
      var g = ctx.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, '#d9d4cb');
      g.addColorStop(.35, '#f6f2ea');
      g.addColorStop(.5, '#c9c3b8');
      g.addColorStop(.65, '#f3eee6');
      g.addColorStop(1, '#bdb6aa');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);

      // fine grain
      for (var i = 0; i < w * h / 18; i++) {
        ctx.fillStyle = Math.random() > .5 ? 'rgba(255,255,255,.18)' : 'rgba(0,0,0,.05)';
        ctx.fillRect(Math.random() * w, Math.random() * h, 1, 1);
      }
      // diagonal sheen lines
      ctx.strokeStyle = 'rgba(255,255,255,.22)';
      ctx.lineWidth = 1;
      for (var x = -h; x < w; x += 7) {
        ctx.beginPath(); ctx.moveTo(x, h); ctx.lineTo(x + h, 0); ctx.stroke();
      }
      // inner hairline frame
      ctx.strokeStyle = 'rgba(40,36,30,.28)';
      ctx.strokeRect(8.5, 8.5, w - 17, h - 17);

      // label
      ctx.fillStyle = 'rgba(30,27,22,.72)';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      var fs = Math.max(12, Math.min(15, w / 30));
      ctx.font = '500 ' + fs + 'px Cinzel, Georgia, serif';
      var label = 'S C R A T C H   H E R E';
      ctx.fillText(label, w / 2, h / 2);
      // little diamonds either side
      var tw = ctx.measureText(label).width / 2 + 22;
      [-1, 1].forEach(function (s) {
        ctx.save(); ctx.translate(w / 2 + s * tw, h / 2); ctx.rotate(Math.PI / 4);
        ctx.strokeStyle = 'rgba(30,27,22,.6)'; ctx.strokeRect(-3.5, -3.5, 7, 7); ctx.restore();
      });

      ctx.globalCompositeOperation = 'destination-out';
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.strokeStyle = '#000'; ctx.fillStyle = '#000';   // fully opaque eraser
      card.classList.add('is-ready');
    }

    /* ---------- scratching ---------- */
    function pos(e) {
      var r = canvas.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    }
    function scratch(a, b) {
      var size = Math.max(26, Math.min(44, w / 12));
      ctx.lineWidth = size;
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      // soft ragged edge so it feels like a real coin scratch
      for (var i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.arc(b.x + (Math.random() - .5) * size, b.y + (Math.random() - .5) * size, Math.random() * size / 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    function cleared() {
      var data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
      var step = 16 * 4, clear = 0, total = 0;
      for (var i = 3; i < data.length; i += step) { total++; if (data[i] < 40) clear++; }
      return clear / total;
    }

    canvas.addEventListener('pointerdown', function (e) {
      if (done) return;
      e.preventDefault();                       // no text selection while scratching
      drawing = true; last = pos(e);
      canvas.setPointerCapture && canvas.setPointerCapture(e.pointerId);
      scratch(last, { x: last.x + .1, y: last.y });
      box.classList.add('is-scratching');
    });
    canvas.addEventListener('pointermove', function (e) {
      if (!drawing || done) return;
      var p = pos(e);
      scratch(last, p); last = p;
      if (++moves % 12 === 0 && cleared() > .5) reveal(false);
    });
    function stop() {
      if (!drawing) return;
      drawing = false;
      if (!done && cleared() > .45) reveal(false);
    }
    canvas.addEventListener('pointerup', stop);
    canvas.addEventListener('pointercancel', stop);
    canvas.addEventListener('pointerleave', stop);

    skip.addEventListener('click', function () { reveal(false); });

    var rt;
    window.addEventListener('resize', function () {
      if (done) return;
      clearTimeout(rt); rt = setTimeout(paintFoil, 200);
    });

    // wait for the Cinzel font so the label renders in it
    (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(paintFoil);
    paintFoil();

    /* ---------- reveal ---------- */
    function reveal(instant) {
      if (done) return;
      done = true;
      remember();
      box.classList.add('is-revealed');
      if (instant) { root.classList.remove('am-date-locked'); return; }
      canvas.classList.add('is-gone');
      sparkle();
      // let the foil melt away before the other dates appear
      setTimeout(function () { root.classList.remove('am-date-locked'); }, 700);
    }

    function sparkle() {
      if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      for (var i = 0; i < 26; i++) {
        var s = document.createElement('i');
        s.className = 'am-spark';
        var a = Math.random() * Math.PI * 2, d = 60 + Math.random() * 120;
        s.style.setProperty('--x', (Math.cos(a) * d).toFixed(0) + 'px');
        s.style.setProperty('--y', (Math.sin(a) * d * .6).toFixed(0) + 'px');
        s.style.setProperty('--s', (.5 + Math.random()).toFixed(2));
        s.style.animationDelay = (Math.random() * .25).toFixed(2) + 's';
        card.appendChild(s);
        setTimeout(function (el) { el.remove(); }.bind(null, s), 1800);
      }
    }
  });
})();
