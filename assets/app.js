/* FURIA Fan Hub: renderiza a página e responde no chat a partir de window.FURIA. */
(() => {
  const D = window.FURIA;
  const $ = (sel) => document.querySelector(sel);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
  const dataCurta = (iso) => { const [a, m, d] = iso.split("-"); return `${Number(d)} ${MESES[m - 1]} ${a}`; };
  const dataBR = (iso) => iso.split("-").reverse().join("/");
  const url = (caminho) => encodeURI(caminho || "");

  /* Recorta o fundo branco dos retratos oficiais (preenchimento a partir das bordas), para a foto
     ficar sobre o fundo escuro da carta. Roda uma vez por imagem, no navegador. */
  function recortar(img) {
    const fazer = () => {
      try {
        const esc = Math.min(1, 720 / img.naturalHeight), w = Math.round(img.naturalWidth * esc), h = Math.round(img.naturalHeight * esc);
        const c = document.createElement("canvas"); c.width = w; c.height = h;
        const g = c.getContext("2d"); g.drawImage(img, 0, 0, w, h);
        const dados = g.getImageData(0, 0, w, h), px = dados.data, visto = new Uint8Array(w * h), fila = [];
        const claro = (i) => px[i * 4 + 3] > 0 && px[i * 4] + px[i * 4 + 1] + px[i * 4 + 2] > 680;
        for (let x = 0; x < w; x++) { fila.push(x, (h - 1) * w + x); }
        for (let y = 0; y < h; y++) { fila.push(y * w, y * w + w - 1); }
        while (fila.length) {
          const i = fila.pop(); if (visto[i]) continue; visto[i] = 1;
          if (!claro(i)) continue;
          px[i * 4 + 3] = 0;
          const x = i % w, y = (i / w) | 0;
          if (x > 0) fila.push(i - 1); if (x < w - 1) fila.push(i + 1); if (y > 0) fila.push(i - w); if (y < h - 1) fila.push(i + w);
        }
        g.putImageData(dados, 0, 0);
        img.src = c.toDataURL("image/webp", 0.9); img.dataset.recortada = "1";
      } catch { /* se o navegador bloquear o canvas, fica a foto original */ }
    };
    img.complete && img.naturalWidth ? fazer() : img.addEventListener("load", fazer, { once: true });
  }

  const titulos = D.temporada.filter((t) => t.tipo === "titulo");
  const major = D.temporada.find((t) => t.tipo === "ao_vivo");
  const hltv = D.ranking.find((r) => r.fonte === "HLTV");
  const vrs = D.ranking.find((r) => r.fonte.startsWith("Valve"));

  /* ───── faixa ao vivo ───── */
  if (major) {
    $("#aovivo").innerHTML = `<span class="tag">Agora</span><strong>${esc(major.torneio)}</strong><span class="info">${esc(major.detalhe)}</span>`;
  }

  /* ───── letreiro: os resultados correndo, como o ticker de uma transmissão ───── */
  const itensLetreiro = D.temporada.filter((t) => t.tipo !== "outro").map((t) =>
    `<span class="${t.tipo}"><b>${esc(t.resultado)}</b> ${esc(t.torneio)}</span>`).join('<i>///</i>');
  $("#letreiro").innerHTML = `<div>${itensLetreiro}<i>///</i></div><div>${itensLetreiro}<i>///</i></div>`;

  /* ───── placar (os números contam ao entrar na tela) ───── */
  $("#placar").innerHTML = `
    <div class="revelar"><div class="num">#<span data-contar="${hltv.posicao}">${hltv.posicao}</span></div><div class="rot">Ranking mundial da HLTV</div><div class="obs">Desde ${dataBR(hltv.data)}</div></div>
    <div class="revelar"><div class="num ouro"><span data-contar="${titulos.length}">${titulos.length}</span><small>títulos</small></div><div class="rot">Em 28 dias</div><div class="obs">Thunderpick, Bucharest e BLAST Rivals</div></div>
    <div class="revelar"><div class="num"><span data-contar="${vrs.pontos}">${vrs.pontos}</span><small>pts</small></div><div class="rot">#${vrs.posicao} no ranking da Valve (VRS)</div><div class="obs">Atualizado em ${dataBR(vrs.data)}</div></div>`;

  /* ───── temporada ───── */
  $("#linha").innerHTML = D.temporada.map((t) => `
    <li class="${t.tipo} revelar">
      <time datetime="${t.data}">${t.tipo === "ao_vivo" ? "dez 2026" : dataCurta(t.data)}</time>
      <div><h3>${esc(t.torneio)}</h3><p>${esc(t.detalhe)}</p></div>
      <span class="resultado">${esc(t.resultado)}</span>
    </li>`).join("");

  /* ───── momentos 2025–2026: selos colecionáveis ─────
     Cada momento aceita "foto" (imagem oficial da FURIA). Sem foto, o selo traz a arte tipográfica. */
  const momentos = D.momentos || [];
  const anos = [...new Set(momentos.map((m) => m.ano))];
  const arteSelo = (m) => m.foto
    ? `<img src="${esc(url(m.foto))}" alt="" loading="lazy">`
    : `<span class="selo-placar">${esc(m.placar || m.ano)}</span>${m.placar ? `<span class="selo-ano">${m.ano}</span>` : ""}`;
  const carimbo = (m) => `
    <svg class="carimbo" viewBox="0 0 120 120" aria-hidden="true">
      <defs><path id="c${m.i}" d="M60 60 m-44 0 a44 44 0 1 1 88 0 a44 44 0 1 1 -88 0"/></defs>
      <circle cx="60" cy="60" r="56"/><circle cx="60" cy="60" r="34"/>
      <text><textPath href="#c${m.i}">${esc(m.local.toUpperCase().slice(0, 30))} ✦ FURIA ✦</textPath></text>
      <text x="60" y="66" text-anchor="middle" class="carimbo-data">${esc(m.quando)}</text>
    </svg>`;
  momentos.forEach((m, i) => { m.i = i; });
  function pintarMomentos(ano) {
    $("#lista-momentos").innerHTML = momentos.filter((m) => !ano || m.ano === ano).map((m) => `
      <li class="selo ${m.tipo}${m.foto ? " com-foto" : ""}" style="--giro:${((m.i * 37) % 9) - 4}deg">
        <button type="button" class="selo-botao" data-i="${m.i}" aria-label="${esc(m.quando)}: ${esc(m.titulo)}. Ver a história">
          <span class="selo-papel">
            <span class="selo-arte">${arteSelo(m)}</span>
            <span class="selo-legenda"><span class="quando">${esc(m.quando)}</span><span class="selo-titulo">${esc(m.titulo)}</span></span>
          </span>
          ${carimbo(m)}
        </button>
      </li>`).join("");
    document.dispatchEvent(new CustomEvent("furia:novos"));
  }
  if (momentos.length) {
    const filtro = $("#filtro-anos");
    filtro.innerHTML = [`<button type="button" aria-pressed="true" data-ano="">Todos</button>`]
      .concat(anos.map((a) => `<button type="button" aria-pressed="false" data-ano="${a}">${a}</button>`)).join("");
    filtro.addEventListener("click", (e) => {
      const b = e.target.closest("button"); if (!b) return;
      filtro.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      pintarMomentos(Number(b.dataset.ano) || 0);
    });
    pintarMomentos(0);

    const janela = $("#janela");
    $("#lista-momentos").addEventListener("click", (e) => {
      const b = e.target.closest(".selo-botao"); if (!b) return;
      const m = momentos[Number(b.dataset.i)];
      janela.className = `janela ${m.tipo}`;
      $("#janela-arte").innerHTML = arteSelo(m);
      $("#janela-quando").textContent = `${m.quando}, ${m.local}`;
      $("#janela-titulo").textContent = m.titulo;
      $("#janela-corpo").textContent = m.texto;
      $("#janela-link").href = m.fonte;
      janela.showModal ? janela.showModal() : janela.setAttribute("open", "");
    });
    const fechar = () => (janela.close ? janela.close() : janela.removeAttribute("open"));
    $("#janela-fechar").addEventListener("click", fechar);
    janela.addEventListener("click", (e) => { if (e.target === janela) fechar(); });
  }

  /* ───── elenco: cartas que viram ao passar o mouse e mostram a evolução 2025–2026 ───── */
  const BANDEIRA = { BR: "bandeira-br", LV: "bandeira-lv", KZ: "bandeira-kz" };
  const tecnico = D.staff[0];
  const cartas = D.elenco.map((j) => ({ ...j, tipo: j.funcao.startsWith("Capitão") ? "capitao" : "" }))
    .concat([{ ...tecnico, tipo: "tecnico", destaque: "Técnico da FURIA nos títulos de 2025 e 2026." }]);
  const grafico = (evo) => {
    if (!evo || !evo.length) return "";
    const max = Math.max(4, ...evo.map((e) => e.titulos || 0));
    const L = 260, A = 120, larg = 52, passo = L / evo.length;
    const barras = evo.map((e, i) => {
      const x = i * passo + (passo - larg) / 2, h = e.titulos ? (e.titulos / max) * (A - 26) : 0, y = A - 18 - h;
      const rot = e.titulos === null ? "–" : e.titulos;
      return `<g class="barra" style="--i:${i}">
        <rect x="${x}" y="${A - 18 - (A - 26)}" width="${larg}" height="${A - 26}" class="trilho"/>
        <rect x="${x}" y="${y}" width="${larg}" height="${h}" class="valor" style="--h:${h}px"/>
        <text x="${x + larg / 2}" y="${Math.min(y, A - 18) - 6}" class="num-barra">${rot}</text>
        <text x="${x + larg / 2}" y="${A - 2}" class="ano-barra">${e.ano}</text></g>`;
    }).join("");
    return `<svg class="grafico" viewBox="0 0 ${L} ${A}" role="img" aria-label="Títulos com a FURIA por ano: ${evo.map((e) => `${e.ano}, ${e.titulos ?? "não estava no time"}`).join("; ")}">${barras}</svg>`;
  };
  $("#jogadores").innerHTML = cartas.map((j) => `
    <article class="carta ${j.tipo}${j.foto ? " com-foto" : ""} revelar" aria-label="${esc(j.nick)}">
      <button type="button" class="carta-giro" aria-pressed="false" aria-label="${esc(j.nick)}, ${esc(j.funcao)}. Ver evolução">
        <span class="carta-frente">
          <span class="carta-bandeira ${BANDEIRA[j.bandeira] || ""}" title="${esc(j.pais)}"></span>
          <span class="carta-nick-fundo" aria-hidden="true">${esc(j.nick)}</span>
          <span class="carta-arte">${j.foto ? `<img src="${esc(url(j.foto))}" alt=""${j.recortar ? ' data-recortar="1"' : ""}>` : ""}</span>
          <span class="carta-base">
            <span class="carta-funcao">${esc(j.funcao)}</span>
            <span class="nick">${esc(j.nick)}</span>
            <span class="nome">${esc(j.nome)}, ${esc(j.pais)}</span>
          </span>
        </span>
        <span class="carta-verso">
          <span class="verso-topo"><span class="nick">${esc(j.nick)}</span><span class="carta-funcao">${esc(j.funcao)}</span></span>
          <span class="verso-rotulo">Títulos com a FURIA por ano</span>
          ${grafico(j.evolucao)}
          <span class="marcos">${(j.evolucao || []).map((e) => `<span><b>${e.ano}</b> ${esc(e.marco)}</span>`).join("")}</span>
          <span class="destaque">${esc(j.destaque)}</span>
        </span>
      </button>
    </article>`).join("");
  document.querySelectorAll('#jogadores img[data-recortar]').forEach(recortar);
  $("#jogadores").addEventListener("click", (e) => {
    const b = e.target.closest(".carta-giro"); if (!b) return;
    b.setAttribute("aria-pressed", String(b.getAttribute("aria-pressed") !== "true"));
  });

  /* ───── galeria com lupa ───── */
  const fotos = D.galeria || [];
  if (fotos.length) {
    $("#lista-galeria").innerHTML = fotos.map((f, i) => `
      <figure class="foto ${f.formato} revelar">
        <button type="button" data-i="${i}" aria-label="Ampliar: ${esc(f.legenda)}">
          <img src="${esc(url(f.foto))}" alt="${esc(f.legenda)}" loading="lazy">
        </button>
        <figcaption>${esc(f.legenda)}</figcaption>
      </figure>`).join("");
    const lupa = $("#lupa"); let atual = 0;
    const mostrar = (i) => {
      atual = (i + fotos.length) % fotos.length;
      $("#lupa-img").src = url(fotos[atual].foto); $("#lupa-img").alt = fotos[atual].legenda;
      $("#lupa-legenda").textContent = `${fotos[atual].legenda} (${atual + 1} de ${fotos.length})`;
    };
    $("#lista-galeria").addEventListener("click", (e) => {
      const b = e.target.closest("button[data-i]"); if (!b) return;
      mostrar(Number(b.dataset.i)); lupa.showModal ? lupa.showModal() : lupa.setAttribute("open", "");
    });
    $("#lupa-ant").addEventListener("click", () => mostrar(atual - 1));
    $("#lupa-prox").addEventListener("click", () => mostrar(atual + 1));
    $("#lupa-fechar").addEventListener("click", () => lupa.close());
    lupa.addEventListener("click", (e) => { if (e.target === lupa) lupa.close(); });
    lupa.addEventListener("keydown", (e) => { if (e.key === "ArrowLeft") mostrar(atual - 1); if (e.key === "ArrowRight") mostrar(atual + 1); });
  }
  $("#staff").innerHTML = "Comissão técnica: " + D.staff.map((s) => `<b>${esc(s.nick)}</b> (${esc(s.funcao.toLowerCase())})`).join(", ") + ".";

  /* ───── rodapé ───── */
  $("#atualizado").textContent = `Dados atualizados em ${dataBR(D.atualizado_em)}.`;
  $("#fontes").innerHTML = D.fontes.map((f) => `<li><a href="${esc(f.url)}" rel="noopener" target="_blank">${esc(f.titulo)}</a></li>`).join("");

  /* ───────────── chat da Pantera ─────────────
     Responde por intenção sobre os dados da página. Se window.FANPULSE_API estiver definido,
     usa o backend FastAPI (agente com LLM) e cai para o modo local se ele falhar. */
  const norm = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  const tem = (t, ...p) => p.some((x) => t.includes(x));

  function responder(pergunta) {
    const t = norm(pergunta);
    const jog = D.elenco.find((j) => t.split(/[^a-z0-9]+/).includes(norm(j.nick)) || t.includes(norm(j.nome.split(" ")[0])));
    if (jog && tem(t, "aposent", "2027") && norm(jog.nick) === "fallen") return fallen();
    if (jog) return `${jog.nick} (${jog.nome}) joga como ${jog.funcao} na FURIA. País: ${jog.pais}.\n${jog.destaque}\n${jog.historia}` + (jog.evolucao ? "\n\nEvolução:\n" + jog.evolucao.map((e) => `• ${e.ano}: ${e.marco}`).join("\n") : "");
    if (tem(t, "aposent", "2027")) return fallen();
    if (tem(t, "mvp")) {
      const mvps = D.temporada.filter((x) => /MVP/.test(x.detalhe)).map((x) => `• ${x.torneio}: ${x.detalhe.match(/MVP: ([^.]+)/)[1]}`);
      return "MVPs da FURIA na temporada:\n" + mvps.join("\n");
    }
    if (tem(t, "elenco", "jogadores", "quem joga", "lineup", "line", "titulares", "time atual")) {
      return "Elenco titular:\n" + D.elenco.map((j) => `• ${j.nick}: ${j.funcao} (${j.pais})`).join("\n") + "\n\nTécnico: " + D.staff[0].nick + ".";
    }
    if (tem(t, "tecnico", "coach", "treinador", "comissao", "staff")) {
      return "Comissão técnica:\n" + D.staff.map((s) => `• ${s.nick} (${s.nome}): ${s.funcao}`).join("\n");
    }
    if (tem(t, "ranking", "posicao", "numero 1", "top 1", "melhor do mundo", "hltv", "vrs")) {
      return D.ranking.map((r) => `• ${r.fonte}: #${r.posicao} (${r.pontos} pontos, ${dataBR(r.data)}). ${r.nota}`).join("\n");
    }
    if (tem(t, "major", "singapura", "singapore", "agora", "proximo", "quando", "joga", "hoje", "playoff")) {
      return `${major.torneio}: ${major.detalhe}`;
    }
    if (tem(t, "2025", "momento", "historia da furia", "trajetoria", "fissure", "chengdu", "virada", "ultimos anos")) {
      return "Momentos marcantes de 2025 e 2026:\n" + momentos.map((m) => `• ${m.quando}: ${m.titulo}${m.placar ? ` (${m.placar})` : ""}`).join("\n");
    }
    if (tem(t, "titulo", "taca", "trofeu", "campea", "conquista", "ganhou", "venceu")) {
      return `Títulos de 2026 (${titulos.length}):\n` + titulos.map((x) => `• ${x.torneio} (${dataBR(x.data)}): ${x.detalhe}`).join("\n");
    }
    if (tem(t, "vice", "final", "perdeu", "cologne", "colonia", "krakow")) {
      return "Finais perdidas em 2026:\n" + D.temporada.filter((x) => x.tipo === "vice").map((x) => `• ${x.torneio}: ${x.detalhe}`).join("\n");
    }
    if (tem(t, "resultado", "temporada", "campanha", "2026")) {
      return "Temporada 2026:\n" + D.temporada.map((x) => `• ${x.torneio}: ${x.resultado}`).join("\n");
    }
    if (tem(t, "oi", "ola", "eae", "salve", "bom dia", "boa tarde", "boa noite")) return saudacao();
    return "Ainda não sei responder isso. Pergunte sobre o elenco, um jogador, os títulos de 2026, os momentos de 2025 e 2026, o ranking ou o Major de Singapura.";
  }
  const fallen = () => `${D.elenco[0].destaque} ${D.elenco[0].historia}`;
  const saudacao = () => "Fala, torcedor! Sou o chat da Pantera. Posso contar sobre o elenco, cada jogador, os títulos de 2026, o ranking e o Major de Singapura.";

  const caixa = $("#mensagens");
  function balao(texto, quem) {
    const div = document.createElement("div");
    div.className = `msg ${quem}`;
    div.textContent = texto;
    caixa.appendChild(div);
    caixa.scrollTop = caixa.scrollHeight;
    return div;
  }

  async function perguntar(texto) {
    balao(texto, "voce");
    const espera = balao("", "bot digitando");
    espera.innerHTML = '<span></span><span></span><span></span><b class="sr">Digitando</b>';
    let resposta = null;
    if (window.FANPULSE_API) {
      try {
        const r = await fetch(window.FANPULSE_API.replace(/\/$/, "") + "/chat", {
          method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ message: texto }),
        });
        if (r.ok) resposta = (await r.json()).reply;
      } catch { /* sem backend: usa o modo local */ }
    }
    await new Promise((ok) => setTimeout(ok, 650));
    espera.className = "msg bot";
    espera.textContent = resposta || responder(texto);
    caixa.scrollTop = caixa.scrollHeight;
  }

  const SUGESTOES = ["Quem joga na FURIA?", "Quais títulos em 2026?", "Como está no Major?", "O FalleN vai se aposentar?", "O que aconteceu em 2025?"];
  $("#sugestoes").innerHTML = SUGESTOES.map((s) => `<button type="button">${esc(s)}</button>`).join("");
  $("#sugestoes").addEventListener("click", (e) => { if (e.target.tagName === "BUTTON") perguntar(e.target.textContent); });
  $("#form-chat").addEventListener("submit", (e) => {
    e.preventDefault();
    const campo = $("#pergunta");
    const texto = campo.value.trim();
    if (!texto) { campo.focus(); return; }
    campo.value = "";
    perguntar(texto);
  });
  balao(saudacao(), "bot");

  if (typeof module !== "undefined") module.exports = { responder };
  window.__responder = responder;
})();
