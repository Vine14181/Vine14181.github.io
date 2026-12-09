/* =========================================================================
   lab/treino.js: réplica do Treino (React Native + Expo).

   Cores, tamanhos e textos vêm do código do app (theme/colors.ts e as telas
   Home, Treinos, TreinoDetail, ExercicioLog e Progresso). A lógica de
   análise é o logic/analytics.ts portado: última execução, série de cargas,
   estagnação nas 3 últimas, semana ISO e sequência de semanas na meta.
   O histórico é inventado e o 2º perfil não tem nome de ninguém.
   ========================================================================= */
(function () {
  "use strict";
  const A = (window.LabApps = window.LabApps || {});
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  // Ícones desenhados aqui, no espírito dos Ionicons usados pelo app.
  const I = {
    home: '<path d="M3 11.5 12 4l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" fill="currentColor"/>',
    barbell: '<path d="M2 12h20M6 8v8M9 6v12M15 6v12M18 8v8" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" fill="none"/>',
    trend: '<path d="m3 17 6-6 4 4 8-8M15 7h6v6" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" fill="none"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>',
    voltar: '<path d="m15 18-6-6 6-6" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" fill="none"/>',
    avancar: '<path d="m9 18 6-6-6-6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"/>',
    relogio: '<circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="2" fill="none"/><path d="M12 7v5l3 2" stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="none"/>',
    lista: '<path d="M8 6h13M8 12h13M8 18h13" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="4" cy="6" r="1.3" fill="currentColor"/><circle cx="4" cy="12" r="1.3" fill="currentColor"/><circle cx="4" cy="18" r="1.3" fill="currentColor"/>',
    trofeu: '<path d="M7 4h10v4a5 5 0 0 1-10 0zM7 6H4v1a3 3 0 0 0 3 3M17 6h3v1a3 3 0 0 1-3 3M12 13v4M8 20h8M9.5 17h5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"/>',
    feito: '<circle cx="12" cy="12" r="10" fill="currentColor"/><path d="m7.5 12.5 3 3 6-6" stroke="#1FA95C" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" fill="none"/>',
    fechar: '<path d="M6 6l12 12M18 6 6 18" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>',
    play: '<path d="M8 5.5v13l11-6.5z" fill="currentColor"/>',
    youtube: '<rect x="2" y="5" width="20" height="14" rx="4" fill="currentColor"/><path d="m10 9 5 3-5 3z" fill="#D33B2C"/>',
    lampada: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2V16h5v-.1c0-.8.4-1.5 1-2A6 6 0 0 0 12 3z" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" fill="none"/>',
    halter: '<path d="M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>',
  };
  const ic = (n, t) => `<svg viewBox="0 0 24 24" width="${t || 22}" height="${t || 22}" aria-hidden="true">${I[n]}</svg>`;

  const EXERCICIOS = [
    { id: "pulley-fechado", nome: "Pulley Fechado", grupo: "Costas", video: true,
      dica: "Puxe com o cotovelo em direção ao quadril e peito aberto. Pense em levar o ombro para trás e para baixo, não em dobrar o braço." },
    { id: "puxada-triangulo", nome: "Puxada Triângulo", grupo: "Costas", video: true,
      dica: "Tronco levemente inclinado para trás e firme: quem puxa é a costas, não o balanço do corpo. Leve o triângulo até encostar na barriga." },
    { id: "triceps-cross", nome: "Tríceps Cross Over", grupo: "Tríceps", video: false,
      dica: "Cole os cotovelos na lateral do corpo e trave: só o antebraço se move. O tronco fica parado, sem ajudar empurrando com o peito." },
    { id: "rosca-alternada", nome: "Rosca Alternada", grupo: "Bíceps", video: true,
      dica: "Ombro parado, cotovelo colado no tronco. Desça o halter devagar até esticar o braço: a descida controlada é o que faz o bíceps crescer." },
    { id: "agachamento-smith", nome: "Agachamento no Smith", grupo: "Quadríceps / Glúteo", video: true,
      dica: "Pés um pouco à frente do corpo e joelho acompanhando a ponta do pé. Desça até a coxa ficar paralela ao chão." },
    { id: "leg-press", nome: "Leg Press 45°", grupo: "Quadríceps / Glúteo", video: false, dica: "" },
    { id: "mesa-flexora", nome: "Mesa Flexora", grupo: "Posterior de coxa", video: false,
      dica: "Quadril colado na mesa: se ele levantar, você está usando a lombar. Puxe o calcanhar em direção ao glúteo e desça devagar." },
    { id: "cadeira-abdutora", nome: "Cadeira Abdutora", grupo: "Glúteo", video: false,
      dica: "Abra até o limite e volte devagar, sem deixar as placas baterem." },
    { id: "stiff", nome: "Stiff com Halteres", grupo: "Posterior / Glúteo", video: false, dica: "" },
    { id: "afundo", nome: "Afundo com Halteres", grupo: "Glúteo / Perna", video: false, dica: "" },
  ];
  const TREINOS = [
    { id: "A", nome: "Treino A", grupos: "Perna", itens: [["agachamento-smith", 4, "12"], ["leg-press", 4, "12"], ["mesa-flexora", 3, "12"]] },
    { id: "B", nome: "Treino B", grupos: "Costas/Bíceps/Tríceps", itens: [["pulley-fechado", 4, "12"], ["puxada-triangulo", 4, "12"], ["triceps-cross", 3, "12"], ["rosca-alternada", 3, "12"]] },
    { id: "C", nome: "Treino C", grupos: "Glúteo/Perna", itens: [["stiff", 4, "12"], ["afundo", 3, "12 cada perna"], ["cadeira-abdutora", 3, "15"]] },
  ];
  const exercicio = (id) => EXERCICIOS.find((e) => e.id === id);

  /* ── logic/analytics.ts ────────────────────────────────────────────── */
  const concluidas = (sessoes, perfil) => sessoes.filter((s) => s.perfil === perfil && s.fim)
    .sort((a, b) => new Date(b.fim) - new Date(a.fim));
  function ultimaExecucao(sessoes, perfil, exId) {
    for (const s of concluidas(sessoes, perfil)) {
      const r = s.registros.find((x) => x.exercicioId === exId);
      if (r && r.series.some((x) => x.completa)) return { dataISO: s.fim, series: r.series };
    }
    return null;
  }
  function progressao(sessoes, perfil, exId) {
    const pontos = [];
    concluidas(sessoes, perfil).reverse().forEach((s) => {
      const r = s.registros.find((x) => x.exercicioId === exId);
      if (!r) return;
      const cargas = r.series.filter((x) => x.completa && x.cargaKg !== null).map((x) => x.cargaKg);
      if (cargas.length) pontos.push({ dataISO: s.fim, carga: Math.max(...cargas) });
    });
    return pontos;
  }
  function estagnado(pontos) {
    if (pontos.length < 3) return false;
    const u = pontos.slice(-3);
    return u.every((p) => p.carga <= u[0].carga);
  }
  function semanaISO(dataISO) {
    const d = new Date(dataISO), dia = (d.getUTCDay() + 6) % 7;
    d.setUTCDate(d.getUTCDate() - dia);
    return d.toISOString().slice(0, 10);
  }
  const naSemana = (sessoes, perfil) => { const k = semanaISO(new Date().toISOString()); return concluidas(sessoes, perfil).filter((s) => semanaISO(s.fim) === k).length; };
  function sequencia(sessoes, perfil, meta) {
    const c = concluidas(sessoes, perfil);
    if (!c.length) return 0;
    const porSemana = new Map();
    c.forEach((s) => { const k = semanaISO(s.fim); porSemana.set(k, (porSemana.get(k) || 0) + 1); });
    let n = 0; const cursor = new Date(), atual = semanaISO(new Date().toISOString());
    for (;;) {
      const k = semanaISO(cursor.toISOString());
      if ((porSemana.get(k) || 0) >= meta) n++; else if (k !== atual) break;
      cursor.setUTCDate(cursor.getUTCDate() - 7);
      if (n > 104) break;
    }
    return n;
  }
  function diasDesde(sessoes, perfil, treinoId) {
    const u = concluidas(sessoes, perfil).find((s) => s.treinoId === treinoId);
    return u ? Math.floor((Date.now() - new Date(u.fim).getTime()) / 86400000) : null;
  }

  /* ── histórico inventado (perfil "eu") ─────────────────────────────── */
  function gerarSessoes() {
    const sessoes = [];
    const em = (dias) => { const d = new Date(); d.setDate(d.getDate() - dias); d.setHours(19, 10, 0, 0); return d.toISOString(); };
    function add(treinoId, dias, cargas) {
      const t = TREINOS.find((x) => x.id === treinoId);
      sessoes.push({ perfil: "eu", treinoId, fim: em(dias), registros: t.itens.map(([exId, series, reps], i) => ({
        exercicioId: exId, series: Array.from({ length: series }, (_, k) => ({ numero: k + 1, cargaKg: cargas[i], repeticoesFeitas: parseInt(reps, 10) || 12, completa: true })) })) });
    }
    // Pulley Fechado: 35 → 40 → 40 → 40. Parado nas três últimas: o app avisa.
    add("B", 20, [35, 30, 15, 8]); add("B", 13, [40, 35, 17.5, 8]); add("B", 9, [40, 35, 17.5, 10]); add("B", 6, [40, 40, 20, 10]);
    add("A", 16, [20, 60, 25]); add("A", 9, [20, 70, 25]); add("A", 2, [25, 70, 30]);
    add("C", 11, [12, 8, 35]); add("C", 4, [14, 8, 40]);
    return sessoes;
  }

  // Curva suave entre os pontos (o app usa a linha "bezier" do react-native-chart-kit).
  function curva(pts) {
    if (pts.length < 2) return "";
    let d = `M${pts[0][0]} ${pts[0][1]}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], mx = (x0 + x1) / 2;
      d += ` C${mx} ${y0} ${mx} ${y1} ${x1} ${y1}`;
    }
    return d;
  }
  function grafico(pontos, W) {
    const H = 210, L = 46, R = 14, T = 14, B = 30, ih = H - T - B, iw = W - L - R;
    // Marcas redondas: passo de 5 kg (ou 10 kg se a faixa for grande).
    const vals = pontos.map((p) => p.carga), lo = Math.min(...vals), hi = Math.max(...vals);
    const passo = hi - lo > 30 ? 10 : 5;
    const min = Math.max(0, Math.floor((lo - 1) / passo) * passo), max = Math.ceil((hi + 1) / passo) * passo;
    const x = (i) => L + (pontos.length > 1 ? iw * i / (pontos.length - 1) : iw / 2), y = (v) => T + ih - ((v - min) / (max - min || 1)) * ih;
    let h = "";
    for (let v = min; v <= max; v += passo) {
      h += `<line class="tr-g" x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}"/><text class="tr-ex" x="${L - 6}" y="${y(v) + 4}" text-anchor="end">${Math.round(v)}kg</text>`;
    }
    const pts = pontos.map((p, i) => [x(i), y(p.carga)]);
    h += `<path class="tr-curva" d="${curva(pts)}"/>`;
    pontos.forEach((p, i) => {
      const d = new Date(p.dataISO);
      h += `<circle class="tr-ponto" cx="${pts[i][0]}" cy="${pts[i][1]}" r="4"/>`;
      h += `<text class="tr-ex" x="${pts[i][0]}" y="${H - 9}" text-anchor="middle">${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}</text>`;
    });
    return `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Evolução da carga">${h}</svg>`;
  }

  /* =====================================================================
     MONTAGEM
     ===================================================================== */
  A.treino = function montar(raiz) {
    const st = { aba: "Home", pilha: [], perfil: "eu", sessoes: gerarSessoes(), andamento: null, exProg: "pulley-fechado",
      meta: 3, alerta: null, aviso: "" };
    const timers = new Set();
    let relogio = null;
    const depois = (fn, ms) => { const t = setTimeout(() => { timers.delete(t); fn(); }, ms); timers.add(t); };
    const sw = (on, attrs, desliga) => `<button type="button" class="tr-sw${on ? " on" : ""}${desliga ? " tr-sw-verde" : ""}" role="switch" aria-checked="${on}" ${attrs}><span></span></button>`;

    raiz.classList.add("trx");
    raiz.innerHTML = `<div class="tr-app"><div class="tr-tela" id="tr-tela"></div>
      <nav class="tr-abas" aria-label="Abas do Treino">${[["Home", "home"], ["Treino", "barbell"], ["Progresso", "trend"], ["Mais", "menu"]]
        .map(([n, i]) => `<button type="button" data-tr="aba" data-aba="${n}">${ic(i, 24)}<span>${n}</span></button>`).join("")}</nav>
      <div class="tr-camada" id="tr-camada"></div></div>`;
    const tela = raiz.querySelector("#tr-tela");
    const camada = raiz.querySelector("#tr-camada");
    const topoTela = () => st.pilha[st.pilha.length - 1] || null;

    function home() {
      const meus = TREINOS.filter((t) => t.itens.length);
      const sug = meus.map((t) => ({ t, dias: diasDesde(st.sessoes, st.perfil, t.id) }))
        .sort((a, b) => (b.dias == null ? 9999 : b.dias) - (a.dias == null ? 9999 : a.dias))[0];
      return `<div class="tr-rola tr-pad"><h1 class="tr-titulo">Olá!</h1>
        <div class="tr-perfis">${[["eu", "Eu"], ["p2", "Perfil 2"]].map(([id, nm]) =>
          `<button type="button" class="tr-chip${st.perfil === id ? " ativo" : ""}" data-tr="perfil" data-p="${id}">${nm}</button>`).join("")}</div>
        <div class="tr-stats"><div class="tr-stat"><b>${naSemana(st.sessoes, st.perfil)}</b><span>treinos essa semana</span><small>meta: ${st.meta}/sem</small></div>
          <div class="tr-stat"><b>${sequencia(st.sessoes, st.perfil, st.meta)}</b><span>semanas seguidas</span><small>batendo a meta</small></div></div>
        ${sug ? `<button type="button" class="tr-sug" data-tr="abrir-treino" data-t="${sug.t.id}"><span class="tr-sug-l">Sugestão de hoje</span>
          <span class="tr-sug-t">${sug.t.nome}</span><span class="tr-sug-g">${esc(sug.t.grupos)}</span>
          <span class="tr-sug-d">${sug.dias === null ? "ainda não feito" : `há ${sug.dias} dia(s)`}</span></button>` : ""}</div>`;
    }

    function listaTreinos() {
      return `<div class="tr-cab tr-cab-linha"><h1>Treinos</h1><button type="button" class="tr-hist" data-tr="historico">${ic("relogio", 18)}Histórico</button></div>
        <div class="tr-rola tr-pad"><p class="tr-subt">Treinos de ${st.perfil === "eu" ? "Eu" : "Perfil 2"}</p>
        ${TREINOS.map((t) => `<button type="button" class="tr-card" data-tr="abrir-treino" data-t="${t.id}"><span class="tr-letra">${t.id}</span>
          <span class="tr-grow"><span class="tr-gl">Grupos musculares</span><span class="tr-gv">${esc(t.grupos)}</span></span>
          <span class="tr-cont"><b>${t.itens.length}</b><small>exercícios</small></span><span class="tr-chev">${ic("avancar", 20)}</span></button>`).join("")}</div>`;
    }

    const duracao = () => {
      if (!st.andamento) return "00:00";
      const s = Math.floor((Date.now() - st.andamento.inicio) / 1000);
      return String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0");
    };
    function detalhe(tId) {
      const t = TREINOS.find((x) => x.id === tId), ativa = st.andamento && st.andamento.treinoId === tId ? st.andamento : null;
      return `<div class="tr-cab"><div class="tr-cab-linha"><button type="button" class="tr-ico-b" data-tr="voltar" aria-label="Voltar">${ic("voltar", 26)}</button>
          <h1>${t.nome}</h1><span class="tr-timer" id="tr-timer">${duracao()}</span></div></div>
        <div class="tr-rola tr-pad tr-pad-rodape">${t.itens.map(([exId, series, reps]) => {
          const e = exercicio(exId), u = ultimaExecucao(st.sessoes, st.perfil, exId);
          const top = u ? Math.max(0, ...u.series.filter((x) => x.cargaKg !== null).map((x) => x.cargaKg)) : null;
          const reg = ativa && ativa.registros.find((r) => r.exercicioId === exId);
          const completo = reg ? reg.series.every((x) => x.completa) : false;
          return `<div class="tr-card tr-card-ex"><button type="button" class="tr-icone" data-tr="video" data-e="${exId}" aria-label="Vídeo de ${esc(e.nome)}">${ic("halter", 28)}<span class="tr-play">${ic("play", 9)}</span></button>
            <button type="button" class="tr-grow tr-ex-b" data-tr="exercicio" data-t="${tId}" data-e="${exId}"><span class="tr-nome">${esc(e.nome)}</span>
              <span class="tr-info"><span><b>${series}</b><small>Séries</small></span><span><b>x ${esc(reps)}</b><small>Repetições</small></span><span><b>${top ? String(top).replace(".", ",") + "kg" : "-"}</b><small>Última carga</small></span></span></button>
            ${sw(completo, `data-tr="toggle" data-t="${tId}" data-e="${exId}" aria-label="Concluir ${esc(e.nome)}"`)}</div>`;
        }).join("")}</div>
        <div class="tr-rodape"><button type="button" class="tr-ico-b tr-azul" data-tr="historico" aria-label="Histórico">${ic("lista", 22)}</button>
          ${ativa ? `<button type="button" class="tr-iniciar tr-verde" data-tr="finalizar">${ic("feito", 22)}Finalizar</button>`
                  : `<button type="button" class="tr-iniciar" data-tr="iniciar" data-t="${tId}">${ic("trofeu", 22)}Iniciar</button>`}
          <button type="button" class="tr-ico-b tr-azul" data-tr="${ativa ? "cancelar" : "historico"}" aria-label="${ativa ? "Cancelar treino" : "Histórico"}">${ic(ativa ? "fechar" : "relogio", 22)}</button></div>`;
    }

    function logExercicio(tId, exId) {
      const e = exercicio(exId), item = TREINOS.find((x) => x.id === tId).itens.find((i) => i[0] === exId);
      const ativa = st.andamento && st.andamento.treinoId === tId ? st.andamento : null;
      const u = ultimaExecucao(st.sessoes, st.perfil, exId);
      const reg = ativa && ativa.registros.find((r) => r.exercicioId === exId);
      const series = reg ? reg.series : Array.from({ length: item[1] }, (_, i) => ({ numero: i + 1, cargaKg: null, repeticoesFeitas: null, completa: false }));
      return `<div class="tr-rola tr-pad tr-pad-topo"><div class="tr-cab-linha tr-escuro"><button type="button" class="tr-ico-b" data-tr="voltar" aria-label="Voltar">${ic("voltar", 26)}</button><h1 class="tr-h-ex">${esc(e.nome)}</h1></div>
        <p class="tr-grupo">${esc(e.grupo)}</p>
        <div class="tr-box">${e.video ? `<button type="button" class="tr-yt" data-tr="video" data-e="${exId}">${ic("youtube", 20)}Assistir vídeo de execução</button><span class="tr-troca">trocar link</span>`
          : `<span class="tr-vl">Link do YouTube recomendado</span><span class="tr-input tr-ph">https://youtube.com/...</span><span class="tr-salvar">Salvar link</span>`}</div>
        ${e.dica ? `<div class="tr-dica"><div class="tr-dica-h">${ic("lampada", 16)}<b>Como fazer certo</b></div><p>${esc(e.dica)}</p></div>` : ""}
        ${u ? `<div class="tr-ultima"><b>Última vez (${new Date(u.dataISO).toLocaleDateString("pt-BR")})</b><p>${u.series.filter((x) => x.completa).map((x) => `${String(x.cargaKg).replace(".", ",")}kg x${x.repeticoesFeitas}`).join("  •  ")}</p></div>` : ""}
        <p class="tr-secao">${ativa ? "Registrar séries" : "Séries planejadas"}</p>
        ${ativa ? "" : '<p class="tr-sem">Inicie o treino na tela anterior para registrar carga.</p>'}
        ${series.map((s) => { const ant = u && u.series.find((x) => x.numero === s.numero);
          return `<div class="tr-serie"><span class="tr-sn">Série ${s.numero}</span>
            <input class="tr-si" inputmode="decimal" aria-label="Carga da série ${s.numero}" data-serie="${s.numero}" data-campo="cargaKg" ${ativa ? "" : "disabled"} placeholder="${ant && ant.cargaKg != null ? String(ant.cargaKg).replace(".", ",") + "kg" : "kg"}" value="${s.cargaKg != null ? String(s.cargaKg).replace(".", ",") : ""}">
            <input class="tr-si" inputmode="numeric" aria-label="Repetições da série ${s.numero}" data-serie="${s.numero}" data-campo="repeticoesFeitas" ${ativa ? "" : "disabled"} placeholder="${ant && ant.repeticoesFeitas != null ? ant.repeticoesFeitas + "x" : esc(item[2])}" value="${s.repeticoesFeitas != null ? s.repeticoesFeitas : ""}">
            ${sw(s.completa, `data-tr="serie" data-serie="${s.numero}" data-e="${exId}" aria-label="Série ${s.numero} feita"${ativa ? "" : " disabled"}`, true)}</div>`; }).join("")}</div>`;
    }

    function progresso() {
      const ids = [...new Set(TREINOS.flatMap((t) => t.itens.map((i) => i[0])))];
      const pontos = progressao(st.sessoes, st.perfil, st.exProg), e = exercicio(st.exProg);
      return `<div class="tr-rola tr-pad tr-pad-topo"><h1 class="tr-titulo tr-mb-l">Progresso</h1>
        <p class="tr-secao">Consistência por treino</p><div class="tr-consist">${TREINOS.map((t) => { const d = diasDesde(st.sessoes, st.perfil, t.id);
          return `<div class="tr-cc"><b>Treino ${t.id}</b><span class="${d === null || d > 8 ? "tr-atraso" : ""}">${d === null ? "nunca feito" : `há ${d} dia(s)`}</span></div>`; }).join("")}</div>
        <p class="tr-secao">Evolução de carga</p><div class="tr-chips">${ids.map((id) =>
          `<button type="button" class="tr-chip tr-chip-p${st.exProg === id ? " ativo" : ""}" data-tr="ex-prog" data-e="${id}">${esc(exercicio(id).nome)}</button>`).join("")}</div>
        ${pontos.length >= 2 ? `<div class="tr-graf"><div id="tr-graf"></div>${estagnado(pontos) ? `<div class="tr-dica tr-alerta"><p>Carga parada nas últimas 3 vezes em ${esc(e.nome)}. Considere subir o peso ou aumentar as repetições (sobrecarga progressiva).</p></div>` : ""}</div>`
          : '<p class="tr-vazio">Registre carga em pelo menos 2 sessões desse exercício para ver o gráfico de evolução.</p>'}</div>`;
    }

    function mais() {
      return `<div class="tr-rola tr-pad tr-pad-topo"><h1 class="tr-titulo tr-mb-l">Mais</h1>
        <div class="tr-box"><b class="tr-bt">Meta semanal de treinos</b><div class="tr-meta">${[2, 3, 4, 5].map((n) =>
          `<button type="button" class="tr-chip${st.meta === n ? " ativo" : ""}" data-tr="meta" data-n="${n}">${n}</button>`).join("")}</div></div>
        <div class="tr-box"><b class="tr-bt">Gerenciar treinos</b><span class="tr-cinza">Montar os treinos A, B e C e a ordem dos exercícios.</span></div>
        <div class="tr-box"><b class="tr-bt">Vídeos dos exercícios</b><span class="tr-cinza">Um link do YouTube por exercício.</span></div>
        <div class="tr-box"><b class="tr-bt">Sincronização com Google Sheets</b><span class="tr-cinza">Cada série registrada vira uma linha na planilha.</span>
          <span class="tr-google">Entrar com Google</span><span class="tr-cinza tr-pq">Na demonstração não há conta nem planilha.</span></div></div>`;
    }

    function render() {
      clearInterval(relogio); relogio = null;
      raiz.querySelectorAll(".tr-abas button").forEach((b) => b.classList.toggle("ativo", b.dataset.aba === st.aba));
      const t = topoTela();
      if (st.aba === "Home") tela.innerHTML = home();
      else if (st.aba === "Treino") tela.innerHTML = !t ? listaTreinos() : t.tipo === "detalhe" ? detalhe(t.t) : logExercicio(t.t, t.e);
      else if (st.aba === "Progresso") tela.innerHTML = progresso();
      else tela.innerHTML = mais();
      const g = tela.querySelector("#tr-graf");
      if (g) g.innerHTML = grafico(progressao(st.sessoes, st.perfil, st.exProg), Math.max(260, g.clientWidth || 320));
      if (st.andamento && t && t.tipo === "detalhe") relogio = setInterval(() => { const el = raiz.querySelector("#tr-timer"); if (el) el.textContent = duracao(); }, 1000);
    }

    function alerta(titulo, msg, botoes) {
      camada.innerHTML = `<div class="tr-scrim"></div><div class="tr-alert" role="alertdialog" aria-modal="true" aria-label="${esc(titulo)}"><h2>${esc(titulo)}</h2><p>${esc(msg)}</p>
        <div class="tr-alert-b">${botoes.map(([rot, acao]) => `<button type="button" data-tr="${acao}">${rot}</button>`).join("")}</div></div>`;
    }
    function aviso(txt) {
      camada.innerHTML = `<div class="tr-toast" role="status">${esc(txt)}</div>`;
      depois(() => { if (camada.querySelector(".tr-toast")) camada.innerHTML = ""; }, 2400);
    }
    function iniciar(tId) {
      const t = TREINOS.find((x) => x.id === tId);
      st.andamento = { treinoId: tId, inicio: Date.now(), registros: t.itens.map(([exId, n]) => ({ exercicioId: exId,
        series: Array.from({ length: n }, (_, k) => ({ numero: k + 1, cargaKg: null, repeticoesFeitas: null, completa: false })) })) };
    }
    function registro(exId) { return st.andamento && st.andamento.registros.find((r) => r.exercicioId === exId); }

    function clique(e) {
      const b = e.target.closest("[data-tr]");
      if (!b || !raiz.contains(b) || b.disabled) return;
      const a = b.dataset.tr;
      if (a === "aba") { st.aba = b.dataset.aba; if (st.aba !== "Treino") st.pilha = []; camada.innerHTML = ""; render(); return; }
      if (a === "perfil") { st.perfil = b.dataset.p; render(); return; }
      if (a === "abrir-treino") { st.aba = "Treino"; st.pilha = [{ tipo: "detalhe", t: b.dataset.t }]; render(); return; }
      if (a === "exercicio") { st.pilha.push({ tipo: "log", t: b.dataset.t, e: b.dataset.e }); render(); return; }
      if (a === "voltar") { st.pilha.pop(); render(); return; }
      if (a === "historico") { aviso("No app, o histórico lista cada sessão com as cargas."); return; }
      if (a === "video") { aviso(exercicio(b.dataset.e).video ? "No app, abre o vídeo no YouTube." : "Este exercício ainda não tem vídeo."); return; }
      if (a === "iniciar") {
        if (st.andamento && st.andamento.treinoId !== b.dataset.t) {
          alerta("Outro treino em andamento", `Você já tem o Treino ${st.andamento.treinoId} em progresso. Iniciar esse aqui vai descartar as séries não salvas dele.`,
            [["Voltar", "fecha-alerta"], ["Descartar e iniciar", "descartar-iniciar"]]);
          camada.dataset.t = b.dataset.t; return;
        }
        iniciar(b.dataset.t); render(); return;
      }
      if (a === "descartar-iniciar") { iniciar(camada.dataset.t); camada.innerHTML = ""; render(); return; }
      if (a === "toggle") {
        const reg = registro(b.dataset.e);
        if (!reg || st.andamento.treinoId !== b.dataset.t) { alerta("Inicie o treino", 'Toque em "Iniciar" para começar a registrar as séries.', [["OK", "fecha-alerta"]]); return; }
        const marcar = !reg.series.every((s) => s.completa), u = marcar ? ultimaExecucao(st.sessoes, st.perfil, b.dataset.e) : null;
        // Igual ao app: só preenche o que está vazio, e nunca escreve null por cima de um valor digitado.
        reg.series.forEach((s) => {
          s.completa = marcar;
          const ant = u && u.series.find((x) => x.numero === s.numero && x.completa);
          if (marcar && s.cargaKg == null && ant && ant.cargaKg != null) s.cargaKg = ant.cargaKg;
          if (marcar && s.repeticoesFeitas == null && ant && ant.repeticoesFeitas != null) s.repeticoesFeitas = ant.repeticoesFeitas;
        });
        render(); return;
      }
      if (a === "serie") {
        const reg = registro(b.dataset.e); if (!reg) return;
        const s = reg.series.find((x) => x.numero === Number(b.dataset.serie)); s.completa = !s.completa;
        b.classList.toggle("on", s.completa); b.setAttribute("aria-checked", String(s.completa)); return;
      }
      if (a === "finalizar") { alerta("Finalizar treino?", "Isso vai salvar as cargas registradas nessa sessão.", [["Cancelar", "fecha-alerta"], ["Finalizar", "confirma-fim"]]); return; }
      if (a === "confirma-fim") {
        const sess = st.andamento;
        sess.registros.forEach((r) => r.series.forEach((s) => { if (s.cargaKg == null) s.completa = false; }));
        const algo = sess.registros.some((r) => r.series.some((s) => s.completa));
        if (algo) {
          st.sessoes.push({ perfil: st.perfil, treinoId: sess.treinoId, fim: new Date().toISOString(), registros: sess.registros });
          if (window.Conquistas) window.Conquistas.ganhar("lab-treino");
        }
        st.andamento = null; camada.innerHTML = "";
        if (algo) { st.aba = "Progresso"; st.pilha = []; }
        render();
        if (algo) aviso("Treino salvo. Veja a evolução da carga.");
        return;
      }
      if (a === "cancelar") { alerta("Cancelar treino?", "As séries dessa sessão não serão salvas.", [["Voltar", "fecha-alerta"], ["Cancelar treino", "confirma-cancelar"]]); return; }
      if (a === "confirma-cancelar") { st.andamento = null; camada.innerHTML = ""; render(); return; }
      if (a === "fecha-alerta") { camada.innerHTML = ""; return; }
      if (a === "ex-prog") { st.exProg = b.dataset.e; render(); return; }
      if (a === "meta") { st.meta = Number(b.dataset.n); render(); }
    }
    function digitou(e) {
      const i = e.target;
      if (!i.dataset || !i.dataset.campo) return;
      const t = topoTela(); if (!t || t.tipo !== "log") return;
      const reg = registro(t.e); if (!reg) return;
      const s = reg.series.find((x) => x.numero === Number(i.dataset.serie));
      const v = parseFloat(String(i.value).replace(",", "."));
      s[i.dataset.campo] = Number.isFinite(v) && v >= 0 && v < 1000 ? v : null;
    }
    raiz.addEventListener("click", clique);
    raiz.addEventListener("input", digitou);
    render();

    return function desmontar() {
      clearInterval(relogio);
      timers.forEach(clearTimeout); timers.clear();
      raiz.removeEventListener("click", clique);
      raiz.removeEventListener("input", digitou);
      raiz.classList.remove("trx");
      raiz.innerHTML = "";
    };
  };
})();
