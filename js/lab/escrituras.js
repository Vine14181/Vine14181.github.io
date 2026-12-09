/* =========================================================================
   lab/escrituras.js: réplica do Estudo das Escrituras (HTML, CSS e JS puro).

   Layout, cores e textos do index.html do app: cartão de vidro sobre fundo
   azul-marinho, título dourado, placar, caixa da pergunta com borda amarela
   e os três botões (voz, gerar e analisar). O formato da correção é o que o
   prompt do app exige ("✅ Correto!", "🟡 Parcialmente correto (X%)" ou
   "❌ Incorreto"). Aqui as perguntas e correções são gravadas: sem chave de
   API e sem internet. A tela de chaves aparece, mas não aceita chave nenhuma.
   ========================================================================= */
(function () {
  "use strict";
  const A = (window.LabApps = window.LabApps || {});
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  // As perguntas 1 a 3 são exemplos que estão no próprio prompt do app.
  const PERGUNTAS = [
    { p: "Quem escreveu o **Livro de Mórmon**?", certo: /profeta|m[oó]rmon|n[eé]fi|mor[oô]ni/i, parcial: /joseph|smith/i, pct: 50,
      falada: "Foi o Joseph Smith",
      ok: "Profetas antigos do continente americano escreveram os registros, e o profeta **Mórmon** os reuniu. Joseph Smith fez a tradução.",
      meio: "Joseph Smith **traduziu** o livro. Quem escreveu foram profetas antigos, e Mórmon reuniu os registros." },
    { p: "Quantos **artigos de fé** existem?", certo: /\b13\b|treze/i, parcial: /\b1[0-9]\b|doze|catorze|quatorze/i, pct: 30,
      falada: "Treze", ok: "São **13** artigos de fé.", meio: "Chegou perto, mas são **13**." },
    { p: "O que fazemos no **templo**?", certo: /ordenan|conv[eê]nio|selament|batism|investidura/i, parcial: /ora|adora|aprend|paz|deus/i, pct: 60,
      falada: "A gente vai para orar e aprender",
      ok: "No templo fazemos **ordenanças sagradas**, como batismos pelos antepassados, investiduras e selamentos, e fazemos convênios com Deus.",
      meio: "No templo também se ora e se aprende. O centro são as **ordenanças sagradas** e os convênios com Deus." },
    { p: "O que é a **oração**?", certo: /(fala|convers|comunic)\w*.{0,30}(deus|pai)|(deus|pai).{0,30}(fala|convers)/i, parcial: /reza|ped|agradec/i, pct: 60,
      falada: "É conversar com o Pai Celestial",
      ok: "Oração é **conversar com o Pai Celestial**, em nome de Jesus Cristo, para agradecer e pedir.",
      meio: "Agradecer e pedir fazem parte. A oração é uma **conversa com o Pai Celestial**, em nome de Jesus Cristo." },
  ];
  // Mesmo tratamento do app: escapa primeiro, formata depois (formatarMarkdown).
  const md = (t) => esc(t).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/\*(.+?)\*/g, "<i>$1</i>").replace(/\n/g, "<br>");

  A.escrituras = function montar(raiz) {
    const st = { tela: "quiz", i: -1, perguntas: 0, acertos: 0, ocupado: false, ouvindo: false, correcoes: 0 };
    const timers = new Set();
    const depois = (fn, ms) => { const t = setTimeout(() => { timers.delete(t); fn(); }, ms); timers.add(t); return t; };
    const bastidores = raiz.closest(".vitrine-demo") && raiz.closest(".vitrine-demo").querySelector("figcaption");
    const contar = (txt) => { if (bastidores) bastidores.innerHTML = "<strong>Bastidores.</strong> " + esc(txt); };

    raiz.classList.add("esx");
    raiz.innerHTML = `<div class="es-app"><div class="es-container">
      <div class="es-header"><h1>📖 Estudo das Escrituras</h1><p>Teste seu conhecimento do evangelho restaurado</p></div>
      <div id="es-corpo"></div>
      <div class="es-rodape">Quiz de estudo das escrituras · IA (Gemini + Groq)</div></div></div>`;
    const corpo = raiz.querySelector("#es-corpo");

    function quiz() {
      corpo.innerHTML = `<div class="es-placar"><div class="es-pi">Perguntas: <span id="es-np">${st.perguntas}</span></div><div class="es-pi">Acertos: <span id="es-na">${st.acertos}</span></div></div>
        <button type="button" class="es-sec" data-es="reiniciar">🔄 Reiniciar</button>
        <button type="button" class="es-sec" data-es="chaves">⚙️ Chaves</button>
        <div id="es-pergunta" class="es-pergunta">${st.i < 0 ? "Clique em <b>Gerar Pergunta</b> para começar..." : md(PERGUNTAS[st.i].p)}</div>
        <label class="es-sr" for="es-resposta">Sua resposta</label>
        <textarea id="es-resposta" placeholder="Digite sua resposta aqui ou use o microfone..." maxlength="300"></textarea>
        <div class="es-botoes">
          <button type="button" class="es-btn es-voz" data-es="voz">🎤 Responder por Voz</button>
          <button type="button" class="es-btn es-gerar" data-es="gerar">✨ Gerar Pergunta</button>
          <button type="button" class="es-btn es-analisar" data-es="analisar">✅ Analisar Resposta</button></div>
        <div id="es-feedback" class="es-feedback" hidden></div>`;
    }
    function chaves() {
      corpo.innerHTML = `<div class="es-config"><h2>Configuração inicial</h2>
        <p>Este quiz usa inteligência artificial para gerar as perguntas e corrigir as respostas. Para funcionar, cole sua própria chave de API. Ela fica salva apenas no seu navegador e é enviada somente para as APIs oficiais do provedor.</p>
        <label>Chave do Google Gemini (obrigatória)</label><input disabled placeholder="Na demonstração não precisa de chave">
        <label>Chave da Groq (opcional, usada como backup)</label><input disabled placeholder="Na demonstração não precisa de chave">
        <button type="button" class="es-btn es-salvar" data-es="voltar">💾 Salvar e começar</button>
        <small>No app, a chave gratuita do Gemini é gerada no Google AI Studio e a da Groq no console da Groq. Aqui nenhum campo aceita texto: chave de verdade não se cola em demonstração.</small></div>`;
    }
    const $ = (s) => corpo.querySelector(s);
    const ocupar = (sim) => { st.ocupado = sim; corpo.querySelectorAll(".es-btn").forEach((b) => { b.disabled = sim && !b.classList.contains("es-voz-ativa"); }); };

    function gerar() {
      if (st.ocupado) return;
      ocupar(true);
      const caixa = $("#es-pergunta"), btn = corpo.querySelector('[data-es="gerar"]');
      btn.textContent = "⏳ Gerando...";
      caixa.classList.add("carregando"); caixa.textContent = "Pensando em uma pergunta...";
      $("#es-feedback").hidden = true; $("#es-resposta").value = "";
      contar("A pergunta foi pedida ao Gemini, que recebe as últimas perguntas para não repetir.");
      depois(() => {
        if (!corpo.isConnected || !$("#es-pergunta")) return;
        st.i = (st.i + 1) % PERGUNTAS.length;
        st.perguntas++;
        caixa.classList.remove("carregando"); caixa.innerHTML = md(PERGUNTAS[st.i].p);
        $("#es-np").textContent = st.perguntas;
        btn.textContent = "✨ Gerar Pergunta"; ocupar(false);
        $("#es-resposta").focus();
      }, 1100);
    }
    function analisar() {
      if (st.ocupado) return;
      const r = $("#es-resposta").value.trim();
      if (st.i < 0) { $("#es-feedback").hidden = false; $("#es-feedback").textContent = "Gere uma pergunta primeiro."; return; }
      if (!r) { $("#es-resposta").focus(); return; }
      ocupar(true);
      const q = PERGUNTAS[st.i], fb = $("#es-feedback"), btn = corpo.querySelector('[data-es="analisar"]');
      btn.textContent = "⏳ Analisando...";
      fb.hidden = false; fb.innerHTML = "<b>Analisando sua resposta...</b>";
      st.correcoes++;
      const groq = st.correcoes === 3; // a 3ª correção simula o Gemini sem cota
      contar(groq ? "O Gemini respondeu \"sem cota\". A Groq assumiu a correção, e a pessoa nem percebe a troca."
                  : "A resposta foi corrigida pelo Gemini, no formato que o prompt exige.");
      depois(() => {
        if (!corpo.isConnected || !$("#es-feedback")) return;
        let txt;
        if (q.certo.test(r)) { txt = "✅ **Correto!** " + q.ok; st.acertos++; }
        else if (q.parcial.test(r)) txt = `🟡 **Parcialmente correto (${q.pct}%)** ${q.meio}`;
        else txt = "❌ **Incorreto** " + q.ok;
        fb.innerHTML = md(txt);
        $("#es-na").textContent = st.acertos;
        btn.textContent = "✅ Analisar Resposta"; ocupar(false);
        if (window.Conquistas) window.Conquistas.ganhar("lab-escrituras");
      }, groq ? 1900 : 1200);
    }
    function voz() {
      const b = corpo.querySelector('[data-es="voz"]');
      if (st.ouvindo) return;
      if (st.i < 0) { gerar(); return; }
      st.ouvindo = true;
      b.classList.add("gravando", "es-voz-ativa"); b.textContent = "⏹ Parar (Ouvindo...)";
      contar("No app, o microfone usa a Web Speech API do navegador. Aqui a fala é simulada.");
      const frase = PERGUNTAS[st.i].falada, campo = $("#es-resposta");
      campo.value = "";
      let k = 0;
      (function digita() {
        if (!corpo.isConnected || !$("#es-resposta")) return;
        if (k <= frase.length) { campo.value = frase.slice(0, k++); depois(digita, 55); return; }
        st.ouvindo = false;
        b.classList.remove("gravando", "es-voz-ativa"); b.textContent = "🎤 Responder por Voz";
      })();
    }

    function clique(e) {
      const b = e.target.closest("[data-es]");
      if (!b || !raiz.contains(b) || b.disabled) return;
      const a = b.dataset.es;
      if (a === "gerar") gerar();
      else if (a === "analisar") analisar();
      else if (a === "voz") voz();
      else if (a === "chaves") { st.tela = "chaves"; chaves(); }
      else if (a === "voltar") { st.tela = "quiz"; quiz(); }
      else if (a === "reiniciar") { st.i = -1; st.perguntas = 0; st.acertos = 0; st.correcoes = 0; quiz(); contar("Placar zerado. No app ele fica salvo no navegador."); }
    }
    raiz.addEventListener("click", clique);
    quiz();

    return function desmontar() {
      timers.forEach(clearTimeout); timers.clear();
      raiz.removeEventListener("click", clique);
      raiz.classList.remove("esx");
      raiz.innerHTML = "";
      if (bastidores) bastidores.innerHTML = "<strong>Bastidores.</strong> Quem corrigiu aparece aqui.";
    };
  };
})();
