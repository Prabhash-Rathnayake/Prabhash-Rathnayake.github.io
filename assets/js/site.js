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

  /* ---------- "Is 88 beats per minute normal?" ---------- */
  var strip = $('.strip');
  if (strip) {
    var LO = 40, HI = 130;
    var modes = [
      { lo: 60, hi: 100, band: 'Adults at rest: 60 to 100',
        s: 'Not asked.', p: 'Not asked. This is a range for everyone.',
        inside: 'Nothing to report.', above: 'High for an adult at rest. Flag it.', below: 'Low for an adult at rest. Flag it.' },
      { lo: 56, hi: 74, band: 'This person: 56 to 74',
        s: 'Not asked.', p: 'Usually between 56 and 74.',
        inside: 'Nothing to report.', above: 'High for this person. Flag it.', below: 'Low for this person. Flag it.' },
      { lo: 72, hi: 94, band: 'This person, here: 72 to 94',
        s: 'A busy junction in heavy rain.', p: 'In moments like this, usually between 72 and 94.',
        inside: 'Normal for this person, here. Stay quiet.', above: 'High, even for this moment. Worth a gentle check.', below: 'Unusually low for this moment. Check the sensor first.' }
    ];
    var mode = 0, input = $('input', strip), band = $('.band', strip), label = $('.band b', strip), stem = $('.stem', strip);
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

  /* ---------- video tabs ---------- */
  var tabs = $$('.tabs [role="tab"]');
  var show = function (i, focus) {
    tabs.forEach(function (t, k) {
      var on = k === i, pane = document.getElementById(t.getAttribute('aria-controls'));
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      pane.hidden = !on;
      if (!on) { var v = $('video', pane); if (v) v.pause(); }
    });
    if (focus) tabs[i].focus();
  };
  tabs.forEach(function (t, i) {
    t.addEventListener('click', function () { show(i); });
    t.addEventListener('keydown', function (e) {
      var d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (d) { e.preventDefault(); show((i + d + tabs.length) % tabs.length, true); }
    });
  });
  if (tabs.length) show(0);

  /* ---------- chapters jump into the video ---------- */
  $$('.chapters button').forEach(function (b) {
    b.addEventListener('click', function () {
      var v = $('video', b.closest('.pane')), t = Number(b.getAttribute('data-t'));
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
