/* Amal & Meenakshi — countdown, RSVP poll, wishes wall, music */
(function ($) {
  'use strict';

  var CFG = window.WEDDING_CONFIG || {};
  var API = (CFG.apiUrl || '').trim();
  var LOCAL_KEY = 'am-wedding-local-v3';
  // reset: drop poll answers and wishes saved by earlier versions
  try { ['am-wedding-demo-v1', 'am-wedding-local-v2'].forEach(function (k) { localStorage.removeItem(k); }); } catch (e) {}

  /* ---------- countdown ---------- */
  $(function () {
    var target = new Date(CFG.countdownTo || '2027-02-07T12:15:00+05:30');
    if ($.fn.countdown) {
      $('#amCountdown').countdown({
        until: target,
        format: 'dHMS',
        labels: ['Years', 'Months', 'Weeks', 'Days', 'Hours', 'Minutes', 'Seconds'],
        labels1: ['Year', 'Month', 'Week', 'Day', 'Hour', 'Minute', 'Second'],
        expiryText: '<p class="am-eyebrow am-gold">Just married ♥</p>'
      });
    }
  });

  /* ---------- hero slideshow: uses whichever hero-N.jpg files exist ---------- */
  $(function () {
    var $box = $('.am-hero-slides');
    if (!$box.length) return;
    var files = ['hero-1.jpg', 'hero-2.jpg', 'hero-3.jpg', 'hero-4.jpg'];
    var found = [];
    var pending = files.length;
    function done() {
      if (--pending > 0) return;
      found.sort();
      found.forEach(function (src, i) {
        $('<div class="am-slide"></div>').css('background-image', 'url("' + src + '")')
          .toggleClass('is-on', i === 0).appendTo($box);
      });
      if (found.length < 2) return;
      var i = 0;
      setInterval(function () {
        var $s = $box.children();
        $s.eq(i).removeClass('is-on');
        i = (i + 1) % $s.length;
        $s.eq(i).addClass('is-on');
      }, 6000);
    }
    files.forEach(function (f) {
      var src = 'images/our-photos/' + f;
      var img = new Image();
      img.onload = function () { found.push(src); done(); };
      img.onerror = done;
      img.src = src;
    });
  });

  /* ---------- smooth scroll for our own links ---------- */
  $(document).on('click', 'a.js-scroll', function (e) {
    var id = $(this).attr('href');
    var $t = $(id);
    if (!$t.length) return;
    e.preventDefault();
    var offset = id === '#wrapper' ? 0 : $t.offset().top - 60;
    $('html, body').stop().animate({ scrollTop: offset }, 900, 'easeInOutCubic');
  });

  /* ---------- data layer (Google Sheet, or local preview) ---------- */
  function readLocal() {
    try { return JSON.parse(localStorage.getItem(LOCAL_KEY)) || { rsvps: [], wishes: [] }; }
    catch (e) { return { rsvps: [], wishes: [] }; }
  }
  function writeLocal(d) { try { localStorage.setItem(LOCAL_KEY, JSON.stringify(d)); } catch (e) {} }

  function summarise(local) {
    var s = { yes: 0, maybe: 0, no: 0, guests: 0 };
    local.rsvps.forEach(function (r) {
      if (s[r.attending] !== undefined) s[r.attending]++;
      if (r.attending === 'yes') s.guests += Number(r.guests) || 1;
    });
    return { rsvp: s, wishes: local.wishes.slice().reverse() };
  }

  function load() {
    if (!API) return $.Deferred().resolve(summarise(readLocal())).promise();
    return fetch(API + (API.indexOf('?') > -1 ? '&' : '?') + 't=' + Date.now())
      .then(function (r) { return r.json(); });
  }

  function send(payload) {
    if (!API) {
      var d = readLocal();
      payload.time = new Date().toISOString();
      if (payload.type === 'rsvp') d.rsvps.push(payload); else d.wishes.push(payload);
      writeLocal(d);
      return $.Deferred().resolve({ ok: true }).promise();
    }
    // text/plain avoids a CORS preflight, which Apps Script can't answer
    return fetch(API, { method: 'POST', body: JSON.stringify(payload) })
      .then(function (r) { return r.json(); })
      .then(function (res) { if (!res || !res.ok) throw new Error((res && res.error) || 'Failed'); return res; });
  }

  if (!API && window.console) {
    console.info('[Amal & Meenakshi] apiUrl is empty: RSVPs and wishes are saved only in this browser. See SETUP-GUIDE.md.');
  }

  /* ---------- render ---------- */
  function renderPoll(s) {
    s = s || { yes: 0, maybe: 0, no: 0, guests: 0 };
    var total = (s.yes || 0) + (s.maybe || 0) + (s.no || 0);
    $('#poll-guests').text(s.guests || 0);
    $('.am-bar').each(function () {
      var k = $(this).data('key');
      var n = s[k] || 0;
      $(this).find('b').text(n);
      $(this).find('.am-bar-track i').css('width', total ? (n / total * 100) + '%' : '0');
    });
  }

  function fmtDate(t) {
    var d = new Date(t);
    if (isNaN(d)) return '';
    return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  }

  /* Wishes wall: a slow floating ribbon of glass pills ("NAME  wish") in two rows */
  var lastWishes = null;
  function renderWishes(list) {
    var sig = JSON.stringify(list || []);
    if (sig === lastWishes) return;          // nothing new: leave the ribbon gliding
    lastWishes = sig;

    var $wrap = $('#am-wishes').empty();
    if (!list || !list.length) {
      $wrap.removeClass('has-wishes')
        .append('<p class="am-wishes-empty">Be the first to send your wishes to Amal &amp; Meenakshi.</p>');
      return;
    }
    $wrap.addClass('has-wishes');

    function pill(w) {
      var $p = $('<div class="am-wish-pill"></div>');
      $('<span class="am-wish-name"></span>').text(w.name || 'A well-wisher').appendTo($p);
      $('<span class="am-wish-text"></span>').text(w.message).appendTo($p);
      if (w.time) $p.attr('title', fmtDate(w.time));
      return $p;
    }

    var rows = list.length > 1 ? [[], []] : [[]];
    list.forEach(function (w, i) { rows[i % rows.length].push(w); });

    rows.forEach(function (items, r) {
      var $row = $('<div class="am-ribbon-row"></div>').toggleClass('is-reverse', r === 1);
      var $track = $('<div class="am-ribbon-track"></div>').appendTo($row);
      // repeat short lists so the ribbon is always wider than the screen,
      // then the whole set is doubled so the loop has no visible seam
      var set = items.slice();
      while (set.length < 4) set = set.concat(items);
      set.concat(set).forEach(function (w, i) {
        var $p = pill(w);
        if (i >= set.length) $p.attr('aria-hidden', 'true');
        $track.append($p);
      });
      $wrap.append($row);
    });

    // constant, gentle speed whatever the number of wishes
    requestAnimationFrame(function () {
      $wrap.find('.am-ribbon-track').each(function (i) {
        var half = this.scrollWidth / 2;
        var speed = i === 0 ? 38 : 30;        // pixels per second
        this.style.animationDuration = Math.max(20, half / speed).toFixed(1) + 's';
      });
    });
  }

  function refresh() {
    $.when(load()).then(function (data) {
      renderPoll(data && data.rsvp);
      renderWishes(data && data.wishes);
    }, function () {
      $('#am-wishes').html('<p class="am-wishes-empty">Wishes could not be loaded right now. Please try again later.</p>');
    });
  }
  // fetch() returns a native promise; wrap so $.when works for both paths
  var _load = load;
  load = function () { var d = $.Deferred(); Promise.resolve(_load()).then(d.resolve, d.reject); return d.promise(); };
  $(refresh);
  if (API) setInterval(refresh, 60000);

  /* ---------- WhatsApp link ---------- */
  function waLink(text) {
    var n = (CFG.whatsapp || '').replace(/\D/g, '');
    return n ? 'https://wa.me/' + n + '?text=' + encodeURIComponent(text) : '#';
  }
  $(function () {
    var $wa = $('#am-wa-link');
    if (!CFG.whatsapp) { $wa.closest('p').hide(); return; }
    $wa.attr('href', waLink('Hi! RSVP for Amal & Meenakshi\'s wedding (7 Feb 2027):\nName: \nComing: Yes / No\nGuests: '));
  });

  /* ---------- RSVP form ---------- */
  $(document).on('change', 'input[name=attending]', function () {
    $('.am-choice').removeClass('am-invalid');
    $('.am-when-coming').toggleClass('is-hidden', this.value === 'no');
  });

  $('#am-rsvp-form').on('submit', function (e) {
    e.preventDefault();
    var $f = $(this), $msg = $f.find('.am-form-msg'), $btn = $f.find('button');
    var name = $.trim($('#rsvp-name').val());
    var attending = $f.find('input[name=attending]:checked').val();
    $f.find('.am-invalid').removeClass('am-invalid');

    if (!name) { $('#rsvp-name').addClass('am-invalid').focus(); $msg.text('Please tell us your name.'); return; }
    if (!attending) { $('.am-choice').addClass('am-invalid'); $msg.text('Please choose whether you can join us.'); return; }

    var payload = {
      type: 'rsvp',
      name: name.slice(0, 60),
      phone: $.trim($('#rsvp-phone').val()).slice(0, 20),
      attending: attending,
      guests: attending === 'no' ? 0 : Number($('#rsvp-guests').val()) || 1,
      event: attending === 'no' ? '' : $('#rsvp-event').val()
    };

    $btn.prop('disabled', true).text('Sending…');
    $msg.text('');
    Promise.resolve(send(payload)).then(function () {
      var first = name.split(' ')[0];
      var thanks = attending === 'yes' ? 'Thank you, ' + first + '! We can\'t wait to celebrate with you.'
        : attending === 'maybe' ? 'Thank you, ' + first + '. We hope you can make it!'
        : 'Thank you for letting us know, ' + first + '. You\'ll be missed!';
      $msg.text(thanks);
      $f[0].reset();
      $('.am-when-coming').removeClass('is-hidden');
      refresh();
    }).catch(function () {
      $msg.html('Sorry, that didn\'t go through. Please try again, or <a target="_blank" rel="noopener" href="' +
        waLink('RSVP – ' + name + ': ' + attending + ', guests: ' + payload.guests + ' (' + payload.event + ')') +
        '">send it on WhatsApp</a>.');
    }).then(function () {
      $btn.prop('disabled', false).text('Send my response');
    });
  });

  /* ---------- Wishes form ---------- */
  $('#wish-message').on('input', function () { $('#wish-count').text(this.value.length + ' / 300'); });

  $('#am-wish-form').on('submit', function (e) {
    e.preventDefault();
    var $f = $(this), $msg = $f.find('.am-form-msg'), $btn = $f.find('button');
    var name = $.trim($('#wish-name').val());
    var message = $.trim($('#wish-message').val());
    $f.find('.am-invalid').removeClass('am-invalid');
    if (!name) { $('#wish-name').addClass('am-invalid').focus(); $msg.text('Please add your name.'); return; }
    if (!message) { $('#wish-message').addClass('am-invalid').focus(); $msg.text('Please write a message for the couple.'); return; }

    $btn.prop('disabled', true).text('Sending…');
    $msg.text('');
    Promise.resolve(send({ type: 'wish', name: name.slice(0, 60), message: message.slice(0, 300) })).then(function () {
      $msg.text('Thank you! Your blessings have been added.');
      $f[0].reset();
      $('#wish-count').text('0 / 300');
      refresh();
    }).catch(function () {
      $msg.text('Sorry, your message could not be sent. Please try again.');
    }).then(function () {
      $btn.prop('disabled', false).text('Send my blessings');
    });
  });

  /* ---------- music toggle ---------- */
  $(function () {
    var audio = document.getElementById('am-audio');
    var $b = $('#am-music');
    if (!audio) { $b.hide(); return; }
    $b.on('click', function () {
      if (audio.paused) {
        var p = audio.play();
        if (p && p.catch) p.catch(function () {});
        $b.addClass('is-playing').attr({ 'aria-label': 'Pause music', title: 'Pause music' });
      } else {
        audio.pause();
        $b.removeClass('is-playing').attr({ 'aria-label': 'Play music', title: 'Play music' });
      }
    });
  });

})(jQuery);
