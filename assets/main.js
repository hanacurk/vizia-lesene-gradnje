(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Scroll motion ----------
     onView(el, from, to, fn) follows el from `from` to `to` (fractions of the screen height, measured at its top edge)
     and passes on progress 0..1, eased and never backwards. Without fn it sets --p, and the stylesheet does the rest.
     Only photos, drawings and lines move; text stays put. With reduced motion everything simply starts finished. */
  var tracked = [], ticking = false;
  function follow() {
    var busy = false, h = innerHeight, end = scrollY + h > document.documentElement.scrollHeight - 4;
    tracked = tracked.filter(function (t) {
      var top = t.el.getBoundingClientRect().top / h;
      t.aim = end && top < 1 ? 1 : Math.max(t.aim, clamp((t.from - top) / (t.from - t.to), 0, 1)); /* at the page's end there is no more scrolling to wait for */
      if (t.now === t.aim) return t.now < 1;
      t.now += (t.aim - t.now) * 0.13; if (t.aim - t.now < 0.002) t.now = t.aim;
      t.fn(t.now); if (t.now !== t.aim) busy = true;
      return t.now < 1;
    });
    if (busy) requestAnimationFrame(follow); else ticking = false;
  }
  function wake() { if (!ticking && tracked.length) { ticking = true; requestAnimationFrame(follow); } }
  function onView(el, from, to, fn) {
    if (calm || !el) return;
    fn = fn || function (p) { el.style.setProperty('--p', p.toFixed(3)); };
    fn(0); tracked.push({ el: el, from: from, to: to, fn: fn, now: 0, aim: 0 }); wake();
  }
  addEventListener('scroll', wake, { passive: true }); addEventListener('resize', wake);

  onView($('.film-house'), 1.05, 0.55);
  $$('.houses').forEach(function (row) {
    $$('.house', row).forEach(function (h, i) { onView(row, 0.92 - i * 0.05, 0.42 - i * 0.05, function (p) { h.style.setProperty('--p', p.toFixed(3)); }); });
  });
  $$('.strip').forEach(function (el) { onView(el, 0.98, 0.45); });
  $$('.faq details').forEach(function (el) { onView(el, 0.95, 0.6); });
  $$('.sketch dl div').forEach(function (el) { onView(el, 0.98, 0.7); });

  /* ---------- Header ---------- */
  var header = $('.site-header'), build = $('.build'), lastY = 0;
  function onScroll() {
    var y = scrollY, inScene = build && y < build.offsetHeight - 80;
    header.classList.toggle('solid', build ? !inScene : y > 40);
    header.classList.toggle('hidden', y > lastY && y > 300 && !document.body.classList.contains('menu-open'));
    lastY = y; tint();
  }
  /* Safari colours the strip behind the clock like the body, so the body follows whatever is at the top */
  var blocks = $$('main > section, main > div, .site-footer'), tinted = '';
  function tint() {
    var cover = $('.lightbox.open') || (document.body.classList.contains('menu-open') && $('.mobile-menu'));
    var el = cover || blocks.filter(function (b) { var r = b.getBoundingClientRect(); return r.top <= 1 && r.bottom > 1; })[0];
    if (!cover && header.classList.contains('solid') && !header.classList.contains('hidden')) el = header;
    var c = el ? getComputedStyle(el).backgroundColor : '';
    if (el === header || c === 'rgba(0, 0, 0, 0)') c = '';
    if (c !== tinted) document.body.style.backgroundColor = tinted = c;
  }
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  var toggle = $('.menu-toggle');
  function menu(open) {
    document.body.classList.toggle('menu-open', open);
    document.body.style.overflow = open ? 'hidden' : '';
    toggle.setAttribute('aria-expanded', String(open));
    $$('main, .site-footer').forEach(function (el) { el.inert = open; });
    tint();
  }
  toggle.addEventListener('click', function () { menu(!document.body.classList.contains('menu-open')); });
  $$('.mobile-menu a').forEach(function (a) { a.addEventListener('click', function () { menu(false); }); });
  addEventListener('keydown', function (e) { if (e.key === 'Escape' && document.body.classList.contains('menu-open')) { menu(false); toggle.focus(); } });

  /* ---------- Video: muted looping background, loaded when it comes near ---------- */
  var film = $('.film');
  if (film) {
    var vid = film.dataset.video, pause = $('.film-pause'), frame = null;
    if (location.protocol === 'file:') {
      /* YouTube refuses embeds on pages opened from disk (error 153), so link out there instead */
      pause.textContent = 'Predvajaj na YouTubu';
      pause.addEventListener('click', function () { window.open('https://www.youtube.com/watch?v=' + vid, '_blank', 'noopener'); });
    } else {
      var stopped = calm, near = false, reveal = 0, state = null; /* with reduced motion the video waits for a click */
      var send = function (func) { if (frame) frame.contentWindow.postMessage(JSON.stringify({ event: 'command', func: func, args: [] }), '*'); };
      var load = function () {
        frame = document.createElement('iframe');
        frame.referrerPolicy = 'strict-origin-when-cross-origin';
        frame.allow = 'autoplay; encrypted-media; picture-in-picture';
        frame.title = 'Video z gradbišča'; frame.tabIndex = -1;
        frame.src = 'https://www.youtube-nocookie.com/embed/' + vid + '?autoplay=1&mute=1&loop=1&playlist=' + vid +
          '&controls=0&rel=0&playsinline=1&iv_load_policy=3&disablekb=1&enablejsapi=1&origin=' + encodeURIComponent(location.origin);
        frame.addEventListener('load', function () { frame.contentWindow.postMessage('{"event":"listening","id":1}', '*'); show(9000); });
        $('.film-view').appendChild(frame);
      };
      /* YouTube shows its own title and buttons for about three seconds whenever it starts, so the still photo
         covers it until it has really been playing that long. The 9 s above is only for when it reports nothing. */
      addEventListener('message', function (e) {
        if (!frame || e.source !== frame.contentWindow) return;
        var info; try { info = JSON.parse(e.data).info; } catch (err) { return; }
        var now = info && typeof info === 'object' ? info.playerState : undefined;
        if (now === undefined || now === state) return;
        state = now;
        if (now === 1) show(3500);
        else if (now === 2 || now === 0) { clearTimeout(reveal); film.classList.remove('playing'); }
      });
      var show = function (ms) { clearTimeout(reveal); reveal = setTimeout(function () { if (!stopped) film.classList.add('playing'); }, ms); };
      var update = function () {
        pause.textContent = stopped ? 'Predvajaj video' : 'Ustavi video';
        if (stopped) { clearTimeout(reveal); film.classList.remove('playing'); }
        if (!stopped && near && !frame) return load();
        send(!stopped && near ? 'playVideo' : 'pauseVideo');
      };
      new IntersectionObserver(function (es) { near = es[es.length - 1].isIntersecting; update(); }, { rootMargin: '400px 0px' }).observe(film);
      pause.addEventListener('click', function () { stopped = !stopped; update(); });
      update();
    }
  }

  /* ---------- Small axonometric drawing kit, shared by the wall and the sketch ---------- */
  var INK = '#24160f';
  function projector(yaw, pitch, scale, ox, oy) {
    var ca = Math.cos(yaw), sa = Math.sin(yaw), cb = Math.cos(pitch), sb = Math.sin(pitch);
    return function (x, y, z) {
      return [ox + (x * ca - z * sa) * scale, oy + (-y * cb + (x * sa + z * ca) * sb) * scale];
    };
  }
  function path(pts, close) { return 'M' + pts.map(function (p) { return p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join('L') + (close === false ? '' : 'Z'); }
  function shade(hex, k) {
    var n = parseInt(hex.slice(1), 16);
    return 'rgb(' + [n >> 16, n >> 8 & 255, n & 255].map(function (c) { return Math.round(clamp(c * k, 0, 255)); }) + ')';
  }

  /* ---------- Wall section ---------- */
  var WALLS = {
    clt: {
      text: 'Stena je ena sama masivna plošča iz navzkrižno lepljenih desk. Nosi hišo, znotraj pa lahko ostane vidna. Izolacija pride v celoti na zunanjo stran.',
      layers: [
        { name: 'Plošča CLT: nosi hišo', c: '#ead5ad', d: 14, kind: 'clt' },
        { name: 'Toplotna izolacija', c: '#cbb083', d: 20, kind: 'wool' },
        { name: 'Vetrna zaščita', c: '#8f3f28', d: 1.5 },
        { name: 'Letve in zrak za fasado', c: '#dcc197', d: 4, kind: 'battens' },
        { name: 'Lesena fasada', c: '#a06d42', d: 3, kind: 'boards' }
      ]
    },
    frame: {
      text: 'Hišo nosi okvir iz stebrov. Izolacija je med njimi, zato je pri enaki debelini stene toplotna zaščita boljša. Primerna je tudi za nadzidave, ker je lahka.',
      layers: [
        { name: 'Mavčna plošča', c: '#f6efe2', d: 2.5 },
        { name: 'Letve in prostor za napeljave', c: '#dcc197', d: 5, kind: 'battens' },
        { name: 'Plošča OSB: utrdi okvir in tesni', c: '#c9a673', d: 2.5, kind: 'osb' },
        { name: 'Leseni stebri, vmes izolacija', c: '#ead5ad', d: 18, kind: 'studs' },
        { name: 'Lesnovlaknena plošča', c: '#8d6b4b', d: 6 },
        { name: 'Letve in zrak za fasado', c: '#dcc197', d: 4, kind: 'battens' },
        { name: 'Lesena fasada', c: '#a06d42', d: 3, kind: 'boards' }
      ]
    }
  };
  var wallSvg = $('.wall-draw svg');
  if (wallSvg) {
    var kind = 'clt', spread = $('#spread'), list = $('.layers');
    var drawWall = function () {
      var L = WALLS[kind].layers, gap = spread.value / 100 * (kind === 'clt' ? 34 : 22), W = 130, HH = 150;
      var total = L.reduce(function (s, l) { return s + l.d; }, 0) + gap * (L.length - 1), z = -total / 2;
      var P = projector(0.72, 0.42, 2.55, 350, 420), out = '';
      L.forEach(function (l, i) {
        var z1 = z + l.d, cut = i * (88 / L.length), top = HH - i * (58 / L.length), x0 = -W / 2, x1 = W / 2 - cut, s = '';
        var box = function (a, b, y0, y1, za, zb, c, faces) {
          var st = ' stroke="' + INK + '" stroke-width="1.6" stroke-linejoin="round"/>';
          return '<path d="' + path([P(a, y1, za), P(b, y1, za), P(b, y1, zb), P(a, y1, zb)]) + '" fill="' + shade(c, 1.07) + '"' + st +
            '<path d="' + path([P(b, y0, za), P(b, y1, za), P(b, y1, zb), P(b, y0, zb)]) + '" fill="' + shade(c, 0.76) + '"' + st +
            '<path d="' + path([P(a, y0, zb), P(b, y0, zb), P(b, y1, zb), P(a, y1, zb)]) + '" fill="' + c + '"' + st + (faces || '');
        };
        var line = function (a, b, w, o) { return '<path d="' + path([a, b], false) + '" stroke="' + INK + '" stroke-width="' + (w || 1.1) + '" opacity="' + (o || 0.55) + '" fill="none"/>'; };
        var k, x, y;
        if (l.kind === 'battens' || l.kind === 'studs') {
          var n = l.kind === 'studs' ? 3 : 4, bw = l.kind === 'studs' ? 7 : 6;
          for (k = 0; k < n; k++) {
            x = x0 + k * (x1 - x0 - bw) / (n - 1);
            s += box(x, x + bw, 0, top, z, z1, l.c);
            if (l.kind === 'studs' && k < n - 1) s += box(x + bw, x + (x1 - x0 - bw) / (n - 1), 0, top - 16, z + 1, z1 - 1, '#d8c08e');
          }
        } else {
          s = box(x0, x1, 0, top, z, z1, l.c);
          if (l.kind === 'clt') {
            for (k = 1; k < 5; k++) { var zz = z + l.d * k / 5; s += line(P(x0, top, zz), P(x1, top, zz), 1.2, 0.8) + line(P(x1, 0, zz), P(x1, top, zz), 1.2, 0.8); }
            for (x = x0 + 14; x < x1 - 3; x += 14) s += line(P(x, 0, z1), P(x, top, z1), 1, 0.35);
          }
          if (l.kind === 'boards') for (y = 13; y < top; y += 13) s += line(P(x0, y, z1), P(x1, y, z1), 1.4, 0.8) + line(P(x1, y, z), P(x1, y, z1), 1.4, 0.8);
          if (l.kind === 'wool') for (y = 9; y < top; y += 9) for (x = x0 + 6 + (y % 2) * 5; x < x1 - 8; x += 17) s += line(P(x, y, z1), P(x + 7, y + 2.5, z1), 1.1, 0.4);
          if (l.kind === 'osb') for (y = 6; y < top - 3; y += 8) for (x = x0 + 4 + (y * 7 % 9); x < x1 - 8; x += 13) s += line(P(x, y, z1), P(x + 6, y + ((x * 3 + y) % 5) - 2, z1), 2, 0.28);
        }
        out += '<g class="layer" data-i="' + i + '">' + s + '</g>';
        z = z1 + gap;
      });
      wallSvg.innerHTML = out;
      pick(held);
    };
    /* hovering previews a layer; a click or tap holds it until it is clicked again */
    var held = null;
    var hold = function (i) {
      held = held === i ? null : i;
      $$('button', list).forEach(function (b, k) { b.setAttribute('aria-pressed', String(k === held)); });
      pick(held);
    };
    var pick = function (i) {
      wallSvg.classList.toggle('pick', i !== null);
      $$('g.layer', wallSvg).forEach(function (g) { g.classList.toggle('on', +g.dataset.i === i); });
      $$('button', list).forEach(function (b, k) { b.classList.toggle('on', k === i); });
    };
    var setWall = function (k) {
      kind = k; held = null;
      $$('[data-wall]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.wall === k)); });
      $('.wall-text').textContent = WALLS[k].text;
      list.innerHTML = WALLS[k].layers.map(function (l) { return '<li><button type="button" aria-pressed="false"><i style="background:' + l.c + '"></i>' + l.name + '</button></li>'; }).join('');
      $$('button', list).forEach(function (b, i) {
        b.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') pick(i); });
        b.addEventListener('pointerleave', function () { pick(held); });
        b.addEventListener('click', function () { hold(i); });
      });
      /* frame the drawing around its widest state, so nothing jumps while the slider moves */
      var v = spread.value; spread.value = 100; drawWall();
      var b = wallSvg.getBBox(); wallSvg.setAttribute('viewBox', [b.x - 6, b.y - 6, b.width + 12, b.height + 12].join(' '));
      spread.value = v; drawWall();
    };
    $$('[data-wall]').forEach(function (b) { b.addEventListener('click', function () { setWall(b.dataset.wall); }); });
    var own = false, start = +spread.value;
    spread.addEventListener('input', function () { own = true; drawWall(); });
    wallSvg.addEventListener('pointerover', function (e) { var g = e.target.closest('g.layer'); if (e.pointerType === 'mouse') pick(g ? +g.dataset.i : held); });
    wallSvg.addEventListener('pointerleave', function () { pick(held); });
    wallSvg.addEventListener('click', function (e) { var g = e.target.closest('g.layer'); hold(g ? +g.dataset.i : held); });
    setWall('clt');
    onView(wallSvg, 0.8, 0.08, function (p) { if (!own) { spread.value = start * p; drawWall(); } });
  }

  /* ---------- Drawn houses: one drawing function for the sketch, the presets and the street ---------- */
  var WOODS = [
    { name: 'smreka', c: '#f2e2c2' }, { name: 'macesen', c: '#a9713f' },
    { name: 'posivel les', c: '#b1a99c' }, { name: 'temna lazura', c: '#54392b' }
  ];
  function house(o) {
    var h = o.f === '2' ? 5.4 : o.f === '1.5' ? 3.8 : 2.7, t = Math.tan(o.a * Math.PI / 180), v = 0.6;
    return { f: o.f, l: o.l, w: o.w, a: o.a, wood: o.wood || 0, h: h, t: t, o: v, ridge: h + o.w / 2 * t, area: o.l * o.w, roof: (o.l + 2 * v) * (o.w + 2 * v) / Math.cos(o.a * Math.PI / 180) };
  }
  /* screen box of a house at scale 1, with some ground around it */
  function extent(s, yaw, pad) {
    var P = projector(yaw, 0.36, 1, 0, 0), X = s.l / 2, Z = s.w / 2, e = [];
    [-X - pad, X + pad].forEach(function (x) { [-Z - pad, Z + pad].forEach(function (z) { e.push(P(x, 0, z)); }); });
    [-X - s.o, X + s.o].forEach(function (x) { e.push(P(x, s.ridge + 0.3, 0)); });
    var xs = e.map(function (p) { return p[0]; }), ys = e.map(function (p) { return p[1]; });
    return { x0: Math.min.apply(0, xs), x1: Math.max.apply(0, xs), y0: Math.min.apply(0, ys), y1: Math.max.apply(0, ys) };
  }
  function drawn(s, P, q) {
    var X = s.l / 2, Z = s.w / 2, o = s.o, e = s.h - o * s.t, r = s.ridge, th = 0.24, out = '', wall = WOODS[s.wood].c, sw = q.sw || 2.4;
    var pane = q.lit || s.wood === 3 ? '#ffcf7d' : '#3a2a21', fascia = '#fbf1de';
    var poly = function (pts, c, w) { return '<path d="' + path(pts.map(function (p) { return P(p[0], p[1], p[2]); })) + '" fill="' + c + '" stroke="' + INK + '" stroke-width="' + (w || sw) + '" stroke-linejoin="round"/>'; };
    if (q.ground) out += poly([[-X - 1.1, 0, -Z - 1.1], [X + 1.1, 0, -Z - 1.1], [X + 1.1, 0, Z + 1.1], [-X - 1.1, 0, Z + 1.1]], q.ground, 0.01);
    /* far roof slope, seen under the gable overhang */
    out += poly([[-X - o, r + th, 0], [X + o, r + th, 0], [X + o, e + th, -Z - o], [-X - o, e + th, -Z - o]], '#2f2823');
    out += poly([[X, 0, Z], [X, s.h, Z], [X, r, 0], [X, s.h, -Z], [X, 0, -Z]], shade(wall, 0.84));
    out += poly([[-X, 0, Z], [X, 0, Z], [X, s.h, Z], [-X, s.h, Z]], wall);
    if (!q.plain) for (var x = -X + 0.5; x < X; x += 0.5) out += '<path d="' + path([P(x, 0, Z), P(x, s.h, Z)], false) + '" stroke="' + INK + '" stroke-width=".8" opacity=".3"/>';
    var n = Math.max(2, Math.round(s.l / 3.2)), step = s.l / n;
    (s.f === '2' ? [0, 2.7] : [0]).forEach(function (y) {
      for (var i = 0; i < n; i++) {
        var c = -X + step * (i + 0.5), door = y === 0 && i === Math.floor(n / 2), hw = door ? 0.55 : Math.min(0.85, step * 0.3), y0 = y + (door ? 0 : 0.7);
        out += poly([[c - hw, y0, Z], [c + hw, y0, Z], [c + hw, y + 2.1, Z], [c - hw, y + 2.1, Z]], door ? '#8f3f28' : pane, sw * 0.8);
      }
    });
    /* gable: big glazing, plus a loft window when there is room for one */
    var gw = Math.min(Z * 0.62, 2.6), by = s.f === '2' ? 3.5 : 3, ty = Math.min(by + 1.2, r - 1);
    out += poly([[X, 0, gw], [X, 2.2, gw], [X, 2.2, -gw], [X, 0, -gw]], pane, sw * 0.8);
    if ((s.f !== '1' || r > 4.9) && ty > by + 0.4) out += poly([[X, by, 0.7], [X, ty, 0.7], [X, ty, -0.7], [X, by, -0.7]], pane, sw * 0.8);
    out += poly([[-X - o, e + th, Z + o], [X + o, e + th, Z + o], [X + o, r + th, 0], [-X - o, r + th, 0]], q.roof || '#4c423b');
    out += poly([[X + o, e, Z + o], [X + o, e + th, Z + o], [X + o, r + th, 0], [X + o, r, 0]], fascia, sw * 0.8);
    out += poly([[X + o, e, -Z - o], [X + o, e + th, -Z - o], [X + o, r + th, 0], [X + o, r, 0]], fascia, sw * 0.8);
    return out + poly([[-X - o, e, Z + o], [X + o, e, Z + o], [X + o, e + th, Z + o], [-X - o, e + th, Z + o]], fascia, sw * 0.8);
  }

  /* ---------- Sketch your house ---------- */
  var sk = $('.sketch-draw');
  if (sk) {
    var form = $('.sketch-form'), yaw = 0.62, sl = $('#s-l'), swi = $('#s-w'), sp = $('#s-p');
    var num = function (v, d) { return v.toLocaleString('sl-SI', { minimumFractionDigits: d, maximumFractionDigits: d }); };
    var read = function () { return house({ f: form.elements.floors.value, wood: +form.elements.wood.value, l: +sl.value, w: +swi.value, a: +sp.value }); };
    $('.woods', form).innerHTML = WOODS.map(function (w, i) {
      return '<input type="radio" name="wood" id="wd' + i + '" value="' + i + '"' + (i ? '' : ' checked') + '><label for="wd' + i + '"><i style="background-color:' + w.c + '"></i>' + w.name.charAt(0).toUpperCase() + w.name.slice(1) + '</label>';
    }).join('');
    var drawHouse = function () {
      var s = read(), X = s.l / 2, Z = s.w / 2, b = extent(s, yaw, 1.6);
      var k = Math.min(780 / (b.x1 - b.x0), 480 / (b.y1 - b.y0), 44);
      var P = projector(yaw, 0.36, k, 430 - (b.x0 + b.x1) / 2 * k, 280 - (b.y0 + b.y1) / 2 * k);
      var dim = function (a, c, label, dx, dy) {
        var A = P.apply(0, a), B = P.apply(0, c);
        return '<path d="' + path([A, B], false) + '" stroke="' + INK + '" stroke-width="1.6"/><circle cx="' + A[0] + '" cy="' + A[1] + '" r="4" fill="' + INK + '"/><circle cx="' + B[0] + '" cy="' + B[1] + '" r="4" fill="' + INK + '"/><text x="' + ((A[0] + B[0]) / 2 + dx) + '" y="' + ((A[1] + B[1]) / 2 + dy) + '">' + label + '</text>';
      };
      sk.innerHTML = drawn(s, P, { ground: '#bda785' }) + dim([-X, 0, Z + 1.6], [X, 0, Z + 1.6], num(s.l, 1) + ' m', -14, 34) + dim([X + 1.6, 0, Z], [X + 1.6, 0, -Z], num(s.w, 1) + ' m', 44, 32);
      var outs = $$('output', form);
      outs[0].textContent = num(s.l, 1) + ' m'; outs[1].textContent = num(s.w, 1) + ' m'; outs[2].textContent = Math.round(s.a) + '°';
      $('#o-area').textContent = num(s.area, 0) + ' m²'; $('#o-roof').textContent = num(s.roof, 0) + ' m²'; $('#o-ridge').textContent = num(s.ridge, 1) + ' m';
    };

    /* A row of drawn houses to start from; the sketch grows into the one you pick */
    var PRESETS = [
      { name: 'Majhna za vikend', l: 8, w: 6, a: 45, f: '1', wood: 3 },
      { name: 'Dolga in nizka', l: 22, w: 8, a: 36, f: '1', wood: 0 },
      { name: 'Družinska z mansardo', l: 11, w: 9, a: 40, f: '1.5', wood: 1 },
      { name: 'V dveh etažah', l: 12, w: 8, a: 22, f: '2', wood: 2 }
    ], pre = $('.presets'), tween = 0;
    var grow = function (to, ms) {
      var from = [+sl.value, +swi.value, +sp.value], t0 = performance.now(), id = ++tween;
      (function go(t) {
        if (id !== tween) return;
        var q = calm ? 1 : clamp((t - t0) / ms, 0, 1), z = 1 - Math.pow(1 - q, 3);
        [sl, swi, sp].forEach(function (inp, j) { inp.value = from[j] + (to[j] - from[j]) * z; });
        drawHouse(); if (q < 1) requestAnimationFrame(go);
      })(t0);
    };
    var mark = function (i) { $$('button', pre).forEach(function (b, k) { b.setAttribute('aria-pressed', String(k === i)); }); };
    PRESETS.forEach(function (p, i) {
      var s = house(p), b = extent(s, 0.62, 0.9), k = 9.2, el = document.createElement('button');
      el.type = 'button'; el.setAttribute('aria-pressed', 'false');
      el.innerHTML = '<svg viewBox="0 0 230 124" aria-hidden="true">' + drawn(s, projector(0.62, 0.36, k, 115 - (b.x0 + b.x1) / 2 * k, 120 - b.y1 * k), { sw: 1.3, plain: true }) + '</svg><span>' + p.name + '</span>';
      el.addEventListener('click', function () {
        form.elements.floors.value = p.f; form.elements.wood.value = String(p.wood); mark(i);
        grow([p.l, p.w, p.a], 550);
      });
      pre.appendChild(el);
    });

    form.addEventListener('input', function () { tween++; mark(-1); drawHouse(); });
    var drag = null;
    sk.addEventListener('pointerdown', function (e) { drag = [e.clientX, yaw]; sk.setPointerCapture(e.pointerId); });
    sk.addEventListener('pointermove', function (e) { if (drag) { yaw = clamp(drag[1] + (drag[0] - e.clientX) * 0.006, 0.18, 1.25); drawHouse(); } });
    ['pointerup', 'pointercancel'].forEach(function (t) { sk.addEventListener(t, function () { drag = null; }); });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var s = read(), msg = $('#f-msg');
      var text = 'Moja skica: hiša ' + num(s.l, 1) + ' × ' + num(s.w, 1) + ' m, ' + { 1: 'pritličje', 1.5: 'pritličje z mansardo', 2: 'pritličje in nadstropje' }[s.f] +
        ', naklon strehe ' + Math.round(s.a) + '°, fasada: ' + WOODS[s.wood].name + '. Tloris ' + num(s.area, 0) + ' m², streha približno ' + num(s.roof, 0) + ' m².';
      msg.value = (msg.value.replace(/Moja skica:[^\n]*\n*/, '').trim() + '\n\n' + text).trim();
      if (!$('#f-proj').value) $('#f-proj').value = 'Hiša na ključ';
      $('#kontakt').scrollIntoView(); $('#f-ime').focus({ preventScroll: true });
    });
    drawHouse();
    /* First look: the house grows to its size as you scroll to it, and the sliders show they can be moved */
    var full = [+sl.value, +swi.value, +sp.value], small = [+sl.min, +swi.min, +sp.min];
    onView(sk, 0.9, 0.52, function (p) {
      if (tween) return;
      [sl, swi, sp].forEach(function (inp, j) { inp.value = small[j] + (full[j] - small[j]) * p; }); drawHouse();
    });
  }

  /* ---------- Rooflines above the footer, a few lights still on ---------- */
  var row = $('.roofline');
  if (row) {
    /* x, width, wall height, where the ridge sits, windows [x, y above ground, lit] */
    var line = function (d, c, w, o) { return '<path d="' + d + '" fill="none" stroke="' + c + '" stroke-width="' + w + '"' + (o ? ' opacity="' + o + '"' : '') + ' stroke-linejoin="round"/>'; };
    row.innerHTML = '<svg viewBox="0 0 1440 230" aria-hidden="true">' + [-1440, 0, 1440].map(function (shift) { return [
      [0, 150, 95, 0.5, [[60, 72, 1]]], [150, 112, 125, 0.5, [[46, 96, 0], [46, 58, 1]]], [272, 212, 80, 0.35, [[56, 58, 1], [122, 58, 1]]],
      [492, 122, 140, 0.5, [[28, 108, 0], [72, 108, 1], [28, 58, 0]]], [622, 172, 100, 0.7, [[66, 78, 1]]], [802, 102, 120, 0.5, [[40, 92, 0]]],
      [912, 242, 85, 0.4, [[52, 62, 0], [92, 62, 1], [172, 62, 1]]], [1162, 122, 135, 0.5, [[50, 106, 1], [50, 58, 0]]], [1292, 150, 100, 0.5, [[66, 74, 1]]]
    ].map(function (h) {
      var x = h[0] + shift, w = h[1], top = 230 - h[2], px = x + w * h[3], py = top - w * 0.42, out = '';
      out += '<path d="M' + x + ' 231V' + top + 'L' + px + ' ' + py + 'L' + (x + w) + ' ' + top + 'V231Z" fill="#1f1611"/>';
      /* upright boards, stopping at the slope */
      for (var i = x + 9; i < x + w - 4; i += 9) {
        var y = i < px ? top + (py - top) * (i - x) / (px - x) : py + (top - py) * (i - px) / (x + w - px);
        out += line('M' + i + ' 206V' + (y + 7), '#e6d8bd', 1, 0.09);
      }
      out += line('M' + (x - 5) + ' ' + (top + 3) + 'L' + px + ' ' + (py - 2) + 'L' + (x + w + 5) + ' ' + (top + 3), '#a98f6d', 3);
      return '<g>' + out + h[4].map(function (v) {
        var a = x + v[0], b = 230 - v[1];
        return '<rect x="' + a + '" y="' + b + '" width="21" height="27" fill="#40302a"/>' + (v[2] ? '<rect class="lit" x="' + a + '" y="' + b + '" width="21" height="27" fill="#ffcf7d"/>' : '') + line('M' + (a + 10.5) + ' ' + b + 'v27M' + a + ' ' + (b + 12) + 'h21', '#1f1611', 2);
      }).join('') + '</g>';
    }).join(''); }).join('') + '<path d="M-2000 206H3440V231H-2000Z" fill="#1f1611"/></svg>';
    $$('g', row).forEach(function (g, i) {
      var order = (i * 4) % 9 / 9; /* not left to right */
      onView(row, 1, 0.55, function (p) {
        var up = clamp(p * 1.9 - order * 0.7, 0, 1), on = clamp(p * 6 - 4.1 - order, 0, 1);
        g.setAttribute('transform', 'translate(0 ' + (1 - up) * 200 + ')');
        $$('.lit', g).forEach(function (w) { w.setAttribute('opacity', on); });
      });
    });
  }

  /* ---------- Before and after ---------- */
  function wireCompare(root) {
    $$('.compare input', root).forEach(function (i) { var own = false, put = function () { i.parentNode.style.setProperty('--x', i.value + '%'); };
      i.addEventListener('input', function () { own = true; put(); });
      i.addEventListener('pointerdown', function () { own = true; });
      onView(i.parentNode, 0.75, 0.1, function (p) { if (!own) { i.value = 92 - 42 * p; put(); } });
    });
  }
  wireCompare(document);

  /* ---------- Inquiry: prepares an email, there is no server ---------- */
  var inquiry = $('#inquiry');
  var check = function (n) {
    var f = inquiry.elements[n], ok = f.checkValidity() && f.value.trim() !== '';
    f.setAttribute('aria-invalid', String(!ok));
    $('#e-' + n).textContent = ok ? '' : n === 'ime' ? 'Vpišite ime, da vemo, komu odgovarjamo.' : 'Vpišite veljaven e-naslov, na primer ime@primer.si.';
    return ok;
  };
  if (inquiry) ['ime', 'email'].forEach(function (n) { /* a message goes away as soon as the field is right */
    inquiry.elements[n].addEventListener('input', function () { if (this.getAttribute('aria-invalid') === 'true') check(n); });
  });
  if (inquiry) inquiry.addEventListener('submit', function (e) {
    e.preventDefault();
    var d = new FormData(inquiry), status = $('.form-status'), bad = null;
    ['ime', 'email'].forEach(function (n) { if (!check(n) && !bad) bad = inquiry.elements[n]; });
    status.textContent = '';
    if (bad) { bad.focus(); return; }
    var body = [['Ime', 'ime'], ['E-pošta', 'email'], ['Telefon', 'telefon'], ['Lokacija', 'lokacija'], ['Projekt', 'projekt']]
      .filter(function (r) { return d.get(r[1]); }).map(function (r) { return r[0] + ': ' + d.get(r[1]); }).join('\n') + '\n\n' + d.get('sporocilo');
    location.href = 'mailto:info@lesenegradnje.si?subject=' + encodeURIComponent('Povpraševanje: ' + (d.get('projekt') || 'lesena gradnja')) + '&body=' + encodeURIComponent(body);
    status.textContent = 'Sporočilo je pripravljeno v vašem poštnem programu. Če se ni odprl, pišite na info@lesenegradnje.si.';
  });

  /* ---------- Gallery viewer: photos slide past, the next one grows as the current one steps back ---------- */
  var lb = $('.lightbox'), stage = $('.lb-stage'), track = $('.lb-track');
  var items = [], slides = [], pos = 0, goal = 0, gap = 1, run = 0, back = null;
  function wrapAt(i, n) { return ((i % n) + n) % n; }
  function place() {
    var n = slides.length;
    slides.forEach(function (el, i) {
      var d = wrapAt(i - pos, n); if (d >= n / 2 && n > 1) d -= n; /* endless in both directions */
      var a = Math.min(1, Math.abs(d)), near = Math.abs(d) < 1.7;
      if (Math.abs(d) < 2.6 && !el.firstChild.src) el.firstChild.src = items[i % items.length].src;
      el.style.visibility = near ? '' : 'hidden';
      if (near) { el.style.transform = 'translate3d(' + d * gap + 'px,0,0) scale(' + (1 - 0.22 * a) + ')'; el.style.opacity = 1 - 0.6 * a; }
    });
  }
  function glide(to, ms) {
    var from = pos, t0 = performance.now(), id = ++run; goal = to;
    var at = wrapAt(Math.round(to), items.length);
    $('.lb-count').textContent = (at + 1) + ' / ' + items.length; $('.lb-cap').textContent = items[at].cap || '';
    if (calm || !ms) { pos = to; return place(); }
    (function go(t) {
      if (id !== run) return;
      var q = clamp((t - t0) / ms, 0, 1); pos = from + (to - from) * (1 - Math.pow(1 - q, 4)); place();
      if (q < 1) requestAnimationFrame(go);
    })(t0);
  }
  function step(n) { if (items.length > 1) glide(Math.round(goal) + n, 950); }
  function measure() { gap = stage.clientWidth * (innerWidth < 700 ? 0.94 : 0.62); place(); }
  function close() {
    lb.classList.remove('open'); tint(); document.body.style.overflow = ''; run++;
    if (!back) return;
    /* hand focus back without drawing a box round the photo */
    back.classList.add('quiet'); back.focus({ preventScroll: true });
    back.addEventListener('blur', function () { this.classList.remove('quiet'); }, { once: true });
  }
  function openAt(list, i, title, from) {
    items = list; back = from; $('.lb-title').textContent = title;
    track.innerHTML = '';
    slides = (list.length === 2 ? list.concat(list) : list).map(function (it) {
      var el = document.createElement('div'), img = document.createElement('img');
      img.alt = title + (it.cap ? ', ' + it.cap.toLowerCase() : ''); img.draggable = false;
      /* many originals are only 500 px wide: allow some enlargement, but not to full size */
      img.addEventListener('load', function () { img.style.setProperty('--nat', img.naturalWidth * 1.6 + 'px'); img.style.setProperty('--ratio', img.naturalWidth / img.naturalHeight); });
      el.appendChild(img); track.appendChild(el); return el;
    });
    lb.classList.toggle('single', list.length < 2);
    lb.classList.add('open'); tint(); document.body.style.overflow = 'hidden';
    pos = i; measure(); glide(i, 0); $('.lb-close').focus();
  }
  addEventListener('resize', function () { if (lb.classList.contains('open')) measure(); });
  $('.lb-prev').addEventListener('click', function () { step(-1); });
  $('.lb-next').addEventListener('click', function () { step(1); });
  $('.lb-close').addEventListener('click', close);
  addEventListener('keydown', function (e) {
    if (!lb.classList.contains('open')) return;
    if (e.key === 'Escape') close();
    if (e.key === 'ArrowLeft') step(-1);
    if (e.key === 'ArrowRight') step(1);
    if (e.key === 'Tab') { var b = $$('button', lb).filter(function (x) { return x.offsetParent; }), i = b.indexOf(document.activeElement); e.preventDefault(); b[(i + (e.shiftKey ? -1 : 1) + b.length) % b.length].focus(); }
  });
  /* drag or swipe */
  var grab = null, dragged = false;
  stage.addEventListener('pointerdown', function (e) {
    dragged = false;
    if (e.target.closest('button') || e.button || items.length < 2) return;
    run++; grab = { x: e.clientX, pos: pos, base: Math.round(goal), lx: e.clientX, lt: e.timeStamp, v: 0 };
  });
  stage.addEventListener('pointermove', function (e) {
    if (!grab) return;
    var dx = e.clientX - grab.x;
    if (!dragged && Math.abs(dx) > 6) { dragged = true; stage.setPointerCapture(e.pointerId); stage.classList.add('dragging'); }
    if (!dragged) return;
    var dt = Math.max(1, e.timeStamp - grab.lt); grab.v = 0.7 * (e.clientX - grab.lx) / dt + 0.3 * grab.v; grab.lx = e.clientX; grab.lt = e.timeStamp;
    pos = grab.pos - dx / gap; place();
  });
  function letGo() {
    if (!grab) return;
    var g = grab; grab = null; stage.classList.remove('dragging');
    glide(dragged ? clamp(Math.round(pos - g.v * 260 / gap), g.base - 1, g.base + 1) : g.base, 700);
  }
  stage.addEventListener('pointerup', letGo); stage.addEventListener('pointercancel', letGo);
  stage.addEventListener('click', function (e) {
    if (dragged || e.target.closest('button')) return;
    if (e.target.tagName !== 'IMG') return close();
    var r = e.target.getBoundingClientRect(), mid = (r.left + r.right) / 2 - innerWidth / 2;
    if (Math.abs(mid) > gap / 2) step(mid > 0 ? 1 : -1); /* a photo waiting at the side */
  });
  /* wheel or trackpad: one photo per gesture */
  var wheelAt = 0, wheelStep = 0;
  lb.addEventListener('wheel', function (e) {
    e.preventDefault();
    var d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY, t = e.timeStamp;
    if (Math.abs(d) > 4 && (t - wheelAt > 180 || (t - wheelStep > 1100 && Math.abs(d) > 40))) { step(d > 0 ? 1 : -1); wheelStep = t; }
    wheelAt = t;
  }, { passive: false });

  var stripBtns = $$('.strip button'), stripItems = stripBtns.map(function (b) { return { src: b.dataset.src, cap: $('figcaption', b.parentNode).textContent }; });
  stripBtns.forEach(function (b, i) { b.addEventListener('click', function () { openAt(stripItems, i, 'Hiša Dolenjske Toplice', b); }); });

  /* ---------- Rows you can drag with the mouse (touch already scrolls them) ---------- */
  $$('.strip, .houses').forEach(function (el) {
    var g = null, moved = false, id = 0;
    el.addEventListener('dragstart', function (e) { e.preventDefault(); });
    el.addEventListener('pointerdown', function (e) {
      moved = false; if (e.pointerType !== 'mouse' || e.button || el.scrollWidth <= el.clientWidth) return;
      id++; g = { x: e.clientX, left: el.scrollLeft, lx: e.clientX, lt: e.timeStamp, v: 0 };
    });
    addEventListener('pointermove', function (e) {
      if (!g) return;
      if (!moved && Math.abs(e.clientX - g.x) > 5) { moved = true; el.classList.add('dragging'); }
      if (!moved) return;
      var dt = Math.max(1, e.timeStamp - g.lt); g.v = 0.7 * (e.clientX - g.lx) / dt + 0.3 * g.v; g.lx = e.clientX; g.lt = e.timeStamp;
      el.scrollLeft = g.left - (e.clientX - g.x);
    });
    function drop(e) {
      if (!g) return;
      var v = e.timeStamp - g.lt > 80 ? 0 : g.v; g = null; if (!moved) return;
      /* carry on with the throw, then settle on the nearest photo */
      var from = el.scrollLeft, pad = parseFloat(getComputedStyle(el).paddingLeft), max = el.scrollWidth - el.clientWidth, aim = from - v * 420;
      var to = [].slice.call(el.children).map(function (c) { return Math.min(max, c.offsetLeft - el.offsetLeft - pad); }).concat(max)
        .reduce(function (a, b) { return Math.abs(b - aim) < Math.abs(a - aim) ? b : a; });
      var t0 = performance.now(), my = ++id;
      (function go(t) {
        if (my !== id) return;
        var q = calm ? 1 : clamp((t - t0) / 750, 0, 1); el.scrollLeft = from + (to - from) * (1 - Math.pow(1 - q, 4));
        if (q < 1) requestAnimationFrame(go); else el.classList.remove('dragging');
      })(t0);
    }
    addEventListener('pointerup', drop); addEventListener('pointercancel', drop);
    el.addEventListener('click', function (e) { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
  });

  /* ---------- FAQ: slide instead of jump ---------- */
  $$('.faq details').forEach(function (d) {
    var s = $('summary', d), anim = null;
    s.addEventListener('click', function (e) {
      if (calm || !d.animate) return;
      e.preventDefault();
      var opening = !d.open || d.classList.contains('closing'), from = d.offsetHeight;
      if (anim) anim.cancel();
      d.style.overflow = 'hidden'; d.classList.toggle('closing', !opening);
      if (opening) d.open = true;
      anim = d.animate({ height: [from + 'px', (opening ? d.scrollHeight : s.offsetHeight + 1) + 'px'] }, { duration: opening ? 420 : 300, easing: 'cubic-bezier(.2,.7,.1,1)' });
      anim.onfinish = function () { anim = null; d.style.overflow = ''; if (!opening) { d.open = false; d.classList.remove('closing'); } };
    });
  });

  /* ---------- Projects page ---------- */
  var albums = $('#albums'), all = window.VIZIA_PROJECTS;
  if (albums && all) {
    var plural = function (n) { return n + (n === 1 ? ' fotografija' : n === 2 ? ' fotografiji' : n < 5 ? ' fotografije' : ' fotografij'); };

    /* Index: the house beside the list takes on the shape and photo of the project you point at */
    var home = $('.index-house'), covers = all.map(function (p, i) {
      var im = document.createElement('img'); im.alt = ''; im.dataset.src = window.viziaPhoto(p, p.photos[p.cover]);
      if (!i) { im.src = im.dataset.src; im.className = 'on'; }
      home.appendChild(im); return im;
    });
    var face = function (i) {
      var h = all[i].shape; ['--l', '--peak-x', '--r'].forEach(function (k, j) { home.style.setProperty(k, h[j] + '%'); });
      covers.forEach(function (im, k) { if (k === i && !im.src) im.src = im.dataset.src; im.classList.toggle('on', k === i); });
      $$('.index a').forEach(function (a, k) { a.classList.toggle('on', k === i); });
    };
    $('.index').innerHTML = ''; /* the page ships with the same list, so nothing moves */
    all.forEach(function (p, i) {
      var li = document.createElement('li');
      li.innerHTML = '<a href="#' + p.id + '"><b>' + p.title + '</b><span>' + (p.model ? plural(p.photos.length - 1) + ' in model' : plural(p.photos.length)) + '</span></a>';
      ['pointerenter', 'focus'].forEach(function (n) { li.firstChild.addEventListener(n, function () { face(i); }); });
      $('.index').appendChild(li);
    });
    face(0);
    if (matchMedia('(hover: hover)').matches) addEventListener('load', function () { setTimeout(function () { covers.forEach(function (im) { if (!im.src) im.src = im.dataset.src; }); }, 1200); });

    all.forEach(function (p) {
      var sec = document.createElement('section'), list = [];
      sec.className = 'album album-' + (p.layout || 'stages'); sec.id = p.id;
      var head = '<div class="head"><h2>' + p.title + '</h2><p>' + p.summary + '</p></div>';
      var tile = function (i, cap, more, css) {
        list.push({ src: window.viziaPhoto(p, p.photos[i]), cap: cap });
        return '<button type="button" data-at="' + (list.length - 1) + '"' + (css ? ' style="' + css + '"' : '') + ' aria-label="' + p.title + (cap ? ', ' + cap.toLowerCase() : '') + ', odpri fotografijo ' + list.length + '"><img loading="lazy" src="' + list[list.length - 1].src + '" alt="">' + (more ? '<span class="more">+' + more + '</span>' : '') + '</button>';
      };
      if (p.stages) {
        sec.innerHTML = '<div class="wrap">' + head + p.stages.map(function (g) {
          var out = g.photos.slice(0, 3).map(function (i, k) { return tile(i, g.title, k === 2 && g.photos.length > 3 ? g.photos.length - 3 : 0); }).join('');
          g.photos.slice(3).forEach(function (i) { list.push({ src: window.viziaPhoto(p, p.photos[i]), cap: g.title }); });
          return '<div class="stage"><div class="stage-text"><h3>' + g.title + '</h3><p>' + g.text + '</p></div><div class="tiles' + (g.big ? ' big' : '') + (g.model ? ' model' : '') + '">' + out + '</div></div>';
        }).join('') + '</div>';
      } else if (p.layout === 'compare') { /* phone screenshots: cropped into sliders instead of shown raw */
        sec.innerHTML = '<div class="wrap">' + head + '<div class="compares"></div></div>';
        $('.compares', sec).appendChild($('#compares').content.cloneNode(true)); wireCompare(sec);
      } else if (p.layout === 'wide') {
        sec.innerHTML = '<div class="wrap">' + head + '</div>' + tile(0, '');
      } else if (p.layout === 'pair') {
        sec.innerHTML = '<div class="wrap pair">' + head + p.photos.map(function (f, i) { return '<figure>' + tile(i, p.captions[i]) + '<figcaption>' + p.captions[i] + '</figcaption></figure>'; }).join('') + '</div>';
      } else {
        sec.innerHTML = '<div class="wrap">' + head + p.rows.map(function (r) {
          return '<div class="row">' + r.map(function (i) { return tile(i, '', 0, 'flex-grow:' + p.ratios[i] + ';aspect-ratio:' + p.ratios[i]); }).join('') + '</div>';
        }).join('') + '</div>';
      }
      $$('button[data-at]', sec).forEach(function (b) { b.addEventListener('click', function () { openAt(list, +b.dataset.at, p.title, b); }); });
      albums.appendChild(sec);
      $$('.stage', sec).forEach(function (el) { onView(el, 0.95, 0.55); });
      $$('.tiles, .row, .pair', sec).forEach(function (g) {
        $$('button[data-at]', g).forEach(function (b, k) { onView(g, 0.95 - k * 0.07, 0.45 - k * 0.07, function (p) { b.style.setProperty('--p', p.toFixed(3)); }); });
      });
      if (p.layout === 'wide') onView($('button[data-at]', sec), 0.9, 0.15);
    });
    /* The albums are drawn after the page loads, so the browser's own jump to #album has to be repeated */
    var target = location.hash && document.getElementById(location.hash.slice(1));
    if (target) {
      var hold = new ResizeObserver(function () { target.scrollIntoView({ behavior: 'instant' }); });
      var release = function () { hold.disconnect(); };
      hold.observe(albums);
      ['wheel', 'touchstart', 'pointerdown', 'keydown'].forEach(function (n) { addEventListener(n, release, { once: true, passive: true }); });
      setTimeout(release, 10000);
    }
  }
  $$('.year').forEach(function (y) { y.textContent = new Date().getFullYear(); });
})();
