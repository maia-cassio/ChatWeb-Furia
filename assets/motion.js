/* FURIA Fan Hub: movimento. Fumaça e brasas no hero, parallax da garra, revelação ao rolar,
   números que contam, cartas com inclinação 3D e barra de progresso. Tudo desliga com prefers-reduced-motion. */
(() => {
  const calmo = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  document.documentElement.classList.add(calmo ? "calmo" : "movimento");

  /* ───── revelar ao entrar na tela + contagem dos números ───── */
  const contar = (el) => {
    const alvo = Number(el.dataset.contar); if (!alvo || calmo) return;
    const t0 = performance.now(), dur = alvo > 50 ? 1400 : 700;
    const passo = (t) => {
      const p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(alvo * e);
      if (p < 1) requestAnimationFrame(passo);
    };
    el.textContent = "0"; requestAnimationFrame(passo);
  };
  const obs = "IntersectionObserver" in window && !calmo ? new IntersectionObserver((itens) => {
    itens.forEach((it) => {
      if (!it.isIntersecting) return;
      it.target.classList.add("visivel");
      $$("[data-contar]", it.target).forEach(contar);
      obs.unobserve(it.target);
    });
  }, { threshold: 0.18, rootMargin: "0px 0px -6% 0px" }) : null;
  const observar = () => {
    $$(".revelar:not(.visivel), .selo:not(.visivel)").forEach((el, i) => {
      if (!obs) { el.classList.add("visivel"); return; }
      el.style.setProperty("--atraso", `${(i % 6) * 70}ms`);
      obs.observe(el);
    });
  };
  observar();
  document.addEventListener("furia:novos", observar);

  /* ───── barra de progresso e parallax da garra ───── */
  const barra = $("#progresso"), garra = $("#garra"), hero = $(".hero");
  let rolagem = 0, pedido = false;
  const aoRolar = () => {
    pedido = false;
    const max = document.documentElement.scrollHeight - innerHeight;
    barra.style.transform = `scaleX(${max > 0 ? rolagem / max : 0})`;
    if (!calmo && garra && rolagem < innerHeight * 1.2) {
      garra.style.transform = `translate3d(0, ${rolagem * 0.28}px, 0) scale(${1 + rolagem * 0.0003})`;
      garra.style.opacity = String(Math.max(0.15, 1 - rolagem / (innerHeight * 0.9)));
    }
  };
  addEventListener("scroll", () => { rolagem = scrollY; if (!pedido) { pedido = true; requestAnimationFrame(aoRolar); } }, { passive: true });
  aoRolar();

  /* ───── cartas: inclinação 3D com brilho seguindo o ponteiro ───── */
  if (!calmo && matchMedia("(hover: hover)").matches) {
    document.addEventListener("pointermove", (e) => {
      const c = e.target.closest && e.target.closest(".carta");
      $$(".carta.inclinada").forEach((x) => { if (x !== c) { x.classList.remove("inclinada"); x.style.removeProperty("--rx"); x.style.removeProperty("--ry"); } });
      if (!c) return;
      const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      c.classList.add("inclinada");
      c.style.setProperty("--rx", `${(0.5 - y) * 14}deg`);
      c.style.setProperty("--ry", `${(x - 0.5) * 16}deg`);
      c.style.setProperty("--bx", `${x * 100}%`);
      c.style.setProperty("--by", `${y * 100}%`);
    });
  }

  /* ───── hero: fumaça que se move e brasas subindo ───── */
  const tela = $("#fumaca");
  if (!tela || calmo) return;
  const ctx = tela.getContext("2d");
  let L = 0, A = 0, dpr = Math.min(2, devicePixelRatio || 1), visivel = true;
  const nuvens = [], brasas = [];
  const medir = () => {
    const r = hero.getBoundingClientRect();
    L = r.width; A = r.height; tela.width = L * dpr; tela.height = A * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  medir(); addEventListener("resize", medir);
  for (let i = 0; i < 14; i++) nuvens.push({ x: Math.random(), y: Math.random(), r: 0.18 + Math.random() * 0.3, v: 0.00004 + Math.random() * 0.00008, f: Math.random() * 6 });
  const novaBrasa = () => ({ x: Math.random() * L, y: A + 10, v: 0.25 + Math.random() * 0.7, d: Math.random() * 6, t: 1.2 + Math.random() * 1.8, a: 0 });
  for (let i = 0; i < 46; i++) { const b = novaBrasa(); b.y = Math.random() * A; brasas.push(b); }
  let mx = 0.5, my = 0.5;
  hero.addEventListener("pointermove", (e) => { const r = hero.getBoundingClientRect(); mx = (e.clientX - r.left) / r.width; my = (e.clientY - r.top) / r.height; });
  new IntersectionObserver(([e]) => { visivel = e.isIntersecting; if (visivel) requestAnimationFrame(quadro); }).observe(hero);

  function quadro(t) {
    if (!visivel) return;
    ctx.clearRect(0, 0, L, A);
    // fumaça: manchas cinzas grandes e lentas, levemente puxadas pelo ponteiro
    for (const n of nuvens) {
      n.x += n.v; if (n.x - n.r > 1.1) n.x = -n.r;
      const cx = (n.x + (mx - 0.5) * 0.04) * L, cy = (n.y + Math.sin(t / 4000 + n.f) * 0.03 + (my - 0.5) * 0.03) * A, R = n.r * Math.max(L, A);
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, R);
      g.addColorStop(0, "rgba(120,120,128,.10)"); g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g; ctx.fillRect(cx - R, cy - R, R * 2, R * 2);
    }
    // brasas: pontos dourados subindo, em homenagem à cor dos títulos
    for (const b of brasas) {
      b.y -= b.v; b.x += Math.sin(t / 900 + b.d) * 0.35; b.a = Math.min(1, b.a + 0.02);
      if (b.y < -10) Object.assign(b, novaBrasa());
      const vida = Math.min(1, b.y / A + 0.2);
      ctx.fillStyle = `rgba(245,197,24,${0.75 * vida * b.a})`;
      ctx.beginPath(); ctx.arc(b.x, b.y, b.t, 0, Math.PI * 2); ctx.fill();
    }
    requestAnimationFrame(quadro);
  }
  requestAnimationFrame(quadro);
})();
