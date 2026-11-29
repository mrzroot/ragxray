// Hero motion for ragxray: a document of words cut into chunks; pointer moves the chunk size, mid-word cuts glow red, a click fractures them.
(() => {
  const hero = document.querySelector('.hero');
  if (!hero) return;
  const canvas = document.createElement('canvas');
  canvas.className = 'site-motion';
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;z-index:-1;pointer-events:none;border-radius:inherit';
  hero.style.position = 'relative';
  hero.style.isolation = 'isolate';
  hero.prepend(canvas);
  const ctx = canvas.getContext('2d');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const pointer = { x: 0.5, y: 0.5, inside: false };
  let w = 0, h = 0, raf = 0, visible = true, t = 0;
  const color = (name, fb) => getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fb;

  function resize() {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    w = hero.clientWidth; h = hero.clientHeight;
    canvas.width = w * dpr; canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    draw();
  }

  // --- subject-specific state and drawing ---
  // words: width in px; "table"/"code" spans are drawn as outlined cells so a cut through them reads as a broken block
  const words = Array.from({ length: 110 }, (_, i) => ({ w: 10 + Math.random() * 34, block: (i > 30 && i < 44) || (i > 70 && i < 82) }));
  let size = 220, crack = 0;

  function draw() {
    const accent = color('--accent', '#f2b84b'), ok = color('--ok', '#5fd6a0'), bad = color('--bad', '#ff7a70');
    ctx.clearRect(0, 0, w, h);
    const target = pointer.inside ? 90 + pointer.x * 380 : 220 + Math.sin(t / 140) * 90;
    size += (target - size) * 0.04;
    if (crack > 0) crack -= 1;
    const rtl = document.documentElement.dir === 'rtl';
    const W = Math.min(340, w * 0.38), x0 = rtl ? 24 : w - W - 24, lh = 13, gap = 5;
    let x = 0, y = 22, s = 0;
    const f = crack / 60;
    for (const wd of words) {
      if (x + wd.w > W) { x = 0; y += lh; }
      if (y > h - 14) break;
      const px = a => rtl ? x0 + W - x - a : x0 + x + a; // offset a inside the word; mirrored for RTL reading order
      const k = Math.ceil(s / size), cut = k * size - s; // next chunk boundary, relative to this word
      const parts = cut > 0 && cut < wd.w ? [[0, cut, k - 1], [cut, wd.w, k]] : [[0, wd.w, Math.floor(s / size)]];
      parts.forEach(([a, b, ci], j) => {
        const split = parts.length > 1, d = split ? (j ? 1 : -1) * f * 7 : 0;
        ctx.globalAlpha = split ? 0.32 : 0.16;
        ctx.fillStyle = ctx.strokeStyle = split && crack ? bad : (ci % 2 ? ok : accent);
        const rx = rtl ? px(b) - d : px(a) + d; // px(b) is the span's left edge when mirrored
        if (wd.block) ctx.strokeRect(rx + 0.5, y - 3 + d * 0.5, b - a - 1, 7); else ctx.fillRect(rx, y - 3 + d * 0.5, b - a - 1, 6);
      });
      if (parts.length > 1) {
        // mid-word or mid-block split: draw the fracture line (jagged while cracking)
        const cx = px(cut);
        ctx.globalAlpha = 0.25 + f * 0.4; ctx.strokeStyle = bad; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(cx, y - 7);
        for (let i = 1; i <= 4; i++) ctx.lineTo(cx + (i % 2 ? 1 : -1) * (1 + f * 4), y - 7 + i * 3.5);
        ctx.stroke();
      } else if (Math.ceil((s + wd.w + gap) / size) !== k && Math.ceil((s + wd.w) / size) === k) {
        // clean boundary falls in the gap after this word
        ctx.globalAlpha = 0.22; ctx.fillStyle = ok;
        ctx.fillRect(rtl ? px(wd.w) - 3 : px(wd.w) + 1.5, y - 6, 1.5, 12);
      }
      x += wd.w + gap; s += wd.w + gap;
    }
    ctx.globalAlpha = 1;
  }

  function loop() {
    raf = 0;
    if (!visible || document.hidden || reduced.matches) return;
    t++; draw();
    raf = requestAnimationFrame(loop);
  }
  const start = () => { if (!raf) raf = requestAnimationFrame(loop); };

  hero.addEventListener('pointermove', e => {
    const b = hero.getBoundingClientRect();
    pointer.x = (e.clientX - b.left) / b.width; pointer.y = (e.clientY - b.top) / b.height; pointer.inside = true;
  });
  hero.addEventListener('pointerleave', () => { pointer.inside = false; });
  hero.addEventListener('pointerdown', () => { crack = 60; if (reduced.matches) draw(); });
  new ResizeObserver(resize).observe(hero);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; start(); }).observe(hero);
  document.addEventListener('visibilitychange', start);
  reduced.addEventListener('change', () => { draw(); start(); });
  resize(); start();
})();
