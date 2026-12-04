/* FURIA Fan Hub: renderiza a página e responde no chat a partir de window.FURIA. */
(() => {
  const D = window.FURIA;
  const $ = (sel) => document.querySelector(sel);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
  const dataCurta = (iso) => { const [a, m, d] = iso.split("-"); return `${Number(d)} ${MESES[m - 1]} ${a}`; };
  const dataBR = (iso) => iso.split("-").reverse().join("/");

  const titulos = D.temporada.filter((t) => t.tipo === "titulo");
  const major = D.temporada.find((t) => t.tipo === "ao_vivo");
  const hltv = D.ranking.find((r) => r.fonte === "HLTV");
  const vrs = D.ranking.find((r) => r.fonte.startsWith("Valve"));

  /* ───── faixa ao vivo ───── */
  if (major) {
    $("#aovivo").innerHTML = `<span class="tag">Agora</span><strong>${esc(major.torneio)}</strong><span class="info">${esc(major.detalhe)}</span>`;
  }

  /* ───── placar ───── */
  $("#placar").innerHTML = `
    <div><div class="num">#${hltv.posicao}</div><div class="rot">Ranking mundial da HLTV</div><div class="obs">Desde ${dataBR(hltv.data)}</div></div>
    <div><div class="num ouro">${titulos.length}<small>títulos</small></div><div class="rot">Em 28 dias</div><div class="obs">Thunderpick, Bucharest e BLAST Rivals</div></div>
    <div><div class="num">#${vrs.posicao}</div><div class="rot">Ranking da Valve (VRS)</div><div class="obs">${vrs.pontos} pontos em ${dataBR(vrs.data)}</div></div>`;

  /* ───── temporada ───── */
  $("#linha").innerHTML = D.temporada.map((t) => `
    <li class="${t.tipo}">
      <time datetime="${t.data}">${t.tipo === "ao_vivo" ? "dez 2026" : dataCurta(t.data)}</time>
      <div><h3>${esc(t.torneio)}</h3><p>${esc(t.detalhe)}</p></div>
      <span class="resultado">${esc(t.resultado)}</span>
    </li>`).join("");

  /* ───── momentos (2023–2026) ─────
     Cada momento aceita "foto": caminho de uma imagem oficial da FURIA. Sem foto, o cartão é tipográfico. */
  const momentos = D.momentos || [];
  const anos = [...new Set(momentos.map((m) => m.ano))];
  function pintarMomentos(ano) {
    $("#lista-momentos").innerHTML = momentos.filter((m) => !ano || m.ano === ano).map((m) => `
      <li class="momento${m.foto ? " com-foto" : ""}">
        <figure class="momento-imagem">
          ${m.foto ? `<img src="${esc(m.foto)}" alt="${esc(m.titulo)}" loading="lazy">` : `<span class="momento-marca" aria-hidden="true">${esc(m.placar || m.ano)}</span>`}
        </figure>
        <div class="momento-texto">
          <p class="quando">${esc(m.quando)}</p>
          <h3>${esc(m.titulo)}</h3>
          <p>${esc(m.texto)}</p>
          <a href="${esc(m.fonte)}" target="_blank" rel="noopener">Ler a notícia</a>
        </div>
      </li>`).join("");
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
  }

  /* ───── elenco ───── */
  $("#jogadores").innerHTML = D.elenco.map((j) => `
    <article class="jogador${j.funcao.startsWith("Capitão") ? " capitao" : ""}${j.foto ? " com-foto" : ""}" aria-label="${esc(j.nick)}">
      ${j.foto ? `<img class="foto" src="${esc(j.foto)}" alt="${esc(j.nick)}" loading="lazy">` : ""}
      <h3 class="nick">${esc(j.nick)}</h3>
      <p class="nome">${esc(j.nome)}</p>
      <dl><dt>Função</dt><dd>${esc(j.funcao)}</dd><dt>País</dt><dd>${esc(j.pais)}</dd></dl>
      <p class="destaque">${esc(j.destaque)}</p>
    </article>`).join("");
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
    if (jog) return `${jog.nick} (${jog.nome}) joga como ${jog.funcao} na FURIA. País: ${jog.pais}.\n${jog.destaque}\n${jog.historia}`;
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
    if (tem(t, "2023", "2024", "2025", "momento", "historia da furia", "trajetoria", "fissure", "chengdu", "virada", "ultimos anos")) {
      return "Momentos marcantes de 2023 a 2026:\n" + momentos.map((m) => `• ${m.quando}: ${m.titulo}${m.placar ? ` (${m.placar})` : ""}`).join("\n");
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
    return "Ainda não sei responder isso. Pergunte sobre o elenco, um jogador, os títulos de 2026, os momentos desde 2023, o ranking ou o Major de Singapura.";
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
    const espera = balao("digitando…", "bot digitando");
    let resposta = null;
    if (window.FANPULSE_API) {
      try {
        const r = await fetch(window.FANPULSE_API.replace(/\/$/, "") + "/chat", {
          method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ message: texto }),
        });
        if (r.ok) resposta = (await r.json()).reply;
      } catch { /* sem backend: usa o modo local */ }
    }
    await new Promise((ok) => setTimeout(ok, 350));
    espera.className = "msg bot";
    espera.textContent = resposta || responder(texto);
    caixa.scrollTop = caixa.scrollHeight;
  }

  const SUGESTOES = ["Quem joga na FURIA?", "Quais títulos em 2026?", "Como está no Major?", "O FalleN vai se aposentar?", "Quem foi MVP?"];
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
