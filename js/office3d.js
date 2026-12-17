/* AREND - Home first section: the AREND mark as a glossy 3D cube, turning slowly in a nearly clear rounded panel.
   Drag to spin it; it eases back to its own slow turn. (Kept under the old name so the page's loader is unchanged.) */
(function () {
  'use strict';
  var T = window.THREE;
  if (!T) return;

  function rrShape(x, y, w, h, r) {
    var s = new T.Shape();
    s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
    s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
    s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
    return s;
  }

  window.AREND_OFFICE = function (host) {
    var W = host.clientWidth || 600, H = host.clientHeight || 480;
    var renderer;
    try { renderer = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' }); }
    catch (e) { host.classList.add('no-gl'); return null; }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(W, H);
    renderer.setClearColor(0x000000, 0);
    renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
    host.insertBefore(renderer.domElement, host.firstChild);
    host.style.background = 'color-mix(in srgb, var(--fg, #111) 4%, transparent)';
    host.style.backgroundImage = 'none';
    host.setAttribute('aria-label', 'The AREND mark, turning slowly in 3D');

    var scene = new T.Scene();
    var camera = new T.PerspectiveCamera(30, W / H, 1, 2000);
    camera.position.set(0, 0, 370);

    scene.add(new T.HemisphereLight(0xffffff, 0x3a2a24, 1.2));
    var key = new T.DirectionalLight(0xffffff, 2.4); key.position.set(-120, 160, 220); scene.add(key);
    var rim = new T.DirectionalLight(0xffd6c8, 1.4); rim.position.set(180, -60, -160); scene.add(rim);
    var fill = new T.DirectionalLight(0xffffff, 0.6); fill.position.set(160, 40, 120); scene.add(fill);

    /* the mark as a solid cube: 92-unit rounded cube in AREND red, the white bar set flush into one face only */
    var S = 46, R = 9, SEG = 28;
    var red = new T.MeshPhysicalMaterial({ color: 0x960000, roughness: 0.32, metalness: 0.05, clearcoat: 0.6, clearcoatRoughness: 0.25 });
    var white = new T.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.25, metalness: 0, clearcoat: 0.5, clearcoatRoughness: 0.2,
      polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    var box = new T.BoxGeometry(2 * S, 2 * S, 2 * S, SEG, SEG, SEG);
    var pos = box.attributes.position, nor = box.attributes.normal, v = new T.Vector3(), inner = new T.Vector3(), n = new T.Vector3(), L = S - R;
    for (var i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i);
      inner.set(Math.max(-L, Math.min(L, v.x)), Math.max(-L, Math.min(L, v.y)), Math.max(-L, Math.min(L, v.z)));
      n.subVectors(v, inner).normalize();
      v.copy(inner).addScaledVector(n, R);
      pos.setXYZ(i, v.x, v.y, v.z); nor.setXYZ(i, n.x, n.y, n.z);
    }
    var mark = new T.Group();
    mark.add(new T.Mesh(box, red));
    /* flat bar (no relief): x10..66, y66..75 on the 92 grid, sitting on the front face */
    var bar = new T.Mesh(new T.ShapeGeometry(rrShape(-28, -4.5, 56, 9, 4.5), 16), white);
    bar.position.set(-8, -24.5, S + 0.02); mark.add(bar);
    var pivot = new T.Group(); pivot.rotation.x = -0.12; pivot.add(mark); scene.add(pivot);


    /* free 3D rotation: drag in any direction (trackball style, with inertia); idles back to a slow turn */
    var BASE = 0.006, vx = BASE, vy = 0, drag = null, el = renderer.domElement;
    var fine = window.matchMedia && window.matchMedia('(pointer: fine)').matches;
    /* mouse / pen: full drag in every direction. touch: vertical swipes still scroll the page, so the cube also tumbles on its own */
    el.style.touchAction = fine ? 'none' : 'pan-y'; el.style.cursor = 'grab';
    var AX = new T.Vector3(1, 0, 0), AY = new T.Vector3(0, 1, 0), qa = new T.Quaternion(), qb = new T.Quaternion();
    function turn(dx, dy) {   /* rotate about the screen axes so it follows the pointer from any orientation */
      qa.setFromAxisAngle(AY, dx); qb.setFromAxisAngle(AX, dy);
      mark.quaternion.premultiply(qa).premultiply(qb);
    }
    el.addEventListener('pointerdown', function (e) { drag = { x: e.clientX, y: e.clientY, t: performance.now() }; vx = vy = 0; el.style.cursor = 'grabbing'; try { el.setPointerCapture(e.pointerId); } catch (_) {} });
    el.addEventListener('pointermove', function (e) {
      if (!drag) return;
      var dx = (e.clientX - drag.x) * 0.012, dy = (e.clientY - drag.y) * 0.012, now = performance.now(), k = 16 / Math.max(8, now - drag.t);
      turn(dx, dy); vx = dx * k; vy = dy * k;
      drag.x = e.clientX; drag.y = e.clientY; drag.t = now;
    });
    function end() { drag = null; el.style.cursor = 'grab'; }
    el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);

    var still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (still) { BASE = 0; vx = 0; mark.rotation.set(0.25, -0.55, 0); }

    var running = false, raf = 0, clock = new T.Clock();
    function resize() {
      var w = host.clientWidth, h = host.clientHeight; if (!w || !h) return;
      renderer.setSize(w, h); camera.aspect = w / h;
      camera.position.z = 370 * Math.max(1, 1.05 / camera.aspect);   /* keep the mark in frame on narrow panels */
      camera.updateProjectionMatrix();
    }
    function frame() {
      raf = 0; if (!running) return;
      var t = clock.getElapsedTime();
      if (!drag) {
        var tumble = still ? 0 : Math.sin(t * 0.35) * 0.0025;   /* gentle tip forward and back so the top and bottom show too */
        vx += (BASE - vx) * 0.03; vy += (tumble - vy) * 0.03;
        turn(vx, vy);
      }
      if (!still) { pivot.position.y = Math.sin(t * 0.9) * 3; }
      renderer.render(scene, camera);
      raf = requestAnimationFrame(frame);
    }
    resize();
    var api = {
      start: function () { if (running) return; running = true; if (!raf) raf = requestAnimationFrame(frame); },
      stop: function () { running = false; if (raf) cancelAnimationFrame(raf); raf = 0; },
      resize: resize,
      /* extra spin (eases back to the slow turn); used when the cube hops along the About trail */
      kick: function (a, b) { if (still) return; vx += a || 0; vy += b || 0; }
    };
    if (window.ResizeObserver) new ResizeObserver(resize).observe(host); else window.addEventListener('resize', resize);
    renderer.render(scene, camera);
    return api;
  };
})();
