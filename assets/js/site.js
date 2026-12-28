/* Small, dependency-free behaviour for the page. Everything still reads without it. */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* ---------- menu on small screens ---------- */
  var top = $('.top'), menu = $('.menu');
  if (menu) {
    var setMenu = function (open) {
      top.classList.toggle('open', open);
      menu.setAttribute('aria-expanded', String(open));
      menu.textContent = open ? 'Close' : 'Menu';
    };
    menu.addEventListener('click', function () { setMenu(!top.classList.contains('open')); });
    $$('nav a', top).forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && top.classList.contains('open')) { setMenu(false); menu.focus(); }
    });
  }

  /* ---------- mark the section being read ---------- */
  var links = $$('.top nav a[href^="#"]');
  var targets = links.map(function (a) { return document.getElementById(a.getAttribute('href').slice(1)); });
  var ticking = false;
  var mark = function () {
    ticking = false;
    var line = window.innerHeight * 0.35, now = -1;
    targets.forEach(function (t, i) { if (t && t.getBoundingClientRect().top <= line) now = i; });
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) now = links.length - 1;
    links.forEach(function (a, i) {
      if (i === now) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
    });
  };
  window.addEventListener('scroll', function () {
    if (!ticking) { ticking = true; window.requestAnimationFrame(mark); }
  }, { passive: true });
  mark();

  /* ---------- "Is a heart rate of 88 normal?" ---------- */
  var strip = $('.strip');
  if (strip) {
    var LO = 40, HI = 130;
    var modes = [
      { lo: 60, hi: 100, band: 'Adults at rest: 60 to 100',
        s: 'Not looked at.', p: 'Not looked at. This range is for every adult.',
        inside: 'Normal. Nothing to report.', above: 'High for an adult at rest. Flag it.', below: 'Low for an adult at rest. Flag it.' },
      { lo: 56, hi: 74, band: 'This person: 56 to 74',
        s: 'Not looked at.', p: 'Usually between 56 and 74.',
        inside: 'Normal for this person. Nothing to report.', above: 'High for this person. Flag it.', below: 'Low for this person. Flag it.' },
      { lo: 72, hi: 94, band: 'This person, here: 72 to 94',
        s: 'A busy junction in heavy rain.', p: 'In moments like this, usually between 72 and 94.',
        inside: 'Normal for this person, here. Stay quiet.', above: 'High, even for this moment. Worth a gentle check.', below: 'Unusually low for this moment. Check the sensor first.' }
    ];
    var mode = 2, input = $('input', strip), band = $('.band', strip), label = $('.band b', strip), stem = $('.stem', strip);
    var out = { s: $('#r-s'), p: $('#r-p'), r: $('#r-r') }, title = $('#r-bpm'), picks = $$('.compare button');
    var pct = function (v) { return (v - LO) / (HI - LO) * 100; };
    var draw = function () {
      var m = modes[mode], v = Number(input.value);
      strip.setAttribute('data-mode', String(mode));
      band.style.left = pct(m.lo) + '%';
      band.style.width = (pct(m.hi) - pct(m.lo)) + '%';
      label.textContent = m.band;
      stem.style.left = pct(v) + '%';
      title.textContent = String(v);
      out.s.textContent = m.s;
      out.p.textContent = m.p;
      out.r.textContent = v > m.hi ? m.above : v < m.lo ? m.below : m.inside;
      input.setAttribute('aria-valuetext', v + ' beats per minute');
      picks.forEach(function (b, i) { b.setAttribute('aria-pressed', String(i === mode)); });
    };
    picks.forEach(function (b, i) { b.addEventListener('click', function () { mode = i; draw(); }); });
    input.addEventListener('input', draw);
    draw();
  }

  /* ---------- chapters jump into the video ---------- */
  $$('.chapters button').forEach(function (b) {
    b.addEventListener('click', function () {
      var v = $('video', b.closest('.pane, .vid')), t = Number(b.getAttribute('data-t'));
      var go = function () { v.currentTime = t; var p = v.play(); if (p && p.catch) p.catch(function () {}); };
      if (v.readyState >= 1) go();
      else { v.addEventListener('loadedmetadata', go, { once: true }); v.preload = 'metadata'; v.load(); }
      var r = v.getBoundingClientRect();
      if (r.top < 64 || r.bottom > window.innerHeight) v.scrollIntoView({ block: 'center' });
    });
  });

  /* ---------- one video at a time ---------- */
  document.addEventListener('play', function (e) {
    $$('video').forEach(function (v) { if (v !== e.target) v.pause(); });
  }, true);

  /* ---------- the replay screen, explained ---------- */
  var zones = $$('.zone'), keys = $$('.key button'), pinned = -1;
  var light = function (i) {
    zones.forEach(function (z, k) { z.classList.toggle('on', k === i); });
    keys.forEach(function (b, k) { b.setAttribute('aria-pressed', String(k === i)); });
  };
  keys.forEach(function (b, i) {
    b.addEventListener('click', function () { pinned = pinned === i ? -1 : i; light(pinned); });
    b.addEventListener('mouseenter', function () { light(i); });
    b.addEventListener('mouseleave', function () { light(pinned); });
  });
  zones.forEach(function (z, i) {
    z.addEventListener('mouseenter', function () { light(i); });
    z.addEventListener('mouseleave', function () { light(pinned); });
    z.addEventListener('click', function () { pinned = pinned === i ? -1 : i; light(pinned); });
  });

  /* ---------- the five levels ---------- */
  var ladder = $('.ladder');
  if (ladder) {
    var steps = $$('.steps button', ladder), say = $('output', ladder);
    var pick = function (i) {
      steps.forEach(function (b, k) { b.setAttribute('aria-pressed', String(k === i)); });
      say.textContent = steps[i].getAttribute('data-say');
    };
    steps.forEach(function (b, i) { b.addEventListener('click', function () { pick(i); }); });
    pick(0);
  }

  /* ---------- heart rate: finger sensor against camera ---------- */
  var hr = $('#hr');
  if (hr) {
    var says = {
      clean: ['Off by 1.4 beats on average.', 'With clean video, the camera follows the heart closely.'],
      squeezed: ['Off by 22 beats on average.', 'The same video, saved the ordinary way. The tiny colour changes are mostly gone, and the camera often gets it wrong.'],
      small: ['Off by 37 beats on average.', 'Now the face is also only 60 pixels wide. These numbers mean nothing.']
    };
    var series = {}, kind = 'clean', scrub = $('.plot input', hr), kinds = $$('.picks button', hr);
    ['true', 'clean', 'squeezed', 'small'].forEach(function (k) { series[k] = hr.getAttribute('data-' + k).split(',').map(Number); });
    var point = function () {
      var i = Number(scrub.value), a = series['true'][i], b = series[kind][i];
      $('#hr-a').textContent = a; $('#hr-b').textContent = b; $('#hr-s').textContent = i;
      $('.cur', hr).style.left = i * 2 + '%';
      scrub.setAttribute('aria-valuetext', i + ' seconds. Finger sensor ' + a + ', camera ' + b + ' beats per minute.');
    };
    var choose = function (k) {
      kind = k;
      kinds.forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-k') === k)); });
      $('#hr-line').setAttribute('points', series[k].map(function (v, i) { return i + ',' + (140 - v); }).join(' '));
      var v = $('#hr-v'), strong = document.createElement('b');
      strong.textContent = says[k][0]; v.textContent = ' ' + says[k][1]; v.insertBefore(strong, v.firstChild);
      point();
    };
    kinds.forEach(function (b) { b.addEventListener('click', function () { choose(b.getAttribute('data-k')); }); });
    scrub.addEventListener('input', point);
    scrub.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse' || e.buttons) return;
      var r = $('svg', hr).getBoundingClientRect();
      scrub.value = Math.round(Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * 50); point();
    });
    choose('clean');
  }

  /* ---------- papers by topic ---------- */
  var filters = $$('.filters button'), papers = $$('.papers > li'), count = $('#paper-count');
  filters.forEach(function (b) {
    b.addEventListener('click', function () {
      var f = b.getAttribute('data-f'), n = 0;
      filters.forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
      papers.forEach(function (p) {
        var on = f === 'all' || p.getAttribute('data-topic').split(' ').indexOf(f) > -1;
        p.hidden = !on; if (on) n++;
      });
      $$('.group').forEach(function (g) { g.hidden = !$('.papers > li:not([hidden])', g); });
      if (count) count.textContent = n + (n === 1 ? ' paper shown' : ' papers shown');
    });
  });

  /* ---------- copy a citation ---------- */
  $$('.cite').forEach(function (d) {
    if (!navigator.clipboard) return;
    var b = document.createElement('button');
    b.type = 'button';
    b.textContent = 'Copy BibTeX';
    b.addEventListener('click', function () {
      navigator.clipboard.writeText($('pre', d).textContent + '\n').then(function () { b.textContent = 'Copied'; }, function () { b.textContent = 'Select the text to copy it'; });
      setTimeout(function () { b.textContent = 'Copy BibTeX'; }, 2400);
    });
    d.appendChild(b);
  });

  /* ---------- YouTube loads only when asked ---------- */
  $$('a.yt').forEach(function (a) {
    a.addEventListener('click', function (e) {
      if (e.ctrlKey || e.metaKey || e.shiftKey || e.button) return;
      e.preventDefault();
      var f = document.createElement('iframe');
      f.src = 'https://www.youtube-nocookie.com/embed/' + a.getAttribute('data-id') + '?autoplay=1&rel=0';
      f.title = a.getAttribute('data-title');
      f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
      f.referrerPolicy = 'strict-origin-when-cross-origin';
      $$('video').forEach(function (v) { v.pause(); });
      a.replaceWith(f);
      f.focus();
    });
  });
})();
