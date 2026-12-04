/* FURIA Fan Hub: trilha sonora de lobby, original, gerada no navegador com Web Audio.
   Um pad grave e escuro com arpejo lento, em volume baixo. Os navegadores só liberam áudio depois de um
   clique ou tecla, então a trilha começa na primeira interação (a não ser que o visitante tenha desligado).
   Para usar um arquivo próprio (com direitos de uso), defina "trilha" em data/furia.json, ex.: "assets/audio/trilha.mp3". */
(() => {
  const botao = document.getElementById("som");
  if (!botao) return;
  const VOLUME = 0.07;
  const lembrar = (v) => { try { localStorage.setItem("furia-som", v); } catch { /* sem armazenamento */ } };
  const preferencia = (() => { try { return localStorage.getItem("furia-som"); } catch { return null; } })();
  const arquivo = window.FURIA && window.FURIA.trilha;

  let ctx = null, mestre = null, tocando = false, agendador = null, audioEl = null;

  /* ───── síntese ───── */
  const nota = (n) => 440 * Math.pow(2, (n - 69) / 12);
  // progressão menor, escura: Am, F, C, Em (notas MIDI)
  const ACORDES = [[45, 57, 60, 64], [41, 53, 57, 60], [48, 55, 60, 64], [40, 55, 59, 64]];
  const COMPASSO = 4.8; // segundos por acorde

  function iniciarContexto() {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    mestre = ctx.createGain(); mestre.gain.value = 0;
    const filtro = ctx.createBiquadFilter(); filtro.type = "lowpass"; filtro.frequency.value = 1400; filtro.Q.value = 0.7;
    // eco simples para dar ambiência de lobby
    const eco = ctx.createDelay(1.5); eco.delayTime.value = 0.42;
    const retorno = ctx.createGain(); retorno.gain.value = 0.32;
    eco.connect(retorno); retorno.connect(eco);
    filtro.connect(mestre); filtro.connect(eco); eco.connect(mestre);
    mestre.connect(ctx.destination);
    mestre._entrada = filtro;
  }

  function pad(freq, t, dur) {
    [-6, 6].forEach((desafino) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = "sawtooth"; o.frequency.value = freq; o.detune.value = desafino;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(0.05, t + 1.2);
      g.gain.setValueAtTime(0.05, t + dur - 1.2);
      g.gain.linearRampToValueAtTime(0, t + dur + 0.4);
      o.connect(g); g.connect(mestre._entrada); o.start(t); o.stop(t + dur + 0.5);
    });
  }
  function pluck(freq, t) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = "triangle"; o.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.12, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);
    o.connect(g); g.connect(mestre._entrada); o.start(t); o.stop(t + 1);
  }
  function grave(freq, t) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = "sine"; o.frequency.setValueAtTime(freq * 2, t); o.frequency.exponentialRampToValueAtTime(freq, t + 0.15);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.22, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.1);
    o.connect(g); g.connect(mestre); o.start(t); o.stop(t + 1.2);
  }

  let indice = 0, proximo = 0;
  function agendar() {
    while (proximo < ctx.currentTime + 2 * COMPASSO) {
      const ac = ACORDES[indice % ACORDES.length];
      ac.slice(1).forEach((n) => pad(nota(n), proximo, COMPASSO));
      grave(nota(ac[0] - 12), proximo);
      grave(nota(ac[0] - 12), proximo + COMPASSO / 2);
      const arp = [ac[1] + 12, ac[2] + 12, ac[3] + 12, ac[2] + 12, ac[3] + 12, ac[1] + 24];
      arp.forEach((n, i) => pluck(nota(n), proximo + 0.6 + i * (COMPASSO / 6.5)));
      proximo += COMPASSO; indice++;
    }
  }

  /* ───── liga e desliga ───── */
  function ligar() {
    if (tocando) return;
    tocando = true;
    if (arquivo) {
      audioEl = audioEl || Object.assign(new Audio(arquivo), { loop: true, volume: VOLUME * 3 });
      audioEl.play().catch(() => {});
    } else {
      if (!ctx) iniciarContexto();
      ctx.resume();
      proximo = Math.max(proximo, ctx.currentTime + 0.1);
      agendar(); agendador = setInterval(agendar, 1000);
      mestre.gain.cancelScheduledValues(ctx.currentTime);
      mestre.gain.linearRampToValueAtTime(VOLUME, ctx.currentTime + 2.5);
    }
    botao.setAttribute("aria-pressed", "true"); botao.setAttribute("aria-label", "Desligar trilha sonora");
  }
  function desligar() {
    tocando = false;
    if (audioEl) audioEl.pause();
    if (ctx) { mestre.gain.cancelScheduledValues(ctx.currentTime); mestre.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.6); setTimeout(() => !tocando && ctx.suspend(), 700); }
    clearInterval(agendador);
    botao.setAttribute("aria-pressed", "false"); botao.setAttribute("aria-label", "Ligar trilha sonora");
  }

  botao.addEventListener("click", (e) => {
    e.stopPropagation();
    if (tocando) { desligar(); lembrar("desligado"); } else { ligar(); lembrar("ligado"); }
  });

  // começa na primeira interação com a página, a menos que o visitante tenha desligado antes
  if (preferencia !== "desligado") {
    const primeira = (e) => {
      if (e.target.closest && e.target.closest("#som")) return;
      ligar();
      ["pointerdown", "keydown"].forEach((t) => removeEventListener(t, primeira, true));
    };
    ["pointerdown", "keydown"].forEach((t) => addEventListener(t, primeira, true));
  }

  // pausa quando a aba fica oculta, volta quando reaparece
  document.addEventListener("visibilitychange", () => {
    if (!ctx || !tocando || arquivo) return;
    document.hidden ? ctx.suspend() : ctx.resume();
  });

  /* ───── efeito de interface: um "tick" curto ao passar por botões e cartas, só com o som ligado ───── */
  let ultimo = 0;
  document.addEventListener("pointerover", (e) => {
    if (!tocando || !ctx || arquivo) return;
    const alvo = e.target.closest && e.target.closest(".carta-giro, .selo-botao, .galeria button, .botao, .filtro-anos button, .sugestoes button");
    if (!alvo || alvo.contains(e.relatedTarget)) return;
    const t = ctx.currentTime; if (t - ultimo < 0.06) return; ultimo = t;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = "square"; o.frequency.setValueAtTime(1800, t); o.frequency.exponentialRampToValueAtTime(900, t + 0.04);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.02, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
    o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + 0.06);
  });
})();
