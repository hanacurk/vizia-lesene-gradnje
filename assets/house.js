/* The house that assembles itself: on the home page by the clock (data-auto), on gradnja.html as you scroll.
    Simplified from VIZIA's own model of the Dolenjske Toplice house.
   Units are metres: x runs along the ridge, z across the house. */
(function () {
  'use strict';
  var stage = document.querySelector('.build');
  if (!stage) return;
  var canvas = stage.querySelector('canvas');
  var renderer;
  try {
    if (!window.THREE) throw new Error('three.js did not load');
    renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true });
  } catch (e) { stage.classList.add('no3d'); return; }

  var auto = 'auto' in stage.dataset, REST = 0.82; /* REST: finished, still daylight */
  var calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var clamp = function (v) { return v < 0 ? 0 : v > 1 ? 1 : v; };
  var ease = function (t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
  var mix = function (a, b, t) { return a + (b - a) * t; };

  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  var scene = new THREE.Scene();
  var camera = new THREE.PerspectiveCamera(26, 1, 1, 300);

  /* ---------- Materials ---------- */
  function texture(size, draw, repeat) {
    var c = document.createElement('canvas'); c.width = c.height = size;
    draw(c.getContext('2d'), size);
    var t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeat, repeat); t.anisotropy = 8;
    return t;
  }
  var seed = 7, rnd = function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  var spruce = texture(1024, function (g, s) {
    var n = 14, w = s / n;
    for (var i = 0; i < n; i++) {
      var l = 80 + rnd() * 7;
      g.fillStyle = 'hsl(' + (37 + rnd() * 4) + ',' + (46 + rnd() * 9) + '%,' + l + '%)';
      g.fillRect(i * w, 0, w + 1, s);
      for (var k = 0; k < 16; k++) {
        g.fillStyle = 'rgba(150,95,40,' + (0.04 + rnd() * 0.08) + ')';
        g.fillRect(i * w + rnd() * w, 0, 1 + rnd() * 2, s);
      }
      if (rnd() > 0.35) {
        g.fillStyle = 'rgba(120,66,24,.5)';
        g.beginPath(); g.ellipse(i * w + w * (0.25 + rnd() * 0.5), rnd() * s, 4, 6, 0, 0, 7); g.fill();
      }
      g.fillStyle = 'rgba(110,70,30,.22)'; g.fillRect(i * w, 0, 1.5, s);
    }
  }, 0.4);
  var tiles = texture(512, function (g, s) {
    g.fillStyle = '#4d443e'; g.fillRect(0, 0, s, s);
    for (var y = 0; y < 8; y++) for (var x = 0; x < 8; x++) {
      g.fillStyle = 'rgba(255,255,255,' + rnd() * 0.07 + ')';
      g.fillRect((x + (y % 2) / 2) * s / 8, y * s / 8, s / 8 - 2, s / 8 - 4);
      g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(0, y * s / 8 - 4, s, 4);
    }
  }, 1);
  tiles.repeat.set(7, 2);
  var mat = function (o) { return new THREE.MeshStandardMaterial(Object.assign({ roughness: 0.85 }, o)); };
  var wood = mat({ map: spruce });
  var beam = mat({ color: 0xd8b689 });
  var steel = mat({ color: 0x54483f, roughness: 0.5, metalness: 0.3 });
  var concrete = mat({ color: 0xebe3d5 });
  var roofMat = mat({ map: tiles });
  var trim = mat({ color: 0xfbf1de });
  var glass = mat({ color: 0x3d2a20, roughness: 0.15, emissive: 0xffa640, emissiveIntensity: 0 });
  var cableMat = new THREE.LineBasicMaterial({ color: 0x7a3a26 });

  /* ---------- Geometry ---------- */
  var H = 2.6, HALF = 4, PITCH = 36 * Math.PI / 180, TAN = Math.tan(PITCH), RIDGE = H + HALF * TAN, T = 0.16;
  var pieces = [];
  function add(obj, x, y, z, o) {
    obj.position.set(x, y, z);
    obj.traverse(function (m) { if (m.isMesh) { m.castShadow = m.receiveShadow = true; } });
    scene.add(obj);
    if (o) {
      var p = { o: obj, home: obj.position.clone(), off: o.off, tilt: o.tilt || 0, start: o.at, dur: o.dur || 0.07, phase: pieces.length * 1.7, hx: o.hx || 0 };
      if (o.hang !== undefined) {
        var geo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, o.hang, 0), new THREE.Vector3(0, 60, 0)]);
        p.cable = new THREE.Line(geo, cableMat); scene.add(p.cable);
      }
      pieces.push(p);
    }
    return obj;
  }
  function box(w, h, d, m) { return new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); }
  function panel(points, holes) {
    var s = new THREE.Shape(points.map(function (p) { return new THREE.Vector2(p[0], p[1]); }));
    (holes || []).forEach(function (h) {
      s.holes.push(new THREE.Path([[h[0], h[1]], [h[2], h[1]], [h[2], h[3]], [h[0], h[3]]].map(function (p) { return new THREE.Vector2(p[0], p[1]); })));
    });
    var g = new THREE.ExtrudeGeometry(s, { depth: T, bevelEnabled: false }); g.translate(0, 0, -T / 2);
    var group = new THREE.Group(); group.add(new THREE.Mesh(g, wood));
    (holes || []).forEach(function (h) {
      if (h[4]) return; /* 5th value: open passage, no glazing */
      var pane = box(h[2] - h[0], h[3] - h[1], 0.04, glass);
      pane.position.set((h[0] + h[2]) / 2, (h[1] + h[3]) / 2, 0); group.add(pane);
    });
    return group;
  }

  add(box(22.4, 0.3, 9.2, concrete), 0, -0.15, 0);

  /* Side walls: cut to size with their openings, as they arrive on site */
  function side(x0, x1, holes) { return panel([[0, 0], [x1 - x0, 0], [x1 - x0, H], [0, H]], holes); }
  add(side(-10, -4.5, [[0.7, 0, 1.7, 2.15], [2.3, 0, 3.3, 2.15], [3.9, 0, 4.9, 2.15]]), -10, 0, HALF, { off: [-0.6, 3.2, 4.6], tilt: 0.05, at: 0.12, hang: H, hx: 2.75 });
  add(side(-4.5, 1, [[0.8, 0, 1.8, 2.15], [3.3, 0.8, 4.3, 2.15]]), -4.5, 0, HALF, { off: [1.6, 1.9, 5.6], tilt: -0.04, at: 0.15, hang: H, hx: 2.75 });
  add(side(1, 6, [[0.8, 0.95, 4.2, 2.1]]), 1, 0, HALF, { off: [4.4, 1.2, 4.6], tilt: 0.04, at: 0.18, hang: H, hx: 2.5 });
  add(side(-10, -4.5, [[2, 0.9, 3.4, 2]]), -10, 0, -HALF, { off: [-3, 3.4, -4.6], at: 0.13 });
  add(side(-4.5, 1, [[2, 0.9, 3.4, 2]]), -4.5, 0, -HALF, { off: [0, 4.6, -5], at: 0.16 });
  add(side(1, 6, [[2, 0.9, 3.4, 2]]), 1, 0, -HALF, { off: [3, 3, -4.6], at: 0.19 });

  /* Cross walls with the gable cut in */
  function gable(holes) {
    var g = panel([[-HALF, 0], [HALF, 0], [HALF, H], [0, RIDGE], [-HALF, H]], holes); g.rotation.y = Math.PI / 2; return g;
  }
  add(gable([[-1.2, 0.8, 1.2, 2.1]]), -10, 0, 0, { off: [-2.4, 5.2, 0], at: 0.22, hang: RIDGE });
  add(gable([[-0.6, 0, 0.6, 2.1, 1]]), -4.5, 0, 0, { off: [-1.6, 6.4, 0], at: 0.25, hang: RIDGE });
  add(gable([[1, 0, 2.2, 2.1, 1]]), 1, 0, 0, { off: [1.8, 5.6, 0], at: 0.28, hang: RIDGE });
  add(gable([[-2.7, 0, 2.7, 2.2]]), 6, 0, 0, { off: [5.6, 3.6, 0], at: 0.31, hang: RIDGE });

  /* Steel frames, then the long beams */
  function strut(a, b, s, m) {
    var A = new THREE.Vector3(0, a[1], a[0]), B = new THREE.Vector3(0, b[1], b[0]);
    var o = box(s, s, A.distanceTo(B) + s * 0.6, m); o.position.copy(A).add(B).multiplyScalar(0.5); o.lookAt(B); return o;
  }
  function frame(m, s) {
    var g = new THREE.Group(), z = HALF - 0.22, top = RIDGE - 0.32;
    [[[-z, 0], [-z, H - 0.1]], [[z, 0], [z, H - 0.1]], [[-z, H - 0.1], [0, top]], [[z, H - 0.1], [0, top]]].forEach(function (p) { g.add(strut(p[0], p[1], s, m)); });
    return g;
  }
  add(frame(steel, 0.2), -7.2, 0, 0, { off: [-2.6, 8.2, 0], at: 0.37, hang: RIDGE - 0.3 });
  add(frame(steel, 0.2), -1.8, 0, 0, { off: [0, 9, 0], at: 0.39, hang: RIDGE - 0.3 });
  add(frame(beam, 0.24), 10.2, 0, 0, { off: [2.2, 6.6, 0], at: 0.41, hang: RIDGE - 0.3 });
  add(box(21.2, 0.34, 0.2, beam), 0, RIDGE - 0.1, 0, { off: [1, 7.4, 0], at: 0.45, tilt: 0.05, hang: 0.17 });
  [-1, 1].forEach(function (s) {
    add(box(21.2, 0.26, 0.18, beam), 0, H + 0.02, s * (HALF - 0.05), { off: [s * 1.4, 7, s * 3], at: 0.48 });
  });

  /* Rafters land pair by pair */
  var N = 24, OVER = 0.75, LEN = (HALF + OVER) / Math.cos(PITCH), run = (HALF + OVER) / 2;
  var rafters = new THREE.InstancedMesh(new THREE.BoxGeometry(0.1, 0.2, LEN), beam, N * 2);
  rafters.castShadow = rafters.receiveShadow = true; rafters.frustumCulled = false; scene.add(rafters);
  var dummy = new THREE.Object3D(), RY = RIDGE + 0.14 - run * TAN;

  /* Roof: two closed slopes with a white fascia, like the finished one */
  function slope(s) {
    var g = new THREE.Group(), a = box(22, 0.1, LEN + 0.12, roofMat); a.position.y = 0.05; g.add(a);
    [-11, 11].forEach(function (x) { var f = box(0.08, 0.34, LEN + 0.14, trim); f.position.set(x, -0.08, 0); g.add(f); });
    var e = box(22, 0.24, 0.07, trim); e.position.set(0, -0.05, s * (LEN / 2 + 0.05)); g.add(e);
    g.rotation.x = s * PITCH; return g;
  }
  [1, -1].forEach(function (s) {
    add(slope(s), 0, RY + 0.17, s * run, { off: [0, 12.4, s * 3.4], at: s > 0 ? 0.71 : 0.68, dur: 0.1, hang: 0.2 });
  });

  /* ---------- Light: one day, morning to dusk ---------- */
  var ground = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.ShadowMaterial({ color: 0x3d2a18, opacity: 0.3 }));
  ground.rotation.x = -Math.PI / 2; ground.position.y = -0.3; ground.receiveShadow = true; scene.add(ground);
  var hemi = new THREE.HemisphereLight(0xffffff, 0xd2c0a4, 1.7); scene.add(hemi);
  var sun = new THREE.DirectionalLight(0xfff1d8, 3); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.04;
  Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 26, bottom: -20, near: 1, far: 110 });
  scene.add(sun);
  var lamps = [-7.2, -1.8, 3.5, 8.2].map(function (x) {
    var l = new THREE.PointLight(0xffa63d, 0, 11, 1.4); l.position.set(x, x > 8 ? 3.4 : 1.9, 0); scene.add(l); return l;
  });
  var skyStops = [[0, '#dccbae'], [0.45, '#cdb896'], [0.83, '#cdb896'], [0.89, '#8f6b52'], [0.95, '#261b15']]
    .map(function (s) { return [s[0], new THREE.Color(s[1])]; });
  var skyNow = new THREE.Color(), dayHemi = new THREE.Color(0xffffff), nightHemi = new THREE.Color(0xa07a68), noonSun = new THREE.Color(0xfff1d8), lowSun = new THREE.Color(0xff8a4a);
  function sky(p) {
    for (var i = 1; i < skyStops.length; i++) if (p <= skyStops[i][0]) {
      var a = skyStops[i - 1], b = skyStops[i];
      return skyNow.copy(a[1]).lerp(b[1], (p - a[0]) / (b[0] - a[0]));
    }
    return skyNow.copy(skyStops[skyStops.length - 1][1]);
  }

  /* ---------- Frame ---------- */
  /* The stylesheet says where the house goes (--scene): 'side' = right of the text, 'above' = over it,
     'below' = under the headline on phones (and over the step texts once the scroll scene starts). */
  var W = 0, HH = 0, mobile = false, scene2d = 'side', room = null, roomSteps = null;
  function textRight(el) { var r = document.createRange(); r.selectNodeContents(el); return r.getBoundingClientRect().right; }
  function measureRoom(pin) {
    scene2d = getComputedStyle(stage).getPropertyValue('--scene').trim() || 'side';
    var h1 = intro.querySelector('h1'), edge = h1.getBoundingClientRect().left, top = document.querySelector('.site-header').offsetHeight + 10;
    var y = function (el, side) { return el.offsetTop + (side ? el.offsetHeight : 0); }; /* offsets ignore the slide-in transforms */
    var stepTop = steps.reduce(function (m, li) { return Math.min(m, y(li)); }, HH);
    var low = stage.querySelector('.lamp, .skip-scene');
    if (scene2d === 'side') {
      var right = steps.reduce(function (m, li) { return Math.max(m, textRight(li)); }, textRight(h1));
      room = { x0: right + Math.max(24, W * 0.018), x1: W - edge * 0.7 };
    } else if (scene2d === 'above') room = roomSteps = { x0: edge, x1: W - edge, y0: top, y1: Math.min(y(intro), stepTop) - 26 };
    else {
      room = { x0: edge * 0.8, x1: W - edge * 0.8, y0: y(intro, 1) + 14, y1: y(low) - 12 };
      roomSteps = steps.length ? { x0: room.x0, x1: room.x1, y0: top, y1: stepTop - 16 } : room;
      stage.style.setProperty('--below', (room.y0 / HH * 100).toFixed(1) + '%');
    }
  }
  /* Screen box of the house (of the hanging pieces at first) as the camera would show it unshifted */
  var corner = new THREE.Vector3();
  function outline(c) {
    var X = mix(12.6, 11.2, c), Z = mix(6, 4.8, c), top = mix(13.4, RIDGE + 0.4, c), b = { x0: 1e9, x1: -1e9, y0: 1e9, y1: -1e9 };
    [[-X, -0.3, -Z], [-X, -0.3, Z], [X, -0.3, -Z], [X, -0.3, Z], [-X, H, -Z], [-X, H, Z], [X, H, -Z], [X, H, Z], [-X, top, 0], [X, top, 0]].forEach(function (v) {
      corner.set(v[0], v[1], v[2]).project(camera);
      var x = (corner.x + 1) / 2 * W, y = (1 - corner.y) / 2 * HH;
      b.x0 = Math.min(b.x0, x); b.x1 = Math.max(b.x1, x); b.y0 = Math.min(b.y0, y); b.y1 = Math.max(b.y1, y);
    });
    return b;
  }
  function place(p, c) {
    camera.clearViewOffset(); camera.zoom = 1; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    var b = outline(c), s, ox, oy, w = b.x1 - b.x0;
    var at = function (v, full) { return full / 2 + (v - full / 2) * s; };
    if (scene2d === 'side') {
      s = Math.min(1, (room.x1 - room.x0) / w);
      ox = -W * mix(0.18, 0.15, c); oy = -HH * mix(0.02, 0, c);
      ox = Math.min(ox, at(b.x0, W) - room.x0); /* clear of the text */
      ox = Math.max(ox, at(b.x1, W) - room.x1); /* and of the edge */
    } else {
      var k = ease(clamp((p - 0.015) / 0.06)), r = {};
      ['x0', 'x1', 'y0', 'y1'].forEach(function (n) { r[n] = auto ? room[n] : mix(room[n], roomSteps[n], k); });
      s = Math.min((r.x1 - r.x0) / w, (r.y1 - r.y0) / (b.y1 - b.y0));
      ox = at((b.x0 + b.x1) / 2, W) - (r.x0 + r.x1) / 2; oy = at((b.y0 + b.y1) / 2, HH) - (r.y0 + r.y1) / 2;
    }
    camera.zoom = s; camera.setViewOffset(W, HH, ox, oy, W, HH);
  }
  function size() {
    var r = canvas.parentNode.getBoundingClientRect(); W = r.width; HH = r.height; mobile = W < 820; measureRoom(r);
    renderer.setPixelRatio(Math.min(devicePixelRatio, mobile ? 1.75 : 2));
    renderer.setSize(W, HH, false); camera.aspect = W / HH; dirty = true;
  }
  var steps = [].slice.call(stage.querySelectorAll('.build-steps li'));
  var marks = [0.065, 0.115, 0.35, 0.51, 0.665, 0.86];
  var intro = stage.querySelector('.build-intro'), dirty = true, shown = -1, mx = 0, my = 0, cx = 0, cy = 0;

  function draw(p, time) {
    pieces.forEach(function (k) {
      var t = ease(clamp((p - k.start) / k.dur)), r = 1 - t, sway = calm ? 0 : Math.sin(time / 1500 + k.phase) * 0.07 * r;
      k.o.position.set(k.home.x + k.off[0] * r + sway, k.home.y + k.off[1] * r, k.home.z + k.off[2] * r);
      k.o.rotation.z = (k.tilt + sway * 0.12) * r;
      if (k.cable) { k.cable.visible = r > 0.002; k.cable.position.copy(k.o.position); k.cable.position.x += k.hx; }
    });
    for (var i = 0; i < N; i++) {
      var q = ease(clamp((p - 0.52 - i * 0.0048) / 0.045)), up = 1 - q;
      for (var j = 0; j < 2; j++) {
        var s = j ? -1 : 1;
        dummy.position.set(mix(-10.6, 10.6, i / (N - 1)) * (1 + 0.1 * up), RY + 9.4 * up, s * (run + 1.1 * up));
        dummy.rotation.set(s * PITCH, 0, 0); dummy.updateMatrix(); rafters.setMatrixAt(i * 2 + j, dummy.matrix);
      }
    }
    rafters.instanceMatrix.needsUpdate = true;

    var dusk = clamp((p - 0.83) / 0.12), night = ease(dusk), d = clamp(p / 0.86);
    sun.position.set(mix(-24, 26, d), mix(30, 13, d * d), mix(26, 22, d));
    sun.color.copy(noonSun).lerp(lowSun, dusk); sun.intensity = mix(3, 0.12, night);
    hemi.color.copy(dayHemi).lerp(nightHemi, night); hemi.intensity = mix(1.7, 0.62, night);
    glass.emissiveIntensity = night * 1.25; lamps.forEach(function (l, i) { l.intensity = night * (i === 3 ? 13 : 26); });
    ground.material.opacity = mix(0.3, 0.4, night);
    stage.style.setProperty('--sky', '#' + sky(p).getHexString());
    stage.classList.toggle('night', p > 0.88);
    document.body.classList.toggle('on-night', p > 0.88);

    /* Camera walks round the house and comes closer as it closes up */
    var c = ease(clamp(p / 0.8)), az = mix(0.5, 0.86, c) + cx * 0.05, el = mix(0.3, 0.2, c) + cy * 0.03;
    var fit = scene2d === 'side' ? Math.max(1, 1.5 / camera.aspect) : Math.max(1, 1.02 / camera.aspect);
    var dist = mix(70, 54, c) * fit, ty = mix(7.6, 3, c);
    camera.position.set(Math.sin(az) * Math.cos(el) * dist, ty + Math.sin(el) * dist, Math.cos(az) * Math.cos(el) * dist);
    camera.lookAt(0, ty, 0);
    place(p, c);
    renderer.render(scene, camera);

    if (auto) return;
    var out = clamp((p - 0.015) / 0.04);
    intro.style.opacity = 1 - out; intro.closest('.build').classList.toggle('intro', out < 0.5); intro.style.transform = 'translateY(' + -40 * out + 'px)'; intro.style.pointerEvents = out === 1 ? 'none' : ''; /* still the page's h1 for screen readers */
    var n = -1; marks.forEach(function (m, i) { if (p >= m) n = i; });
    if (n !== shown) { shown = n; steps.forEach(function (li, i) { li.classList.toggle('on', i === n); }); }
  }

  var target = auto ? REST : 0, now = -1, visible = true, last = 0;
  function measure() { if (auto) return; var r = stage.getBoundingClientRect(); target = clamp(-r.top / (r.height - innerHeight)); }
  addEventListener('scroll', measure, { passive: true });
  addEventListener('resize', function () { size(); measure(); });
  if (matchMedia('(hover: hover)').matches && !calm) addEventListener('pointermove', function (e) { mx = e.clientX / innerWidth * 2 - 1; my = e.clientY / innerHeight * 2 - 1; });
  new IntersectionObserver(function (e) { visible = e[0].isIntersecting; dirty = true; if (!visible) document.body.classList.remove('on-night'); }).observe(stage);

  function loop(time) {
    requestAnimationFrame(loop);
    if (!visible) return;
    var dt = Math.min(time - last, 50); last = time;
    if (auto) {
      if (now < 0) { now = calm ? REST : 0.05; dirty = true; }
      if (time > 900 && now !== target) {
        /* about seven seconds to build, then the switch takes over between day and evening */
        var by = dt * (now < REST ? 0.77 / 7000 : 0.18 / 1500);
        now = calm ? target : now < target ? Math.min(target, now + by) : Math.max(target, now - by);
        dirty = true;
      }
      if (now >= REST && !stage.classList.contains('built')) stage.classList.add('built');
    } else if (now < 0 || calm) { if (now !== target) dirty = true; now = target; } else now += (target - now) * 0.12;
    cx += (mx - cx) * 0.05; cy += (my - cy) * 0.05;
    var moving = (!auto && Math.abs(now - target) > 0.00005) || Math.abs(mx - cx) + Math.abs(my - cy) > 0.004;
    if (!moving && !dirty && (calm || now >= REST)) return; /* nothing left to sway once it is closed up */
    dirty = false; draw(now, time);
  }
  var lamp = stage.querySelector('.lamp');
  if (lamp) lamp.addEventListener('click', function () {
    var on = lamp.getAttribute('aria-pressed') !== 'true';
    lamp.setAttribute('aria-pressed', String(on)); lamp.textContent = on ? 'Ugasnite luč' : 'Prižgite luč';
    target = on ? 1 : REST;
  });
  if (document.fonts) document.fonts.ready.then(size); /* the headline is measured, so wait for its font */
  size(); measure(); stage.classList.add('ready'); requestAnimationFrame(loop);
  window.viziaBuild = function (p) { now = target = p; draw(p, 0); }; /* for tests */
})();
