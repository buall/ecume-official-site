/* ==========================================================================
   ECUME — Real-Time 4-Mode Visual Engine & Interactive Lab
   ========================================================================== */

(() => {
  'use strict';

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ------------------------------------------------------------------------
     Dynamic Theme Palettes
     ------------------------------------------------------------------------ */
  const PALETTES = {
    prism:  { c1: [92, 242, 255],  c2: [139, 92, 246],  c3: [236, 72, 153] },
    cyber:  { c1: [255, 46, 136],  c2: [139, 92, 246],  c3: [0, 240, 255]  },
    aurora: { c1: [52, 211, 153],  c2: [56, 189, 248],  c3: [167, 139, 250] },
    solar:  { c1: [251, 191, 36],  c2: [251, 113, 133], c3: [249, 115, 22] }
  };

  let paletteKey = localStorage.getItem('aether_palette') || 'prism';
  if (!PALETTES[paletteKey]) paletteKey = 'prism';
  document.documentElement.dataset.palette = paletteKey;

  const rgba = (arr, a) => `rgba(${arr[0]},${arr[1]},${arr[2]},${a})`;

  /* ------------------------------------------------------------------------
     Toast Helper
     ------------------------------------------------------------------------ */
  let toastTimer = null;
  function toast(msg) {
    let el = document.getElementById('toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'toast';
      el.className = 'toast';
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2100);
  }

  /* ------------------------------------------------------------------------
     Navbar Scroll Glass + Magnetic Cursor Ring
     ------------------------------------------------------------------------ */
  const navbar = document.querySelector('.navbar');
  const onScroll = () => navbar?.classList.toggle('scrolled', window.scrollY > 20);
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  const cursor = document.querySelector('.cursor-ring');
  let mx = window.innerWidth * 0.5;
  let my = window.innerHeight * 0.5;
  let cx = mx, cy = my;
  let mouseDown = false;

  if (cursor && window.matchMedia('(hover: hover)').matches) {
    window.addEventListener('pointermove', (e) => {
      mx = e.clientX;
      my = e.clientY;
      cursor.classList.add('visible');
    }, { passive: true });
    window.addEventListener('pointerdown', () => { mouseDown = true; cursor.classList.add('active'); });
    window.addEventListener('pointerup', () => { mouseDown = false; cursor.classList.remove('active'); });
    document.addEventListener('pointerleave', () => cursor.classList.remove('visible'));

    const hoverTargets = 'a, button, .swatch, .dock-btn';
    document.addEventListener('mouseover', (e) => {
      if (e.target.closest(hoverTargets)) cursor.classList.add('active');
    });
    document.addEventListener('mouseout', (e) => {
      if (e.target.closest(hoverTargets)) cursor.classList.remove('active');
    });

    (function loopCursor() {
      cx += (mx - cx) * 0.18;
      cy += (my - cy) * 0.18;
      cursor.style.left = `${cx}px`;
      cursor.style.top = `${cy}px`;
      requestAnimationFrame(loopCursor);
    })();
  }

  /* ------------------------------------------------------------------------
     Zen / Pure Art Mode Toggle
     ------------------------------------------------------------------------ */
  const toggleZen = (force) => {
    const on = typeof force === 'boolean' ? force : !document.body.classList.contains('zen-mode');
    document.body.classList.toggle('zen-mode', on);
    if (on) toast('沉浸模式已开启 · 点击任意位置释放脉冲 · ESC 退出');
  };
  document.querySelectorAll('[data-toggle-zen]').forEach((b) => b.addEventListener('click', () => toggleZen()));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') toggleZen(false);
  });

  /* ------------------------------------------------------------------------
     Shared Shockwave Pulses on Click
     ------------------------------------------------------------------------ */
  const shockwaves = [];
  const bursts = [];

  function spawnShockwave(x, y) {
    shockwaves.push({ x, y, r: 8, maxR: Math.max(window.innerWidth, window.innerHeight) * 0.36, alpha: 0.9 });
    const pal = PALETTES[paletteKey];
    for (let i = 0; i < 22; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 1.6 + Math.random() * 5.2;
      bursts.push({
        x, y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        life: 1,
        size: 1.5 + Math.random() * 2.8,
        col: i % 3 === 0 ? pal.c1 : i % 3 === 1 ? pal.c2 : pal.c3
      });
    }
  }

  /* ------------------------------------------------------------------------
     Main Full-Screen 4-Mode Stage Canvas (#stageCanvas)
     ------------------------------------------------------------------------ */
  const stage = document.getElementById('stageCanvas');
  let mode = 'nebula'; // 'nebula' | 'warp' | 'liquid' | 'prism'

  if (stage) {
    const ctx = stage.getContext('2d');
    let w = 0, h = 0, dpr = 1, t = 0;
    let pnx = 0.5, pny = 0.48;

    // Mode 1: Nebula Vortex Particles
    const nebulaPts = [];
    // Mode 2: 3D Warp Stars
    const stars = [];

    // Mode 4: 3D Icosahedron
    const phi = (1 + Math.sqrt(5)) / 2;
    const icoVerts = [
      [-1,  phi, 0], [ 1,  phi, 0], [-1, -phi, 0], [ 1, -phi, 0],
      [ 0, -1,  phi], [ 0,  1,  phi], [ 0, -1, -phi], [ 0,  1, -phi],
      [ phi, 0, -1], [ phi, 0,  1], [-phi, 0, -1], [-phi, 0,  1]
    ].map(([x, y, z]) => {
      const l = Math.hypot(x, y, z);
      return [x / l, y / l, z / l];
    });
    const icoFaces = [
      [0,11,5],[0,5,1],[0,1,7],[0,7,10],[0,10,11],
      [1,5,9],[5,11,4],[11,10,2],[10,7,6],[7,1,8],
      [3,9,4],[3,4,2],[3,2,6],[3,6,8],[3,8,9],
      [4,9,5],[2,4,11],[6,2,10],[8,6,7],[9,8,1]
    ];
    const icoEdges = [];
    const seen = new Set();
    icoFaces.forEach((f) => {
      for (let i = 0; i < 3; i++) {
        const a = f[i], b = f[(i + 1) % 3];
        const k = a < b ? `${a}-${b}` : `${b}-${a}`;
        if (!seen.has(k)) { seen.add(k); icoEdges.push([a, b]); }
      }
    });

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth;
      h = window.innerHeight;
      stage.width = Math.floor(w * dpr);
      stage.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      nebulaPts.length = 0;
      const nCount = Math.min(180, Math.max(90, Math.floor((w * h) / 7200)));
      for (let i = 0; i < nCount; i++) {
        nebulaPts.push({
          angle: Math.random() * Math.PI * 2,
          radius: 40 + Math.random() * Math.max(w, h) * 0.56,
          spd: 0.002 + Math.random() * 0.007,
          size: 0.9 + Math.random() * 2.5,
          layer: i % 3,
          x: Math.random() * w,
          y: Math.random() * h
        });
      }

      stars.length = 0;
      for (let i = 0; i < 280; i++) {
        stars.push({
          x: (Math.random() - 0.5) * 2400,
          y: (Math.random() - 0.5) * 1600,
          z: Math.random() * 1400 + 20,
          c: i % 3
        });
      }
    }

    function rot3([x, y, z], ax, ay) {
      const cy = Math.cos(ay), sy = Math.sin(ay);
      const x1 = x * cy + z * sy, z1 = -x * sy + z * cy;
      const cx2 = Math.cos(ax), sx2 = Math.sin(ax);
      return [x1, y * cx2 - z1 * sx2, y * sx2 + z1 * cx2];
    }

    function drawNebula(pal) {
      // Soft trail fade
      ctx.fillStyle = 'rgba(4, 4, 7, 0.24)';
      ctx.fillRect(0, 0, w, h);

      const gcx = w * (0.5 + (pnx - 0.5) * 0.25);
      const gcy = h * (0.48 + (pny - 0.5) * 0.22);

      // Ambient radial nebula glow
      const glow = ctx.createRadialGradient(gcx, gcy, 12, gcx, gcy, Math.max(w, h) * 0.52);
      glow.addColorStop(0, rgba(pal.c1, 0.14));
      glow.addColorStop(0.36, rgba(pal.c2, 0.11));
      glow.addColorStop(0.7, rgba(pal.c3, 0.04));
      glow.addColorStop(1, 'rgba(4,4,7,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, w, h);

      const cols = [pal.c1, pal.c2, pal.c3];
      for (let i = 0; i < nebulaPts.length; i++) {
        const p = nebulaPts[i];
        p.angle += p.spd * (mouseDown ? 3.2 : 1) * (p.layer === 1 ? -1 : 1);
        const wobble = Math.sin(t * 0.8 + p.angle * 2) * 38;
        const tx = gcx + Math.cos(p.angle) * (p.radius + wobble);
        const ty = gcy + Math.sin(p.angle) * (p.radius * 0.56 + wobble * 0.45);
        p.x += (tx - p.x) * 0.08;
        p.y += (ty - p.y) * 0.08;

        // Cursor gravitational swirl
        const dx = p.x - mx;
        const dy = p.y - my;
        const d = Math.hypot(dx, dy);
        if (d < 220 && d > 1) {
          const push = (1 - d / 220) * (mouseDown ? 26 : 10);
          p.x += (dx / d) * push;
          p.y += (dy / d) * push;
        }

        const c = cols[p.layer];
        ctx.fillStyle = rgba(c, 0.85);
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();

        if (i % 2 === 0 && i + 1 < nebulaPts.length) {
          const q = nebulaPts[i + 1];
          const ld = Math.hypot(p.x - q.x, p.y - q.y);
          if (ld < 120) {
            ctx.strokeStyle = rgba(c, (1 - ld / 120) * 0.22);
            ctx.lineWidth = 0.8;
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(q.x, q.y);
            ctx.stroke();
          }
        }
      }
    }

    function drawWarp(pal) {
      ctx.fillStyle = 'rgba(4, 4, 7, 0.34)';
      ctx.fillRect(0, 0, w, h);

      const vcx = w * 0.5 + (pnx - 0.5) * 180;
      const vcy = h * 0.5 + (pny - 0.5) * 140;
      const speed = mouseDown ? 38 : 11 + Math.hypot(pnx - 0.5, pny - 0.5) * 18;
      const cols = [pal.c1, pal.c2, pal.c3];

      // Subtle horizon core bloom
      const bloom = ctx.createRadialGradient(vcx, vcy, 2, vcx, vcy, Math.min(w, h) * 0.45);
      bloom.addColorStop(0, rgba(pal.c1, 0.24));
      bloom.addColorStop(0.35, rgba(pal.c2, 0.1));
      bloom.addColorStop(1, 'rgba(4,4,7,0)');
      ctx.fillStyle = bloom;
      ctx.fillRect(0, 0, w, h);

      for (const s of stars) {
        const pz = s.z;
        s.z -= speed;
        if (s.z <= 2) {
          s.x = (Math.random() - 0.5) * 2400;
          s.y = (Math.random() - 0.5) * 1600;
          s.z = 1400;
          continue;
        }
        const f1 = 420 / s.z;
        const f0 = 420 / pz;
        const sx = vcx + s.x * f1;
        const sy = vcy + s.y * f1;
        const px = vcx + s.x * f0;
        const py = vcy + s.y * f0;
        const alpha = Math.min(1, (1 - s.z / 1400) * 1.15);

        ctx.strokeStyle = rgba(cols[s.c], alpha);
        ctx.lineWidth = Math.max(0.7, (1 - s.z / 1400) * 3.2);
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(sx, sy);
        ctx.stroke();
      }
    }

    function drawLiquid(pal) {
      ctx.fillStyle = 'rgba(4, 4, 7, 0.2)';
      ctx.fillRect(0, 0, w, h);

      const cols = [pal.c1, pal.c2, pal.c3];
      const ribbons = 9;
      for (let r = 0; r < ribbons; r++) {
        ctx.beginPath();
        const y0 = h * (0.16 + (r / (ribbons - 1)) * 0.68);
        const col = cols[r % 3];
        for (let x = 0; x <= w; x += 18) {
          const d = Math.hypot(x - mx, y0 - my);
          const pull = Math.max(0, 1 - d / 320) * Math.sin(d * 0.03 - t * 3.5) * 58;
          const y =
            y0 +
            Math.sin(x * 0.0045 + t * (1.1 + r * 0.14) + r * 0.8) * (46 + r * 4) +
            Math.cos(x * 0.009 - t * 0.7 + r) * 20 +
            pull;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = rgba(col, 0.52);
        ctx.lineWidth = 2.2;
        ctx.shadowColor = rgba(col, 0.8);
        ctx.shadowBlur = 18;
        ctx.stroke();
      }
      ctx.shadowBlur = 0;
    }

    function drawPrism(pal) {
      ctx.fillStyle = '#040407';
      ctx.fillRect(0, 0, w, h);

      const cxp = w * 0.5;
      const cyp = h * 0.49;
      const rad = Math.min(w, h) * 0.26;

      // Caustic volumetric aura
      const aura = ctx.createRadialGradient(cxp, cyp, rad * 0.12, cxp, cyp, rad * 2.5);
      aura.addColorStop(0, rgba(pal.c1, 0.32));
      aura.addColorStop(0.28, rgba(pal.c2, 0.2));
      aura.addColorStop(0.6, rgba(pal.c3, 0.08));
      aura.addColorStop(1, 'rgba(4,4,7,0)');
      ctx.fillStyle = aura;
      ctx.fillRect(0, 0, w, h);

      // Rotating light rings
      for (let i = 0; i < 3; i++) {
        ctx.save();
        ctx.translate(cxp, cyp);
        ctx.rotate(t * (0.14 + i * 0.08) * (i % 2 === 0 ? 1 : -1) + i * 0.9);
        ctx.beginPath();
        ctx.ellipse(0, 0, rad * (1.28 + i * 0.28), rad * (0.32 + i * 0.1), 0, 0, Math.PI * 2);
        const col = i === 0 ? pal.c1 : i === 1 ? pal.c2 : pal.c3;
        ctx.strokeStyle = rgba(col, 0.52 - i * 0.1);
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.restore();
      }

      const ax = (pny - 0.5) * 1.4 + t * 0.32;
      const ay = (pnx - 0.5) * 1.8 + t * 0.46;

      // Inner glowing crystal
      const proj = icoVerts.map((v) => {
        const [x, y, z] = rot3(v, ax, ay);
        const s = 3.2 / (3.2 - z);
        return { x: cxp + x * rad * s, y: cyp + y * rad * s, z };
      });

      const outerProj = icoVerts.map((v) => {
        const [x, y, z] = rot3(v, -ax * 0.65, -ay * 0.72);
        const s = 3.2 / (3.2 - z);
        return { x: cxp + x * rad * 1.38 * s, y: cyp + y * rad * 1.38 * s, z };
      });

      // Translucent faces
      icoFaces
        .map((f) => ({ a: proj[f[0]], b: proj[f[1]], c: proj[f[2]], z: (proj[f[0]].z + proj[f[1]].z + proj[f[2]].z) / 3 }))
        .sort((u, v) => u.z - v.z)
        .forEach(({ a, b, c, z }) => {
          const l = Math.max(0, (z + 1) * 0.5);
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.lineTo(c.x, c.y);
          ctx.closePath();
          ctx.fillStyle = z > 0 ? rgba(pal.c1, 0.06 + l * 0.12) : rgba(pal.c2, 0.04 + l * 0.08);
          ctx.fill();
        });

      // Outer ghost wireframe shell
      icoEdges.forEach(([i, j]) => {
        const a = outerProj[i], b = outerProj[j];
        ctx.strokeStyle = rgba(pal.c3, 0.2);
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      });

      // Inner neon specular edges
      icoEdges.forEach(([i, j]) => {
        const a = proj[i], b = proj[j];
        const d = (a.z + b.z) * 0.5;
        const eg = ctx.createLinearGradient(a.x, a.y, b.x, b.y);
        eg.addColorStop(0, rgba(pal.c1, 0.25 + (d + 1) * 0.35));
        eg.addColorStop(1, rgba(pal.c2, 0.25 + (d + 1) * 0.35));
        ctx.strokeStyle = eg;
        ctx.lineWidth = d > 0 ? 2 : 0.8;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      });
    }

    function drawShockwaves(pal) {
      for (let i = shockwaves.length - 1; i >= 0; i--) {
        const s = shockwaves[i];
        s.r += 14;
        s.alpha *= 0.92;
        if (s.alpha < 0.02 || s.r > s.maxR) {
          shockwaves.splice(i, 1);
          continue;
        }
        ctx.strokeStyle = rgba(pal.c1, s.alpha);
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.stroke();
      }
      for (let i = bursts.length - 1; i >= 0; i--) {
        const b = bursts[i];
        b.x += b.vx;
        b.y += b.vy;
        b.vx *= 0.96;
        b.vy *= 0.96;
        b.life -= 0.025;
        if (b.life <= 0) {
          bursts.splice(i, 1);
          continue;
        }
        ctx.fillStyle = rgba(b.col, b.life);
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.size * b.life, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    function frame() {
      const pal = PALETTES[paletteKey];
      if (mode === 'nebula') drawNebula(pal);
      else if (mode === 'warp') drawWarp(pal);
      else if (mode === 'liquid') drawLiquid(pal);
      else drawPrism(pal);

      drawShockwaves(pal);
      if (!reduced) {
        t += 0.016;
        requestAnimationFrame(frame);
      }
    }

    window.addEventListener('pointermove', (e) => {
      pnx = Math.min(1, Math.max(0, e.clientX / w));
      pny = Math.min(1, Math.max(0, e.clientY / h));
    }, { passive: true });

    window.addEventListener('pointerdown', (e) => {
      if (e.target.closest('button, a, .control-dock')) return;
      spawnShockwave(e.clientX, e.clientY);
    });

    const setMode = (m, notify = true) => {
      if (!['nebula', 'warp', 'liquid', 'prism'].includes(m)) return;
      mode = m;
      ctx.clearRect(0, 0, w, h);
      document.querySelectorAll('[data-mode]').forEach((b) => b.classList.toggle('active', b.dataset.mode === m));
      const names = { nebula: '星云引力', warp: '量子跃迁', liquid: '流体极光', prism: '棱镜核心' };
      if (notify) toast(`已切换视效：${names[m]}`);
      if (reduced) frame();
    };

    document.querySelectorAll('[data-mode]').forEach((btn) => {
      btn.addEventListener('click', () => setMode(btn.dataset.mode));
    });

    window.addEventListener('keydown', (e) => {
      if (e.key === '1') setMode('nebula');
      else if (e.key === '2') setMode('warp');
      else if (e.key === '3') setMode('liquid');
      else if (e.key === '4') setMode('prism');
    });

    window.addEventListener('resize', resize, { passive: true });
    resize();
    frame();
  }

  /* ------------------------------------------------------------------------
     Subtle Ambient Background Canvas for Legal Pages (#ambientCanvas)
     ------------------------------------------------------------------------ */
  const ambient = document.getElementById('ambientCanvas');
  if (ambient) {
    const actx = ambient.getContext('2d');
    let aw = 0, ah = 0, adpr = 1, at = 0;
    let pts = [];

    function resizeAmb() {
      adpr = Math.min(window.devicePixelRatio || 1, 2);
      aw = window.innerWidth;
      ah = window.innerHeight;
      ambient.width = Math.floor(aw * adpr);
      ambient.height = Math.floor(ah * adpr);
      actx.setTransform(adpr, 0, 0, adpr, 0, 0);
      pts = Array.from({ length: 58 }, () => ({
        x: Math.random() * aw,
        y: Math.random() * ah,
        vx: (Math.random() - 0.5) * 0.35,
        vy: (Math.random() - 0.5) * 0.35,
        r: 1 + Math.random() * 1.8
      }));
    }

    function drawAmb() {
      const pal = PALETTES[paletteKey];
      actx.fillStyle = '#040407';
      actx.fillRect(0, 0, aw, ah);

      const g = actx.createRadialGradient(aw * 0.5, ah * 0.15, 20, aw * 0.5, ah * 0.25, aw * 0.72);
      g.addColorStop(0, rgba(pal.c1, 0.14));
      g.addColorStop(0.5, rgba(pal.c2, 0.08));
      g.addColorStop(1, 'rgba(4,4,7,0)');
      actx.fillStyle = g;
      actx.fillRect(0, 0, aw, ah);

      for (let i = 0; i < pts.length; i++) {
        const p = pts[i];
        p.x = (p.x + p.vx + aw) % aw;
        p.y = (p.y + p.vy + ah) % ah;
        actx.fillStyle = rgba(i % 2 === 0 ? pal.c1 : pal.c2, 0.55);
        actx.beginPath();
        actx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        actx.fill();
        for (let j = i + 1; j < pts.length; j++) {
          const q = pts[j];
          const d = Math.hypot(p.x - q.x, p.y - q.y);
          if (d < 130) {
            actx.strokeStyle = rgba(pal.c1, (1 - d / 130) * 0.14);
            actx.lineWidth = 0.7;
            actx.beginPath();
            actx.moveTo(p.x, p.y);
            actx.lineTo(q.x, q.y);
            actx.stroke();
          }
        }
      }
      if (!reduced) {
        at += 0.016;
        requestAnimationFrame(drawAmb);
      }
    }

    window.addEventListener('resize', resizeAmb, { passive: true });
    resizeAmb();
    drawAmb();
  }

  /* ------------------------------------------------------------------------
     Palette Switcher
     ------------------------------------------------------------------------ */
  document.querySelectorAll('[data-set-palette]').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.setPalette === paletteKey);
    btn.addEventListener('click', () => {
      paletteKey = btn.dataset.setPalette;
      document.documentElement.dataset.palette = paletteKey;
      localStorage.setItem('aether_palette', paletteKey);
      document.querySelectorAll('[data-set-palette]').forEach((b) => b.classList.toggle('active', b === btn));
      const names = { prism: '棱镜青紫', cyber: '赛博绯红', aurora: '极光翡翠', solar: '曜石熔金' };
      toast(`配色已切换：${names[paletteKey]}`);
    });
  });

  /* ------------------------------------------------------------------------
     Visual Lab Panels (Spectrum Terrain + 3D Torus Knot + Kinetic Tilt)
     ------------------------------------------------------------------------ */
  document.querySelectorAll('.glass-panel').forEach((panel) => {
    panel.addEventListener('pointermove', (e) => {
      const r = panel.getBoundingClientRect();
      panel.style.setProperty('--mx', `${e.clientX - r.left}px`);
      panel.style.setProperty('--my', `${e.clientY - r.top}px`);
    }, { passive: true });
  });

  // Panel 1: Reactive Wave Terrain
  const waveCanvas = document.getElementById('waveCanvas');
  if (waveCanvas) {
    const wctx = waveCanvas.getContext('2d');
    let ww = 0, wh = 0, wt = 0, wx = 0.5, wy = 0.5;
    const resizeW = () => {
      const r = waveCanvas.parentElement.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      ww = r.width; wh = r.height;
      waveCanvas.width = Math.floor(ww * dpr);
      waveCanvas.height = Math.floor(wh * dpr);
      wctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    waveCanvas.parentElement.addEventListener('pointermove', (e) => {
      const r = waveCanvas.parentElement.getBoundingClientRect();
      wx = (e.clientX - r.left) / r.width;
      wy = (e.clientY - r.top) / r.height;
    }, { passive: true });

    const drawW = () => {
      const pal = PALETTES[paletteKey];
      wctx.clearRect(0, 0, ww, wh);
      const rows = 22, cols = 48;
      for (let r = 0; r < rows; r++) {
        const depth = r / (rows - 1);
        const yBase = wh * (0.2 + depth * 0.78);
        const spread = 0.56 + depth * 0.92;
        wctx.beginPath();
        for (let c = 0; c < cols; c++) {
          const u = c / (cols - 1) - 0.5;
          const x = ww * 0.5 + u * ww * spread;
          const dist = Math.abs(u - (wx - 0.5));
          const peak = Math.exp(-dist * dist * 16) * (42 + (1 - wy) * 58);
          const wave = Math.sin(u * 10 + wt * 2 + r * 0.45) * 16 + Math.cos(r * 0.6 - wt * 1.4) * 10;
          const y = yBase - (peak + wave) * (0.35 + depth * 0.65);
          if (c === 0) wctx.moveTo(x, y);
          else wctx.lineTo(x, y);
        }
        wctx.strokeStyle = rgba(r % 2 === 0 ? pal.c1 : pal.c2, 0.16 + depth * 0.62);
        wctx.lineWidth = 0.9 + depth * 0.9;
        wctx.stroke();
      }
      if (!reduced) {
        wt += 0.022;
        requestAnimationFrame(drawW);
      }
    };
    window.addEventListener('resize', resizeW, { passive: true });
    resizeW();
    drawW();
  }

  // Panel 2: Interactive 3D Torus Knot
  const knotCanvas = document.getElementById('knotCanvas');
  if (knotCanvas) {
    const kctx = knotCanvas.getContext('2d');
    let kw = 0, kh = 0, kt = 0, kx = 0, ky = 0;
    const resizeK = () => {
      const r = knotCanvas.parentElement.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      kw = r.width; kh = r.height;
      knotCanvas.width = Math.floor(kw * dpr);
      knotCanvas.height = Math.floor(kh * dpr);
      kctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    knotCanvas.parentElement.addEventListener('pointermove', (e) => {
      const r = knotCanvas.parentElement.getBoundingClientRect();
      kx = ((e.clientX - r.left) / r.width - 0.5) * 2;
      ky = ((e.clientY - r.top) / r.height - 0.5) * 2;
    }, { passive: true });

    const drawK = () => {
      const pal = PALETTES[paletteKey];
      kctx.clearRect(0, 0, kw, kh);
      const steps = 220;
      const scale = Math.min(kw, kh) * 0.16;
      const cxk = kw * 0.5, cyk = kh * 0.5;
      const rx = kt * 0.5 + ky * 0.9;
      const ry = kt * 0.7 + kx * 1.1;

      const cX = Math.cos(rx), sX = Math.sin(rx);
      const cY = Math.cos(ry), sY = Math.sin(ry);

      let prev = null;
      for (let i = 0; i <= steps; i++) {
        const u = (i / steps) * Math.PI * 2;
        const p = 2, q = 3;
        const rad = Math.cos(q * u) + 2;
        let x = rad * Math.cos(p * u);
        let y = rad * Math.sin(p * u);
        let z = -Math.sin(q * u);

        const x1 = x * cY + z * sY, z1 = -x * sY + z * cY;
        const y2 = y * cX - z1 * sX, z2 = y * sX + z1 * cX;
        const persp = 5.4 / (5.4 - z2);
        const sx = cxk + x1 * scale * persp;
        const sy = cyk + y2 * scale * persp;

        if (prev) {
          const mix = i / steps;
          const col = mix < 0.5 ? pal.c1 : pal.c3;
          kctx.strokeStyle = rgba(col, 0.35 + ((z2 + 2) / 4) * 0.6);
          kctx.lineWidth = 1.6 + ((z2 + 2) / 4) * 2.2;
          kctx.beginPath();
          kctx.moveTo(prev.x, prev.y);
          kctx.lineTo(sx, sy);
          kctx.stroke();
        }
        prev = { x: sx, y: sy };
      }

      if (!reduced) {
        kt += 0.016;
        requestAnimationFrame(drawK);
      }
    };
    window.addEventListener('resize', resizeK, { passive: true });
    resizeK();
    drawK();
  }

  // Panel 3: Kinetic 3D Chromatic Word
  const kineticPoster = document.querySelector('.kinetic-poster');
  const kineticWord = document.querySelector('.kinetic-word');
  if (kineticPoster && kineticWord) {
    kineticPoster.addEventListener('pointermove', (e) => {
      const r = kineticPoster.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width - 0.5;
      const py = (e.clientY - r.top) / r.height - 0.5;
      kineticWord.style.transform = `rotateX(${(-py * 24).toFixed(1)}deg) rotateY(${(px * 28).toFixed(1)}deg) translateZ(18px)`;
    }, { passive: true });
    kineticPoster.addEventListener('pointerleave', () => {
      kineticWord.style.transform = 'rotateX(0deg) rotateY(0deg) translateZ(0)';
    });
  }
})();
