const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function createFx(canvas) {
  const ctx = canvas.getContext('2d');
  let particles = [];
  let mode = 'snow';
  let raf = 0;
  let running = false;
  let w = 0;
  let h = 0;

  function resize() {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = rect.width;
    h = rect.height;
    canvas.width = Math.max(1, Math.floor(w * dpr));
    canvas.height = Math.max(1, Math.floor(h * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function spawnSnow(n = 70) {
    particles = Array.from({ length: n }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      r: 1 + Math.random() * 2.4,
      s: 0.3 + Math.random() * 0.9,
      a: 0.35 + Math.random() * 0.5,
      drift: Math.random() * Math.PI * 2,
    }));
  }

  function burst(kind = 'confetti', count = 80, origin = {}) {
    const colors = kind === 'coins'
      ? ['#f0c14a', '#ffe08a', '#c9921a', '#fff4c8']
      : ['#f0c14a', '#c4454d', '#7ea0e0', '#fff8ee', '#3f8f6b'];
    const ox = origin.x ?? w * 0.5;
    const oy = origin.y ?? h * 0.42;
    for (let i = 0; i < count; i += 1) {
      const angle = (-Math.PI / 2) + (Math.random() - 0.5) * 1.8;
      const speed = 4 + Math.random() * 8;
      particles.push({
        burst: true,
        kind,
        x: ox,
        y: oy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        g: 0.12 + Math.random() * 0.08,
        r: kind === 'coins' ? 4 + Math.random() * 3 : 3 + Math.random() * 4,
        rot: Math.random() * Math.PI,
        vr: (Math.random() - 0.5) * 0.3,
        color: colors[i % colors.length],
        life: 1,
      });
    }
  }

  function blizzard(count = 220, origin = {}) {
    const ox = origin.x ?? w * 0.5;
    const oy = origin.y ?? h * 0.28;
    for (let i = 0; i < count; i += 1) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 1.8 + Math.random() * 6.4;
      particles.push({
        flurry: true,
        x: ox + (Math.random() - 0.5) * 18,
        y: oy + (Math.random() - 0.5) * 18,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        r: 1.5 + Math.random() * 3.6,
        a: 0.6 + Math.random() * 0.4,
        life: 1,
      });
    }
  }

  function sparks(count = 18) {
    for (let i = 0; i < count; i += 1) {
      particles.push({
        spark: true,
        x: w * 0.28 + Math.random() * 30,
        y: h * 0.52,
        vx: (Math.random() - 0.5) * 0.6,
        vy: -0.6 - Math.random() * 1.2,
        r: 1 + Math.random() * 1.8,
        life: 1,
        color: Math.random() > 0.5 ? '#ffd27a' : '#ff9a3c',
      });
    }
  }

  function tick() {
    if (!running) return;
    ctx.clearRect(0, 0, w, h);
    const pausedAmbient = reduceMotion();

    particles = particles.filter((p) => {
      if (p.burst) {
        p.vy += p.g;
        p.x += p.vx;
        p.y += p.vy;
        p.rot += p.vr;
        p.life -= 0.012;
        if (p.life <= 0) return false;
        ctx.save();
        ctx.globalAlpha = Math.max(p.life, 0);
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        if (p.kind === 'coins') {
          ctx.beginPath();
          ctx.ellipse(0, 0, p.r, p.r * 0.7, 0, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillRect(-p.r, -p.r * 0.4, p.r * 2, p.r * 0.8);
        }
        ctx.restore();
        return true;
      }
      if (p.flurry) {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.035;
        p.vx *= 0.992;
        p.life -= 0.007;
        if (p.life <= 0 || p.y > h + 12 || p.x < -12 || p.x > w + 12) return false;
        ctx.globalAlpha = Math.max(p.a * p.life, 0);
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
        return true;
      }
      if (p.spark) {
        p.x += p.vx;
        p.y += p.vy;
        p.life -= 0.02;
        if (p.life <= 0) return false;
        ctx.globalAlpha = p.life;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
        return true;
      }
      if (!pausedAmbient) {
        p.y += p.s;
        p.drift += 0.02;
        p.x += Math.sin(p.drift) * 0.4;
        if (p.y > h + 4) { p.y = -4; p.x = Math.random() * w; }
      }
      ctx.globalAlpha = p.a;
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      return true;
    });

    raf = requestAnimationFrame(tick);
  }

  return {
    start(nextMode = 'snow') {
      mode = nextMode;
      resize();
      particles = [];
      if (mode === 'snow' || mode === 'finale') spawnSnow(mode === 'finale' ? 40 : 70);
      running = true;
      cancelAnimationFrame(raf);
      tick();
    },
    stop() {
      running = false;
      cancelAnimationFrame(raf);
      ctx.clearRect(0, 0, w, h);
    },
    resize,
    burst,
    blizzard,
    sparks,
    setMode(next) { mode = next; },
  };
}
