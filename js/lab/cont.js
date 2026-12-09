/* =========================================================================
   lab/cont.js: réplica do Cont (React Native + Expo), o desafio de saúde.

   Visual do src/theme (tema escuro, uma cor por frente: dieta laranja,
   treino verde, água azul) e telas Início, Refeições, Treino e Água.
   A pontuação é o logic/pontuacao.ts portado: +1 por frente fechada, -1 se
   estourar as calorias, dieta só vale com refeição registrada.
   Tudo inventado: nomes do grupo, academia (sem coordenada nenhuma) e a
   "análise" da foto. O relógio anda acelerado: 1 segundo aqui = 1 minuto.
   ========================================================================= */
(function () {
  "use strict";
  const A = (window.LabApps = window.LabApps || {});
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  const COR = { dieta: "#FF8A3D", treino: "#3DDC84", agua: "#38BDF8", perigo: "#FF4D4D", sucesso: "#3DDC84" };
  const MENSAGEM_ESTOUROU = "HOJE -1 PONTO AMANHA SERA MELHOR";
  const META = { calorias: 2000, treinoMin: 40, aguaMl: 2500 };
  const GRUPO = [ // ponto já feito hoje pelos outros, só para o ranking
    { id: "eu", nome: "Marina", cor: "#7C5CFF" }, { id: "o", nome: "Otávio", cor: "#FF5C8A", pontos: 2 },
    { id: "j", nome: "Júlia", cor: "#38BDF8", pontos: 1 }, { id: "c", nome: "Caio", cor: "#FFB020", pontos: -1 },
  ];
  const PRATOS = [
    { emoji: "🍛", nome: "Prato feito", cal: 640, p: 38, c: 72, g: 18, conf: "alta",
      viu: ["Arroz branco (cerca de 4 colheres)", "Feijão carioca (1 concha)", "Peito de frango grelhado (1 filé médio)", "Salada de alface e tomate"],
      supos: ["Óleo de cozinha no arroz e no feijão (1 colher de chá)", "Frango sem pele"] },
    { emoji: "🥗", nome: "Salada com frango", cal: 380, p: 34, c: 18, g: 17, conf: "média",
      viu: ["Folhas verdes", "Frango desfiado", "Tomate-cereja", "Croutons"], supos: ["Molho de iogurte (2 colheres)"] },
    { emoji: "🍔", nome: "Hambúrguer com batata", cal: 1150, p: 41, c: 104, g: 61, conf: "alta",
      viu: ["Pão de hambúrguer", "Hambúrguer bovino (cerca de 150 g)", "Queijo", "Batata frita (porção média)"],
      supos: ["Maionese no pão", "Batata frita em óleo"] },
  ];

  const ICO = {
    home: '<path d="M3 11.5 12 4l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" fill="currentColor"/>',
    restaurant: '<path d="M7 3v8M5 3v5a2 2 0 0 0 4 0V3M7 11v10M17 3c-2 1-3 4-3 7h3v11" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"/>',
    barbell: '<path d="M2 12h20M6 8v8M9 6v12M15 6v12M18 8v8" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" fill="none"/>',
    water: '<path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z" fill="currentColor"/>',
    settings: '<circle cx="12" cy="12" r="3" stroke="currentColor" stroke-width="2" fill="none"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    camera: '<path d="M4 8h3l2-3h6l2 3h3v11H4z" stroke="currentColor" stroke-width="2" stroke-linejoin="round" fill="none"/><circle cx="12" cy="13" r="3.5" stroke="currentColor" stroke-width="2" fill="none"/>',
    location: '<path d="M12 22s7-6.2 7-12a7 7 0 0 0-14 0c0 5.8 7 12 7 12z" fill="currentColor"/><circle cx="12" cy="10" r="2.5" fill="#141922"/>',
    walk: '<circle cx="13" cy="4" r="2" fill="currentColor"/><path d="m9 21 2-7 3 3v5M10 8l-3 4M10 8l4 1 2 4M11 14l-1-6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"/>',
  };
  const ic = (n, t) => `<svg viewBox="0 0 24 24" width="${t || 22}" height="${t || 22}" aria-hidden="true">${ICO[n]}</svg>`;
  const hora = (d) => `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  const litros = (ml) => ml >= 1000 ? (ml / 1000).toLocaleString("pt-BR", { maximumFractionDigits: 1 }) + " L" : ml + " ml";
  const mmss = (s) => `${String(Math.floor(s / 3600)).padStart(2, "0")}:${String(Math.floor(s / 60) % 60).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;

  function anel(progresso, cor, tam, miolo) {
    const r = (tam - 18) / 2, c = 2 * Math.PI * r, p = Math.max(0, Math.min(1, progresso));
    return `<div class="ct-anel" style="width:${tam}px;height:${tam}px"><svg width="${tam}" height="${tam}" viewBox="0 0 ${tam} ${tam}" aria-hidden="true">
      <circle cx="${tam / 2}" cy="${tam / 2}" r="${r}" class="ct-anel-fundo" stroke-width="14" fill="none"/>
      <circle cx="${tam / 2}" cy="${tam / 2}" r="${r}" stroke="${cor}" stroke-width="14" fill="none" stroke-linecap="round"
        stroke-dasharray="${(c * p).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 ${tam / 2} ${tam / 2})" class="ct-anel-arco"/></svg>
      <div class="ct-anel-miolo">${miolo}</div></div>`;
  }
  const barra = (p, cor) => `<div class="ct-trilha"><div class="ct-preenche" style="width:${(Math.max(0, Math.min(1, p)) * 100).toFixed(1)}%;background:${cor}"></div></div>`;
  const rotulo = (txt, cor, solido) => `<span class="ct-rotulo${solido ? " solido" : ""}" style="--c:${cor}">${esc(txt)}</span>`;

  /* =====================================================================
     MONTAGEM
     ===================================================================== */
  A.cont = function montar(raiz) {
    const agora = new Date();
    // Horários relativos à visita: café há 5 h, almoço há 1h20 (e não "12:20" no futuro de quem chega cedo).
    const antes = (min) => new Date(agora.getTime() - min * 60000);
    const st = {
      aba: "Inicio", sub: null, analise: null, prato: null,
      refeicoes: [{ quando: antes(300), prato: { emoji: "🥣", nome: "Café da manhã", cal: 420, p: 18, c: 61, g: 11, conf: "alta" } },
                  { quando: antes(80), prato: { emoji: "🍛", nome: "Prato feito", cal: 640, p: 38, c: 72, g: 18, conf: "alta" } }],
      aguas: [{ quando: antes(270), ml: 500, emoji: "🥤" }, { quando: antes(150), ml: 600, emoji: "🧴" }],
      treinoMin: 0, ativo: null, modalidade: "academia", explodiu: false,
      garrafas: [{ emoji: "🧴", nome: "Garrafa da academia", ml: 600 }, { emoji: "🥤", nome: "Copo grande", ml: 500 }],
    };
    const timers = new Set();
    let tique = null;
    const depois = (fn, ms) => { const t = setTimeout(() => { timers.delete(t); fn(); }, ms); timers.add(t); };

    // logic/pontuacao.ts: resumirDia()
    function resumo() {
      const cal = st.refeicoes.reduce((a, r) => a + r.prato.cal, 0);
      const agua = st.aguas.reduce((a, r) => a + r.ml, 0);
      const min = st.treinoMin + (st.ativo ? Math.floor(st.ativo.seg / 60) : 0);
      const estourou = cal > META.calorias, dietaOk = !estourou && st.refeicoes.length > 0;
      const treinoOk = min >= META.treinoMin, aguaOk = agua >= META.aguaMl;
      return { cal, agua, min, estourou, dietaOk, treinoOk, aguaOk,
        pontos: (estourou ? -1 : dietaOk ? 1 : 0) + (treinoOk ? 1 : 0) + (aguaOk ? 1 : 0) };
    }

    raiz.classList.add("ctx");
    raiz.innerHTML = `<div class="ct-app"><div class="ct-tela" id="ct-tela"></div>
      <nav class="ct-abas" aria-label="Abas do Cont">${[["Inicio", "Início", "home", COR.agua], ["Refeicoes", "Refeições", "restaurant", COR.dieta],
        ["Treino", "Treino", "barbell", COR.treino], ["Agua", "Água", "water", COR.agua]]
        .map(([id, nm, i, c]) => `<button type="button" data-ct="aba" data-aba="${id}" style="--ativa:${c}">${ic(i, 24)}<span>${nm}</span></button>`).join("")}</nav></div>`;
    const tela = raiz.querySelector("#ct-tela");

    function inicio() {
      const r = resumo();
      const rank = GRUPO.map((p) => ({ ...p, pontos: p.id === "eu" ? r.pontos : p.pontos }))
        .sort((a, b) => b.pontos - a.pontos);
      const h = agora.getHours(), saud = h < 12 ? "Bom dia" : h < 18 ? "Boa tarde" : "Boa noite";
      const frente = (icone, cor, titulo, valor, p, ok, estourou) => `<div class="ct-cartao ct-destaque" style="--d:${cor}">
        <div class="ct-linha-frente">${ic(icone, 20).replace("<svg", `<svg style="color:${cor}"`)}<span class="ct-t-frente">${titulo}</span>
          ${estourou ? rotulo("Estourou", COR.perigo) : ok ? rotulo("Fechou", COR.sucesso) : ""}</div>
        <p class="ct-v-frente">${valor}</p>${barra(p, cor)}</div>`;
      return `<div class="ct-rola"><div class="ct-cab"><div><p class="ct-saud">${saud},</p><p class="ct-nome">Marina</p></div>
          <button type="button" class="ct-sup" data-ct="suporte" aria-label="Abrir suporte">${ic("settings", 22)}</button></div>
        ${r.estourou ? `<div class="ct-estouro" role="alert">${MENSAGEM_ESTOUROU}</div>` : ""}
        <div class="ct-cartao"><div class="ct-linha"><span class="ct-sub">Pontos de hoje</span>
          <span class="ct-pontos" style="color:${r.pontos < 0 ? COR.perigo : COR.sucesso}">${r.pontos > 0 ? "+" + r.pontos : r.pontos}</span></div>
          <p class="ct-ajuda">Cada frente fechada vale 1 ponto. Estourar a dieta vale -1.</p></div>
        ${frente("restaurant", COR.dieta, "Dieta", `${r.cal.toLocaleString("pt-BR")} de ${META.calorias.toLocaleString("pt-BR")} kcal`, r.cal / META.calorias, r.dietaOk, r.estourou)}
        ${frente("barbell", COR.treino, "Treino", `${r.min} de ${META.treinoMin} min`, r.min / META.treinoMin, r.treinoOk)}
        ${frente("water", COR.agua, "Água", `${litros(r.agua)} de ${litros(META.aguaMl)}`, r.agua / META.aguaMl, r.aguaOk)}
        <div class="ct-cartao"><span class="ct-sub">Como está o grupo hoje</span>${rank.map((p, i) =>
          `<div class="ct-rank"><span class="ct-pos">${i + 1}º</span><span class="ct-bola" style="background:${p.cor}"></span>
           <span class="ct-rnome">${esc(p.nome)}${p.id === "eu" ? " (você)" : ""}</span><span class="ct-rpts" style="color:${p.pontos < 0 ? COR.perigo : "inherit"}">${p.pontos > 0 ? "+" + p.pontos : p.pontos}</span></div>`).join("")}</div>
        <button type="button" class="ct-botao ct-contorno" data-ct="historico">Ver histórico completo</button></div>`;
    }

    function refeicoes() {
      if (st.sub === "nova") return novaRefeicao();
      const r = resumo();
      return `<div class="ct-rola"><p class="ct-titulo">Refeições</p>
        <div class="ct-cartao ct-destaque" style="--d:${COR.dieta}"><div class="ct-linha"><span class="ct-sub">Hoje</span><b class="ct-kcal" style="color:${r.estourou ? COR.perigo : COR.dieta}">${r.cal.toLocaleString("pt-BR")} kcal</b></div>
          ${barra(r.cal / META.calorias, r.estourou ? COR.perigo : COR.dieta)}<p class="ct-ajuda">Limite do dia: ${META.calorias.toLocaleString("pt-BR")} kcal.</p></div>
        <button type="button" class="ct-botao" style="--b:${COR.dieta}" data-ct="nova">${ic("camera", 20)}Fotografar refeição</button>
        ${st.refeicoes.slice().reverse().map((m) => `<div class="ct-cartao ct-ref"><span class="ct-foto" aria-hidden="true">${m.prato.emoji}</span>
          <div class="ct-ref-txt"><b>${esc(m.prato.nome)}</b><span>${hora(m.quando)} · ${m.prato.cal} kcal</span>
          <span class="ct-macros">Proteína ${m.prato.p} g · Carbo ${m.prato.c} g · Gordura ${m.prato.g} g</span></div>${rotulo("Confiança " + m.prato.conf, COR.agua)}</div>`).join("")}</div>`;
    }

    function novaRefeicao() {
      const a = st.analise;
      if (!st.prato) return `<div class="ct-rola"><button type="button" class="ct-voltar" data-ct="voltar">‹ Refeições</button>
        <p class="ct-titulo">Nova refeição</p><p class="ct-ajuda ct-mb">Escolha uma foto de exemplo. No app, a câmera abre e a foto vai para o Gemini.</p>
        <div class="ct-pratos">${PRATOS.map((p, i) => `<button type="button" class="ct-prato" data-ct="prato" data-i="${i}"><span>${p.emoji}</span>${esc(p.nome)}</button>`).join("")}</div>
        <input class="ct-input" placeholder="Opcional: algo que ajude (ex: arroz integral, sem óleo)" aria-label="Dica para a análise" maxlength="80">
        <div class="ct-dupla"><span class="ct-botao ct-fantasma">${ic("camera", 20)}Tirar foto</span><span class="ct-botao ct-fantasma">Escolher da galeria</span></div></div>`;
      if (!a) return `<div class="ct-rola"><div class="ct-analisando"><span class="ct-foto ct-foto-g">${st.prato.emoji}</span>
        <div class="ct-gira" aria-hidden="true"></div><p class="ct-sub">Analisando o prato…</p><p class="ct-ajuda">Identificando os alimentos e estimando as porções.</p></div></div>`;
      const campo = (rot, v) => `<label class="ct-campo"><span>${rot}</span><input class="ct-input" value="${esc(v)}" readonly></label>`;
      return `<div class="ct-rola"><div class="ct-linha"><span class="ct-foto ct-foto-m">${a.emoji}</span>${rotulo("Confiança " + a.conf, COR.agua)}</div>
        <div class="ct-cartao">${campo("Descrição", a.nome)}<div class="ct-grade2">${campo("Calorias (kcal)", a.cal)}${campo("Proteína (g)", a.p)}${campo("Carbo (g)", a.c)}${campo("Gordura (g)", a.g)}</div></div>
        <div class="ct-cartao"><span class="ct-sub">O que o Gemini identificou</span><ul class="ct-lista">${a.viu.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>
          <span class="ct-sub">O que foi suposto</span><ul class="ct-lista ct-supos">${a.supos.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div>
        <button type="button" class="ct-botao" style="--b:${COR.dieta}" data-ct="salvar-ref">Salvar refeição</button>
        <button type="button" class="ct-botao ct-fantasma" data-ct="descartar-ref">Descartar</button></div>`;
    }

    function treino() {
      const r = resumo(), at = st.ativo;
      const miolo = `<b class="ct-grande">${r.min}</b><span class="ct-unid">de ${META.treinoMin} min</span>${r.treinoOk ? rotulo("Meta batida", COR.sucesso) : ""}`;
      return `<div class="ct-rola"><p class="ct-titulo">Treino</p><div class="ct-centro${st.explodiu ? " ct-explode" : ""}">${anel(r.min / META.treinoMin, COR.treino, 220, miolo)}</div>
        ${at ? `<div class="ct-cartao ct-destaque" style="--d:${COR.treino}"><div class="ct-linha ct-gap">${rotulo(at.modalidade === "academia" ? "Academia" : "Caminhada", COR.treino, true)}
            ${at.auto ? rotulo("Automático", COR.agua) : ""}</div>
          <p class="ct-crono">${mmss(at.seg)}</p>
          <p class="ct-ajuda">${at.auto ? "Presença na academia confirmada pelo GPS." : "Treino iniciado manualmente, sem confirmação de GPS."}</p>
          <button type="button" class="ct-botao" style="--b:${COR.treino}" data-ct="encerrar">Encerrar treino</button>
          <button type="button" class="ct-botao ct-fantasma ct-perigo" data-ct="descartar-treino">Descartar</button></div>`
        : `<div class="ct-cartao"><span class="ct-sub">Começar agora</span><div class="ct-modos">
            <button type="button" class="ct-modo" data-ct="modo" data-m="academia" aria-pressed="${st.modalidade === "academia"}">${ic("barbell", 22)}Academia</button>
            <button type="button" class="ct-modo" data-ct="modo" data-m="caminhada" aria-pressed="${st.modalidade === "caminhada"}">${ic("walk", 22)}Caminhada</button></div>
          <p class="ct-ajuda">${st.modalidade === "academia" ? "Na academia o tempo todo conta: o GPS confirma que você está lá." : "Na caminhada só conta o tempo em que o GPS detecta movimento de verdade."}</p>
          <button type="button" class="ct-botao" style="--b:${COR.treino}" data-ct="iniciar">Iniciar treino</button></div>`}
        <div class="ct-cartao"><span class="ct-sub">Início automático</span>
          <p class="ct-ajuda">Ficando mais de 5 minutos dentro de uma das academias cadastradas, o cronômetro começa sozinho, e para sozinho depois que você sai.</p>
          <div class="ct-academia">${ic("location", 16).replace("<svg", `<svg style="color:${COR.treino}"`)}<span>Academia do bairro</span><small>raio 80 m</small></div>
          ${at ? "" : `<button type="button" class="ct-botao ct-contorno" data-ct="gps">Simular chegada na academia (GPS)</button>`}</div></div>`;
    }

    function agua() {
      const r = resumo();
      const miolo = `<b class="ct-grande">${litros(r.agua)}</b><span class="ct-unid">de ${litros(META.aguaMl)}</span>${r.aguaOk ? rotulo("META BATIDA", COR.sucesso) : ""}`;
      return `<div class="ct-rola"><p class="ct-titulo">Água</p><div class="ct-centro">${anel(r.agua / META.aguaMl, COR.agua, 220, miolo)}</div>
        <div class="ct-rapidos">${[200, 500, 1000].map((ml) => `<button type="button" class="ct-botao" style="--b:${COR.agua}" data-ct="agua" data-ml="${ml}">${ml === 1000 ? "1 L" : ml + " ml"}</button>`).join("")}</div>
        <div class="ct-cartao"><div class="ct-linha"><span class="ct-sub">Minhas garrafas</span><span class="ct-nova">+ Nova</span></div>
          ${st.garrafas.map((g, i) => `<button type="button" class="ct-garrafa" data-ct="garrafa" data-i="${i}"><span>${g.emoji}</span><b>${esc(g.nome)}</b><small>${g.ml} ml</small></button>`).join("")}</div>
        <div class="ct-cartao"><span class="ct-sub">Hoje</span>${st.aguas.slice().reverse().map((a) =>
          `<div class="ct-reg"><span>${a.emoji}</span><b>${a.ml} ml</b><small>${hora(a.quando)}</small></div>`).join("")}</div></div>`;
    }

    function render() {
      raiz.querySelectorAll(".ct-abas button").forEach((b) => b.classList.toggle("ativo", b.dataset.aba === st.aba));
      const topo = (tela.querySelector(".ct-rola") || {}).scrollTop || 0;
      tela.innerHTML = { Inicio: inicio, Refeicoes: refeicoes, Treino: treino, Agua: agua }[st.aba]();
      const rola = tela.querySelector(".ct-rola");
      if (rola && render.manter) rola.scrollTop = topo;
      render.manter = false;
    }
    const redesenhar = () => { render.manter = true; render(); };

    function iniciarTreino(auto) {
      st.ativo = { modalidade: auto ? "academia" : st.modalidade, auto, seg: 0 };
      clearInterval(tique);
      // Relógio acelerado: cada segundo real soma 60 segundos de treino.
      tique = setInterval(() => {
        if (!st.ativo) return;
        st.ativo.seg += 60;
        const antes = st.explodiu, r = resumo();
        if (r.treinoOk && !antes) { st.explodiu = true; depois(() => { st.explodiu = false; if (st.aba === "Treino") redesenhar(); }, 1200); }
        if (st.aba === "Treino" || st.aba === "Inicio") redesenhar();
      }, 1000);
      redesenhar();
    }

    function clique(e) {
      const b = e.target.closest("[data-ct]");
      if (!b || !raiz.contains(b)) return;
      const a = b.dataset.ct;
      if (a === "aba") { st.aba = b.dataset.aba; st.sub = null; st.prato = null; st.analise = null; render(); return; }
      if (a === "suporte" || a === "historico") { b.blur(); avisar(a === "suporte" ? "No app, o suporte tem o modo admin do desafio." : "No app, o histórico mostra cada dia com foto e horário."); return; }
      if (a === "nova") { st.sub = "nova"; render(); return; }
      if (a === "voltar") { st.sub = null; render(); return; }
      if (a === "prato") {
        st.prato = PRATOS[Number(b.dataset.i)]; st.analise = null; render();
        depois(() => { if (st.sub === "nova" && st.prato) { st.analise = st.prato; render(); } }, 1800);
        return;
      }
      if (a === "salvar-ref") {
        st.refeicoes.push({ quando: new Date(), prato: st.analise });
        st.sub = null; st.prato = null; st.analise = null; render();
        if (window.Conquistas) window.Conquistas.ganhar("lab-cont");
        if (resumo().estourou) avisar("Passou de " + META.calorias.toLocaleString("pt-BR") + " kcal. Veja o Início.");
        return;
      }
      if (a === "descartar-ref") { st.prato = null; st.analise = null; render(); return; }
      if (a === "modo") { st.modalidade = b.dataset.m; redesenhar(); return; }
      if (a === "iniciar") { iniciarTreino(false); return; }
      if (a === "gps") { avisar("GPS: 5 minutos dentro da academia. Cronômetro ligado."); iniciarTreino(true); return; }
      if (a === "encerrar") {
        st.treinoMin += Math.floor(st.ativo.seg / 60); st.ativo = null; clearInterval(tique); redesenhar();
        if (window.Conquistas) window.Conquistas.ganhar("lab-cont");
        return;
      }
      if (a === "descartar-treino") { st.ativo = null; clearInterval(tique); redesenhar(); return; }
      if (a === "agua" || a === "garrafa") {
        const g = a === "garrafa" ? st.garrafas[Number(b.dataset.i)] : null;
        st.aguas.push({ quando: new Date(), ml: g ? g.ml : Number(b.dataset.ml), emoji: g ? g.emoji : "💧" });
        redesenhar();
        if (resumo().aguaOk && window.Conquistas) window.Conquistas.ganhar("lab-cont");
      }
    }
    function avisar(txt) {
      let t = raiz.querySelector(".ct-toast");
      if (!t) { t = document.createElement("div"); t.className = "ct-toast"; t.setAttribute("role", "status"); raiz.querySelector(".ct-app").appendChild(t); }
      t.textContent = txt;
      clearTimeout(avisar.t); avisar.t = setTimeout(() => t.remove(), 2600); timers.add(avisar.t);
    }
    raiz.addEventListener("click", clique);
    render();

    return function desmontar() {
      clearInterval(tique);
      timers.forEach(clearTimeout); timers.clear();
      raiz.removeEventListener("click", clique);
      raiz.classList.remove("ctx");
      raiz.innerHTML = "";
    };
  };
})();
