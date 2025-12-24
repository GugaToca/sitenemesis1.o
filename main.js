(() => {
  const canvas = document.getElementById("pcbCanvas");
  const ctx = canvas.getContext("2d", { alpha: true });

  // Ajustes de performance
  const DPR = Math.min(window.devicePixelRatio || 1, 2);

  let W = 0, H = 0;
  const state = {
    particles: [],
    nodes: [],
    traces: [],
    t: 0
  };

  function resize() {
    W = Math.floor(window.innerWidth);
    H = Math.floor(window.innerHeight);
    canvas.width = Math.floor(W * DPR);
    canvas.height = Math.floor(H * DPR);
    canvas.style.width = W + "px";
    canvas.style.height = H + "px";
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);

    buildScene();
  }

  // Helpers
  const rand = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  function buildScene() {
    state.particles = [];
    state.nodes = [];
    state.traces = [];

    // Partículas (pontinhos)
    const density = clamp((W * H) / 45000, 35, 110);
    for (let i = 0; i < density; i++) {
      state.particles.push({
        x: Math.random() * W,
        y: Math.random() * H,
        r: rand(0.6, 1.8),
        a: rand(0.08, 0.22),
        vx: rand(-0.03, 0.03),
        vy: rand(-0.02, 0.02)
      });
    }

    // Nós do “circuito”
    const cols = clamp(Math.floor(W / 220), 4, 8);
    const rows = clamp(Math.floor(H / 180), 4, 9);
    const padX = W * 0.06;
    const padY = H * 0.10;
    const gridW = W - padX * 2;
    const gridH = H - padY * 2;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = padX + (gridW * c) / (cols - 1) + rand(-18, 18);
        const y = padY + (gridH * r) / (rows - 1) + rand(-14, 14);
        state.nodes.push({
          x, y,
          glow: rand(0.05, 0.35),
          phase: rand(0, Math.PI * 2)
        });
      }
    }

    // Trilhas conectando nós (manhattan)
    // Conecta cada nó com alguns vizinhos próximos
    for (let i = 0; i < state.nodes.length; i++) {
      const a = state.nodes[i];
      // acha 2 vizinhos próximos
      const dists = state.nodes
        .map((b, j) => ({ j, d: (a.x - b.x) ** 2 + (a.y - b.y) ** 2 }))
        .filter(o => o.j !== i)
        .sort((p, q) => p.d - q.d)
        .slice(0, 2);

      for (const { j } of dists) {
        const b = state.nodes[j];
        // cria caminho em L
        const mid = Math.random() > 0.5
          ? { x: b.x, y: a.y }
          : { x: a.x, y: b.y };

        state.traces.push({
          a, mid, b,
          alpha: rand(0.06, 0.20),
          w: rand(0.8, 1.4)
        });
      }
    }
  }

  function drawBackground() {
    // fundo escuro em camadas
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#07141a");
    g.addColorStop(0.55, "#020617");
    g.addColorStop(1, "#020617");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    // grade pontilhada (igual ao modelo)
    ctx.save();
    ctx.globalAlpha = 0.10;
    ctx.fillStyle = "rgba(0,230,118,0.25)";
    const step = 18;
    for (let y = 0; y < H; y += step) {
      for (let x = 0; x < W; x += step) {
        if ((x / step + y / step) % 2 === 0) ctx.fillRect(x, y, 1, 1);
      }
    }
    ctx.restore();
  }

  function drawTraces(t) {
    // trilhas finas
    for (const tr of state.traces) {
      ctx.save();
      ctx.lineWidth = tr.w;
      ctx.strokeStyle = `rgba(0,230,118,${tr.alpha})`;
      ctx.beginPath();
      ctx.moveTo(tr.a.x, tr.a.y);
      ctx.lineTo(tr.mid.x, tr.mid.y);
      ctx.lineTo(tr.b.x, tr.b.y);
      ctx.stroke();
      ctx.restore();
    }

    // trilhas brilhantes “pulsando” em alguns caminhos
    for (let k = 0; k < state.traces.length; k += 6) {
      const tr = state.traces[k];
      const pulse = 0.20 + 0.20 * Math.sin(t * 0.9 + k);
      ctx.save();
      ctx.lineWidth = 2.0;
      ctx.shadowBlur = 14;
      ctx.shadowColor = "rgba(0,230,118,0.75)";
      ctx.strokeStyle = `rgba(0,230,118,${pulse})`;
      ctx.beginPath();
      ctx.moveTo(tr.a.x, tr.a.y);
      ctx.lineTo(tr.mid.x, tr.mid.y);
      ctx.lineTo(tr.b.x, tr.b.y);
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawNodes(t) {
    for (let i = 0; i < state.nodes.length; i++) {
      const n = state.nodes[i];
      const flick = 0.35 + 0.35 * Math.sin(t * 1.2 + n.phase);
      const a = clamp(n.glow + flick * 0.20, 0.05, 0.65);

      // glow
      ctx.save();
      ctx.fillStyle = `rgba(0,230,118,${a})`;
      ctx.shadowBlur = 18;
      ctx.shadowColor = "rgba(0,230,118,0.85)";
      ctx.beginPath();
      ctx.arc(n.x, n.y, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawParticles() {
    ctx.save();
    for (const p of state.particles) {
      p.x += p.vx;
      p.y += p.vy;
      if (p.x < -10) p.x = W + 10;
      if (p.x > W + 10) p.x = -10;
      if (p.y < -10) p.y = H + 10;
      if (p.y > H + 10) p.y = -10;

      ctx.fillStyle = `rgba(0,230,118,${p.a})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function vignette() {
    // vinheta pra ficar igual ao modelo (bordas mais escuras)
    const vg = ctx.createRadialGradient(W * 0.5, H * 0.25, 50, W * 0.5, H * 0.5, Math.max(W, H) * 0.75);
    vg.addColorStop(0, "rgba(0,0,0,0)");
    vg.addColorStop(1, "rgba(0,0,0,0.72)");
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, W, H);
  }

  function frame(ts) {
    state.t = ts * 0.001;

    drawBackground();
    drawParticles();
    drawTraces(state.t);
    drawNodes(state.t);
    vignette();

    requestAnimationFrame(frame);
  }

  window.addEventListener("resize", resize, { passive: true });
  resize();
  requestAnimationFrame(frame);
})();
