(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var ICON_ARROW = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M1 8h13M9 3l5 5-5 5"/></svg>';

  /* Header: solid after scrolling past the hero, hides on scroll down */
  var header = $('.site-header');
  var lastY = 0;
  function onScroll() {
    var y = window.scrollY;
    var threshold = document.body.classList.contains('page-solid') ? 0 : window.innerHeight * 0.75;
    header.classList.toggle('solid', y > threshold);
    header.classList.toggle('hidden', y > lastY && y > 400 && !document.body.classList.contains('menu-open'));
    lastY = y;
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* Mobile menu */
  var toggle = $('.menu-toggle');
  if (toggle) {
    toggle.addEventListener('click', function () {
      var open = document.body.classList.toggle('menu-open');
      toggle.setAttribute('aria-expanded', String(open));
      document.body.style.overflow = open ? 'hidden' : '';
    });
    $$('.mobile-menu a').forEach(function (a) {
      a.addEventListener('click', function () {
        document.body.classList.remove('menu-open');
        toggle.setAttribute('aria-expanded', 'false');
        document.body.style.overflow = '';
      });
    });
  }

  /* Reveal on scroll */
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    window.viziaReveal = function (el) { io.observe(el); };
    $$('.reveal').forEach(window.viziaReveal);
  } else {
    $$('.reveal').forEach(function (el) { el.classList.add('in'); });
    window.viziaReveal = function (el) { el.classList.add('in'); };
  }

  /* Video: muted, looping background player, loaded when the section comes near the viewport */
  var film = $('.film');
  if (film) {
    var vid = film.getAttribute('data-video');
    var sound = $('.film-sound', film);
    var frame = null;
    if (location.protocol === 'file:') {
      /* YouTube refuses embeds from pages without a Referer (error 153), i.e. pages opened from disk.
         There the poster stays and the button opens the video on YouTube; on the real domain it autoplays. */
      $('span', sound).textContent = 'Predvajaj na YouTubu';
      sound.addEventListener('click', function () { window.open('https://www.youtube.com/watch?v=' + vid, '_blank', 'noopener'); });
    } else {
      var send = function (func, args) {
        if (frame) frame.contentWindow.postMessage(JSON.stringify({ event: 'command', func: func, args: args || [] }), '*');
      };
      var load = function () {
        frame = document.createElement('iframe');
        frame.src = 'https://www.youtube-nocookie.com/embed/' + vid + '?autoplay=1&mute=1&loop=1&playlist=' + vid +
          '&controls=0&rel=0&playsinline=1&iv_load_policy=3&disablekb=1&enablejsapi=1&origin=' + encodeURIComponent(location.origin);
        frame.title = 'Video z gradbišča';
        frame.tabIndex = -1;
        frame.setAttribute('aria-hidden', 'true');
        frame.referrerPolicy = 'strict-origin-when-cross-origin';
        frame.allow = 'autoplay; encrypted-media; picture-in-picture';
        frame.addEventListener('load', function () { setTimeout(function () { film.classList.add('playing'); }, 3500); }); /* after YouTube's title and spinner fade */
        film.insertBefore(frame, $('.film-ui', film));
      };
      if ('IntersectionObserver' in window) {
        new IntersectionObserver(function (entries) {
          entries.forEach(function (e) {
            if (e.isIntersecting && !frame) load();
            else if (frame) send(e.isIntersecting ? 'playVideo' : 'pauseVideo');
          });
        }, { rootMargin: '300px 0px' }).observe(film);
      } else {
        load();
      }
      sound.addEventListener('click', function () {
        var on = sound.getAttribute('aria-pressed') !== 'true';
        send(on ? 'unMute' : 'mute');
        if (on) send('setVolume', [80]);
        sound.setAttribute('aria-pressed', String(on));
        $('span', sound).textContent = on ? 'Izklopi zvok' : 'Vklopi zvok';
      });
    }
  }

  /* Inquiry form: compose an email to the office (no backend on a static host) */
  var form = $('#inquiry');
  if (form) {
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var d = new FormData(form);
      var status = $('.form-status', form);
      if (!d.get('ime') || !d.get('email')) {
        status.textContent = 'Prosimo, vpišite ime in elektronski naslov.';
        return;
      }
      var body = [
        'Ime: ' + d.get('ime'),
        'E-pošta: ' + d.get('email'),
        'Telefon: ' + (d.get('telefon') || '—'),
        'Vrsta projekta: ' + (d.get('projekt') || '—'),
        'Lokacija: ' + (d.get('lokacija') || '—'),
        'Okvirni začetek: ' + (d.get('zacetek') || '—'),
        '',
        d.get('sporocilo') || ''
      ].join('\n');
      var subject = 'Povpraševanje – ' + (d.get('projekt') || 'lesena gradnja');
      window.location.href = 'mailto:info@lesenegradnje.si?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
      status.textContent = 'Odpira se vaš poštni program s pripravljenim sporočilom. Hvala!';
    });
  }

  /* Lightbox */
  var lb = $('.lightbox');
  var lbList = [], lbIndex = 0, lbTitle = '';
  function lbShow() {
    var img = $('.lb-stage img', lb);
    img.src = lbList[lbIndex];
    img.alt = lbTitle + ' – fotografija ' + (lbIndex + 1);
    $('.lb-count', lb).textContent = (lbIndex + 1) + ' / ' + lbList.length;
    $('.lb-title', lb).textContent = lbTitle;
    [lbIndex - 1, lbIndex + 1].forEach(function (i) {
      if (lbList[i]) { var p = new Image(); p.src = lbList[i]; }
    });
  }
  function lbStep(d) { lbIndex = (lbIndex + d + lbList.length) % lbList.length; lbShow(); }
  function lbClose() { lb.classList.remove('open'); document.body.style.overflow = ''; if (lb._return) lb._return.focus(); }
  window.viziaOpenLightbox = function (list, index, title, trigger) {
    if (!lb) return;
    lbList = list; lbIndex = index; lbTitle = title; lb._return = trigger;
    lbShow();
    lb.classList.add('open');
    document.body.style.overflow = 'hidden';
    $('.lb-close', lb).focus();
  };
  if (lb) {
    $('.lb-prev', lb).addEventListener('click', function () { lbStep(-1); });
    $('.lb-next', lb).addEventListener('click', function () { lbStep(1); });
    $('.lb-close', lb).addEventListener('click', lbClose);
    $('.lb-stage', lb).addEventListener('click', function (e) { if (e.target === e.currentTarget) lbClose(); });
    document.addEventListener('keydown', function (e) {
      if (!lb.classList.contains('open')) return;
      if (e.key === 'Escape') lbClose();
      if (e.key === 'ArrowLeft') lbStep(-1);
      if (e.key === 'ArrowRight') lbStep(1);
    });
    var tx = null;
    lb.addEventListener('touchstart', function (e) { tx = e.touches[0].clientX; }, { passive: true });
    lb.addEventListener('touchend', function (e) {
      if (tx === null) return;
      var dx = e.changedTouches[0].clientX - tx;
      if (Math.abs(dx) > 50) lbStep(dx < 0 ? 1 : -1);
      tx = null;
    });
  }

  var P = window.VIZIA_PROJECTS || [];
  function urls(p) { return p.photos.map(function (f) { return window.viziaPhoto(p, f); }); }

  /* Home: build-sequence strip from the featured project */
  var track = $('.strip-track');
  if (track && P.length) {
    var feat = P[0];
    var list = urls(feat);
    var picks = [27, 8, 3, 12, 4, 6, 0, 7, 1];
    var labels = ['Načrtovanje', 'Dvig prvih sten', 'Montaža z avtodvigalom', 'Nosilne stene', 'Zatrepi iz CLT', 'Notranji prostori', 'Ostrešje', 'Špirovci', 'Zaključena hiša'];
    picks.forEach(function (i, n) {
      var fig = document.createElement('figure');
      fig.innerHTML = '<button type="button" aria-label="Odpri fotografijo: ' + labels[n] + '"><img loading="lazy" src="' + list[i] + '" alt="' + feat.title + ' – ' + labels[n] + '"></button>' +
        '<figcaption><span class="num">' + String(n + 1).padStart(2, '0') + '</span>' + labels[n] + '</figcaption>';
      $('button', fig).addEventListener('click', function (e) { window.viziaOpenLightbox(list, i, feat.title, e.currentTarget); });
      track.appendChild(fig);
    });
  }

  /* Projects page */
  var albums = $('#albums');
  if (albums && P.length) {
    var filterWrap = $('.filters .wrap');
    var cats = [
      { id: 'all', label: 'Vse' },
      { id: 'hise', label: 'Hiše' },
      { id: 'prenove', label: 'Prizidki in prenove' },
      { id: 'suhomontaza', label: 'Suhomontaža' }
    ];
    cats.forEach(function (c) {
      var n = c.id === 'all' ? P.length : P.filter(function (p) { return p.category === c.id; }).length;
      var b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('aria-pressed', c.id === 'all' ? 'true' : 'false');
      b.innerHTML = c.label + '<sup>' + n + '</sup>';
      b.addEventListener('click', function () {
        $$('button', filterWrap).forEach(function (x) { x.setAttribute('aria-pressed', 'false'); });
        b.setAttribute('aria-pressed', 'true');
        $$('.album', albums).forEach(function (a) { a.hidden = !(c.id === 'all' || a.dataset.cat === c.id); });
      });
      filterWrap.appendChild(b);
    });

    P.forEach(function (p, idx) {
      var list = urls(p);
      var sec = document.createElement('section');
      sec.className = 'album';
      sec.id = p.id;
      sec.dataset.cat = p.category;
      sec.innerHTML =
        '<div class="wrap">' +
          '<div class="album-head reveal">' +
            '<span class="idx">' + String(idx + 1).padStart(2, '0') + '</span>' +
            '<div><h2>' + p.title + '</h2><p>' + p.summary + '</p></div>' +
            '<div class="meta"><strong>' + p.type + '</strong>' + (p.place ? p.place + ' · ' : '') + list.length + (list.length === 1 ? ' fotografija' : list.length === 2 ? ' fotografiji' : list.length < 5 ? ' fotografije' : ' fotografij') + '</div>' +
          '</div>' +
          '<div class="masonry"></div>' +
        '</div>';
      var grid = $('.masonry', sec);
      var LIMIT = 12;
      function add(i) {
        var b = document.createElement('button');
        b.type = 'button';
        b.setAttribute('aria-label', 'Povečaj fotografijo ' + (i + 1) + ' – ' + p.title);
        b.innerHTML = '<img loading="lazy" src="' + list[i] + '" alt="' + p.title + ' – fotografija ' + (i + 1) + '">';
        b.addEventListener('click', function () { window.viziaOpenLightbox(list, i, p.title, b); });
        return b;
      }
      list.slice(0, LIMIT).forEach(function (_, i) { grid.appendChild(add(i)); });
      if (list.length > LIMIT) {
        var more = document.createElement('button');
        more.type = 'button';
        more.className = 'more-btn';
        more.textContent = 'Pokaži še ' + (list.length - LIMIT) + ' fotografij';
        more.addEventListener('click', function () {
          more.remove();
          list.slice(LIMIT).forEach(function (_, j) { grid.appendChild(add(LIMIT + j)); });
        });
        grid.appendChild(more);
      }
      albums.appendChild(sec);
      $$('.reveal', sec).forEach(window.viziaReveal);
    });

    if (location.hash) {
      var target = document.getElementById(location.hash.slice(1));
      if (target) setTimeout(function () { target.scrollIntoView(); }, 50);
    }
  }

  /* FAQ: animate details open/close instead of the native jump */
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  $$('.faq details').forEach(function (d) {
    var summary = $('summary', d);
    var anim = null;
    summary.addEventListener('click', function (e) {
      if (reduceMotion || !d.animate) return;
      e.preventDefault();
      var opening = !d.open || d.classList.contains('closing');
      var start = d.offsetHeight + 'px';
      if (anim) anim.cancel();
      d.style.overflow = 'hidden';
      if (opening) {
        d.classList.remove('closing');
        d.open = true;
      } else {
        d.classList.add('closing');
      }
      var end = opening ? d.scrollHeight + 'px' : summary.offsetHeight + 'px';
      anim = d.animate({ height: [start, end] }, { duration: opening ? 420 : 320, easing: 'cubic-bezier(0.2, 0.7, 0.1, 1)' });
      anim.onfinish = function () {
        anim = null;
        if (!opening) { d.open = false; d.classList.remove('closing'); }
        d.style.overflow = '';
      };
    });
  });

  $$('.year').forEach(function (el) { el.textContent = new Date().getFullYear(); });
})();
