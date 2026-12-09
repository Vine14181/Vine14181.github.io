/* =========================================================================
   lab/irun.js: réplica do iRun (React + Tailwind + Firebase).

   Telas, textos e cores vêm do código do app (Layout, Dashboard, AddRide,
   History, Community, Tips e Profile). As fórmulas e o leitor de recibo são
   o calc.ts e o parseReceipt.ts portados para JavaScript, linha a linha.
   Sem login e sem Firestore: as corridas ficam só na memória desta página.
   ========================================================================= */
(function () {
  "use strict";
  const A = (window.LabApps = window.LabApps || {});
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  const APPS = ["uber", "99", "indriver", "outro"];
  const ROTULO = { uber: "Uber", "99": "99", indriver: "InDriver", outro: "Outro" };

  /* ── calc.ts ───────────────────────────────────────────────────────── */
  const ganhoTotal = (r) => r.valor + (r.gorjeta || 0);
  const rsPorKm = (r) => r.distanciaKm ? ganhoTotal(r) / r.distanciaKm : 0;
  const rsPorHora = (r) => r.duracaoMin ? ganhoTotal(r) / (r.duracaoMin / 60) : 0;
  const custoCombustivel = (km, p) => (!p.consumoKmL || !p.precoCombustivel) ? 0 : (km / p.consumoKmL) * p.precoCombustivel;
  function resumoPorApp(rides) {
    const base = {};
    APPS.forEach((app) => { base[app] = { app, totalValor: 0, totalKm: 0, totalMin: 0, totalCorridas: 0, rsPorKm: 0, rsPorHora: 0 }; });
    rides.forEach((r) => { const s = base[r.app]; s.totalValor += ganhoTotal(r); s.totalKm += r.distanciaKm || 0; s.totalMin += r.duracaoMin || 0; s.totalCorridas += 1; });
    APPS.forEach((app) => { const s = base[app];
      s.rsPorKm = s.totalKm ? s.totalValor / s.totalKm : 0;
      s.rsPorHora = s.totalMin ? s.totalValor / (s.totalMin / 60) : 0; });
    return APPS.map((a) => base[a]).filter((s) => s.totalCorridas > 0);
  }
  const melhorApp = (resumo) => resumo.length ? [...resumo].sort((a, b) => b.rsPorKm - a.rsPorKm)[0] : null;
  const totalGeral = (rides) => rides.reduce((a, r) => { a.valor += ganhoTotal(r); a.km += r.distanciaKm || 0; a.min += r.duracaoMin || 0; a.corridas += 1; return a; },
    { valor: 0, km: 0, min: 0, corridas: 0 });
  const formatBRL = (v) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  const formatKm = (v) => `${v.toLocaleString("pt-BR", { maximumFractionDigits: 1 })} km`;

  /* ── parseReceipt.ts ───────────────────────────────────────────────── */
  const toNumber = (raw) => parseFloat(raw.replace(/\./g, "").replace(",", "."));
  function detectApp(texto) {
    const t = texto.toLowerCase();
    if (t.includes("indriver") || t.includes("in driver") || t.includes("in-driver")) return { app: "indriver", confianca: true };
    if (t.includes("uber")) return { app: "uber", confianca: true };
    if (/\b99\b/.test(t) || t.includes("99app") || t.includes("99pop") || t.includes("99táxi") || t.includes("99 taxi")) return { app: "99", confianca: true };
    return { app: "outro", confianca: false };
  }
  function findValor(texto) {
    const rx = /(?:total\s*(?:da\s*viagem|da\s*corrida)?|valor\s*(?:recebido|da\s*corrida|acordado)?|voc[eê]\s*recebeu|ganhos?)\D{0,15}R\$\s*([\d.,]+)/i;
    for (const linha of texto.split(/\n/)) {
      const m = linha.match(rx);
      if (m) { const v = toNumber(m[1]); if (!Number.isNaN(v)) return { valor: v, confianca: true }; }
    }
    const valores = [...texto.matchAll(/R\$\s*([\d.,]+)/gi)].map((m) => toNumber(m[1])).filter((n) => !Number.isNaN(n));
    return valores.length ? { valor: Math.max(...valores), confianca: false } : { valor: null, confianca: false };
  }
  function findDistancia(texto) {
    const m = texto.match(/(?:dist[âa]ncia[^0-9]{0,20})?([\d]+(?:[.,]\d+)?)\s*km/i);
    if (m) { const v = toNumber(m[1]); if (!Number.isNaN(v)) return { distanciaKm: v }; }
    return { distanciaKm: null };
  }
  function findDuracao(texto) {
    const mh = texto.match(/(\d+)\s*h(?:oras?)?\s*(\d+)?\s*min/i);
    if (mh) return { duracaoMin: parseInt(mh[1], 10) * 60 + (mh[2] ? parseInt(mh[2], 10) : 0) };
    const m = texto.match(/(?:dura[çc][ãa]o[^0-9]{0,20})?(\d+)\s*min/i);
    if (m) { const v = parseInt(m[1], 10); if (!Number.isNaN(v)) return { duracaoMin: v }; }
    return { duracaoMin: null };
  }
  function findData(texto) {
    const m = texto.match(/(\d{1,2})[/.](\d{1,2})[/.](\d{2,4})/);
    if (m) {
      let [, d, mo, y] = m;
      if (y.length === 2) y = `20${y}`;
      const iso = `${y}-${mo.padStart(2, "0")}-${d.padStart(2, "0")}`;
      if (!Number.isNaN(Date.parse(iso))) return { data: iso };
    }
    return { data: null };
  }
  function parseReceipt(texto) {
    const app = detectApp(texto);
    return { app: app.app, appConfianca: app.confianca, valor: findValor(texto).valor,
      distanciaKm: findDistancia(texto).distanciaKm, duracaoMin: findDuracao(texto).duracaoMin, data: findData(texto).data };
  }

  /* ── dados de exemplo ──────────────────────────────────────────────── */
  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  function gerar(hoje) {
    // [dias atrás, app, valor, gorjeta, km, min, observação]
    const base = [
      [0, "uber", 23.9, 0, 11.8, 26, ""], [0, "99", 15.2, 2, 8.1, 19, ""], [1, "indriver", 31.0, 0, 13.4, 28, "acordado no app"],
      [1, "uber", 18.4, 0, 9.6, 21, ""], [2, "uber", 41.7, 5, 21.3, 44, "aeroporto"], [3, "99", 12.8, 0, 7.2, 16, ""],
      [3, "uber", 16.1, 0, 8.4, 18, "horário de pico"], [4, "indriver", 22.5, 0, 9.9, 23, ""], [5, "99", 27.3, 0, 15.6, 33, ""],
      [6, "uber", 14.7, 0, 7.1, 17, ""], [7, "uber", 33.2, 3, 16.9, 35, "show no centro"], [8, "99", 19.9, 0, 11.7, 25, ""],
      [9, "indriver", 17.0, 0, 7.4, 19, ""], [10, "uber", 21.6, 0, 11.2, 24, ""], [11, "99", 24.4, 0, 13.9, 30, ""],
      [12, "uber", 28.9, 0, 15.1, 32, ""], [13, "indriver", 26.0, 2, 11.3, 26, ""],
    ];
    return base.map(([dias, app, valor, gorjeta, km, min, obs], i) => {
      const d = new Date(hoje); d.setDate(hoje.getDate() - dias);
      return { id: "r" + i, app, valor, gorjeta, distanciaKm: km, duracaoMin: min, data: iso(d), observacao: obs || undefined };
    });
  }

  /* ── gráficos no estilo do Recharts (grade tracejada, eixo base) ───── */
  function graficoBarras(resumo, W) {
    const H = 224, L = 50, R = 8, T = 8, B = 26, ih = H - T - B, iw = W - L - R;
    // Marcas redondas no eixo, como o Recharts escolhe (0, 0,5, 1, 1,5...).
    const max = Math.max(1, ...resumo.map((s) => s.rsPorKm));
    const passo = max <= 1 ? 0.25 : max <= 3 ? 0.5 : max <= 6 ? 1 : 2;
    const topo = Math.ceil(max / passo) * passo, y = (v) => T + ih - (v / topo) * ih;
    let h = "";
    for (let k = 0; k <= Math.round(topo / passo); k++) {
      const v = passo * k, yy = y(v);
      if (k) h += `<line class="ir-grade" x1="${L}" x2="${W - R}" y1="${yy}" y2="${yy}"/>`;
      h += `<text class="ir-eixo" x="${L - 6}" y="${yy + 4}" text-anchor="end">R$${v.toLocaleString("pt-BR", { maximumFractionDigits: 2 })}</text>`;
    }
    h += `<line class="ir-base" x1="${L}" x2="${W - R}" y1="${y(0)}" y2="${y(0)}"/>`;
    const gw = iw / resumo.length, bw = Math.min(56, gw * 0.7);
    resumo.forEach((s, i) => {
      const cx = L + gw * i + gw / 2, hg = (s.rsPorKm / topo) * ih;
      h += `<path class="ir-cor-${s.app}" d="M${cx - bw / 2} ${y(0)} V${y(0) - hg + 4} q0 -4 4 -4 H${cx + bw / 2 - 4} q4 0 4 4 V${y(0)} Z"><title>${esc(ROTULO[s.app])}: ${formatBRL(s.rsPorKm)} por km</title></path>`;
      h += `<text class="ir-eixo" x="${cx}" y="${H - 8}" text-anchor="middle">${esc(ROTULO[s.app])}</text>`;
    });
    return `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="R$ por km de cada app">${h}</svg>`;
  }
  function graficoArea(rides, hoje, W) {
    const H = 224, L = 50, R = 8, T = 8, B = 26, ih = H - T - B, iw = W - L - R;
    const dias = [];
    for (let k = 13; k >= 0; k--) { const d = new Date(hoje); d.setDate(hoje.getDate() - k); dias.push({ iso: iso(d), label: `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}`, valor: 0 }); }
    rides.forEach((r) => { const d = dias.find((x) => x.iso === r.data); if (d) d.valor += ganhoTotal(r); });
    const max = Math.max(10, ...dias.map((d) => d.valor)), topo = Math.ceil(max / 20) * 20;
    const x = (i) => L + iw * i / (dias.length - 1), y = (v) => T + ih - (v / topo) * ih;
    let h = '<defs><linearGradient id="ir-fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" class="ir-stop-1"/><stop offset="100%" class="ir-stop-2"/></linearGradient></defs>';
    for (let k = 0; k <= 4; k++) {
      const v = topo * k / 4;
      if (k) h += `<line class="ir-grade" x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}"/>`;
      h += `<text class="ir-eixo" x="${L - 6}" y="${y(v) + 4}" text-anchor="end">R$${Math.round(v)}</text>`;
    }
    h += `<line class="ir-base" x1="${L}" x2="${W - R}" y1="${y(0)}" y2="${y(0)}"/>`;
    const linha = dias.map((d, i) => (i ? "L" : "M") + x(i).toFixed(1) + " " + y(d.valor).toFixed(1)).join(" ");
    h += `<path d="${linha} L${x(dias.length - 1)} ${y(0)} L${x(0)} ${y(0)} Z" fill="url(#ir-fill)"/><path class="ir-traco" d="${linha}"/>`;
    dias.forEach((d, i) => { if (i % 3 === 1 || i === dias.length - 1) h += `<text class="ir-eixo ir-eixo-p" x="${x(i)}" y="${H - 8}" text-anchor="middle">${d.label}</text>`; });
    return `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Ganhos nos últimos 14 dias">${h}</svg>`;
  }

  const DICAS = [
    ["Horários", "Picos de demanda costumam valer mais a pena", "Manhã (7h-9h) e fim de tarde/noite (17h-20h) em dias úteis, além de sexta e sábado à noite, geralmente têm mais corridas e preços dinâmicos mais altos. Compare o R$/hora do seu histórico por horário para achar seu próprio padrão."],
    ["Combustível", "Recalcule seu consumo real a cada abastecimento", "O consumo (km/l) muda com trânsito parado, ar-condicionado e carga. Atualize esse número no seu perfil do iRun sempre que abastecer para o lucro líquido ficar preciso."],
    ["Estratégia", "R$/km importa mais que o valor da corrida", "Uma corrida de R$30 em 20km pode valer menos que uma de R$15 em 6km. Use o comparativo de R$/km do painel para decidir se vale aceitar corridas longas de baixo valor."],
    ["Multi-apps", "Ficar logado em mais de um app pode aumentar sua ocupação", "Motoristas que alternam entre apps conforme o comparativo de R$/km e R$/h tendem a reduzir tempo ocioso entre corridas. Registre corridas dos vários apps aqui para saber qual priorizar em cada região e horário."],
    ["Impostos", "Considere o MEI para motorista de aplicativo", "Muitos motoristas se formalizam como MEI (Microempreendedor Individual) para emitir nota, ter acesso a benefícios do INSS e organizar a contabilidade. Guarde seus recibos e o histórico de ganhos do iRun para consultar um contador."],
    ["Segurança", "Confira a avaliação do passageiro antes de aceitar (quando disponível)", "Em apps que mostram a nota do passageiro, poucas corridas com nota muito baixa costumam ter mais chance de problema. Na dúvida, confirme o nome do passageiro antes de iniciar a viagem."],
    ["Manutenção", "Manutenção preventiva custa menos que quebrar na rua", "Pneus calibrados corretamente podem melhorar o consumo em até 3-4%. Troque óleo e filtros no prazo: um carro parado é dinheiro parado."],
  ];

  /* =====================================================================
     MONTAGEM
     ===================================================================== */
  A.irun = function montar(raiz) {
    const hoje = new Date();
    const st = { tela: "dashboard", rides: gerar(hoje), filtro: "todos", excluir: null,
      perfil: { nome: "Marcos", cidade: "Curitiba", veiculo: "carro", consumoKmL: 11, precoCombustivel: 6.19 },
      form: null, aviso: "", colar: false, recibo: "", salvo: false };
    const timers = new Set();
    const depois = (fn, ms) => { const t = setTimeout(() => { timers.delete(t); fn(); }, ms); timers.add(t); };
    const badge = (app) => `<span class="ir-badge ir-cor-${app}">${esc(ROTULO[app])}</span>`;
    const card = (conteudo, extra) => `<div class="ir-card${extra ? " " + extra : ""}">${conteudo}</div>`;
    const NAV = [["dashboard", "Painel", "📊"], ["corridas", "Corridas", "📋"], ["nova", "Registrar", "➕"], ["comunidade", "Comunidade", "📡"], ["dicas", "Dicas", "💡"]];

    raiz.classList.add("irx");
    raiz.innerHTML = `<div class="ir-app">
      <header class="ir-topo"><button type="button" class="ir-logo" data-ir="dashboard"><span class="ir-marca">iR</span>iRun</button>
        <button type="button" class="ir-perfil-link" data-ir="perfil">Perfil</button></header>
      <main class="ir-main" id="ir-main"></main>
      <nav class="ir-nav" aria-label="Seções do iRun">${NAV.map(([id, nm, emo]) =>
        `<button type="button" data-ir="${id}"><span class="ir-nav-ic" aria-hidden="true">${emo}</span>${nm}</button>`).join("")}</nav></div>`;
    const main = raiz.querySelector("#ir-main");
    const largura = () => Math.max(260, main.clientWidth - 32 - 18);

    function telaDashboard() {
      const resumo = resumoPorApp(st.rides), melhor = melhorApp(resumo), total = totalGeral(st.rides);
      if (!st.rides.length) {
        main.innerHTML = `<div class="ir-vazio"><span class="ir-emoji-g">🚗</span><h1 class="ir-h1">Nenhuma corrida registrada ainda</h1>
          <p class="ir-sub">Registre suas corridas do Uber, 99 ou InDriver para ver quanto você está ganhando por km e por hora, e qual app está valendo mais a pena.</p>
          <button type="button" class="ir-btn" data-ir="nova">Registrar primeira corrida</button></div>`;
        return;
      }
      const stat = (rot, val, hint, acc) => `<div class="ir-card ir-stat"><div class="ir-stat-rot">${rot}</div>
        <div class="ir-stat-val ir-acc-${acc}">${val}</div>${hint ? `<div class="ir-stat-hint">${hint}</div>` : ""}</div>`;
      main.innerHTML = `<div class="ir-col ir-gap6">
        <div><h1 class="ir-h1">Olá, ${esc(st.perfil.nome.split(" ")[0])} 👋</h1><p class="ir-sub">Seu resumo de ganhos com base em ${total.corridas} corridas.</p></div>
        ${melhor ? `<div class="ir-melhor"><span class="ir-emoji">🏆</span><p>O app que mais rendeu pra você foi ${badge(melhor.app)}, com ${formatBRL(melhor.rsPorKm)}/km</p></div>` : ""}
        <div class="ir-grade2">${stat("Total ganho", formatBRL(total.valor), `${total.corridas} corridas`, "brand")}${stat("Km rodados", formatKm(total.km), "", "brand")}
          ${stat("R$ por km", formatBRL(total.km ? total.valor / total.km : 0), "", "good")}${stat("R$ por hora", formatBRL(total.min ? total.valor / (total.min / 60) : 0), "", "good")}</div>
        <section><h2 class="ir-h2">Comparativo por app (R$ por km)</h2>${card('<div class="ir-graf" id="ir-g1"></div>', "ir-p2")}</section>
        <section><h2 class="ir-h2">Ganhos nos últimos 14 dias</h2>${card('<div class="ir-graf" id="ir-g2"></div>', "ir-p2")}</section>
        <section><h2 class="ir-h2">Ranking por app</h2><div class="ir-card ir-lista">${[...resumo].sort((a, b) => b.rsPorKm - a.rsPorKm).map((s, i) =>
          `<div class="ir-linha"><div class="ir-fila"><span class="ir-pos">${i + 1}º</span>${badge(s.app)}</div>
           <div class="ir-dir"><div class="ir-forte">${formatBRL(s.rsPorKm)}/km</div><div class="ir-mudo">${s.totalCorridas} corridas · ${formatBRL(s.rsPorHora)}/h</div></div></div>`).join("")}</div></section></div>`;
      main.querySelector("#ir-g1").innerHTML = graficoBarras(resumo, largura());
      main.querySelector("#ir-g2").innerHTML = graficoArea(st.rides, hoje, largura());
    }

    function telaCorridas() {
      const lista = (st.filtro === "todos" ? st.rides : st.rides.filter((r) => r.app === st.filtro)).slice().sort((a, b) => b.data.localeCompare(a.data));
      const p = st.perfil;
      main.innerHTML = `<div class="ir-col ir-gap4">
        <div class="ir-entre"><h1 class="ir-h1">Suas corridas</h1><button type="button" class="ir-link" data-ir="csv"${st.rides.length ? "" : " disabled"}>Exportar CSV</button></div>
        <div class="ir-chips">${["todos", ...APPS].map((f) => `<button type="button" class="ir-chip" data-ir="filtro" data-f="${f}" aria-pressed="${st.filtro === f}">${f === "todos" ? "Todos" : esc(ROTULO[f])}</button>`).join("")}</div>
        ${lista.length ? "" : '<p class="ir-sub">Nenhuma corrida encontrada.</p>'}
        <div class="ir-col ir-gap2">${lista.map((r) => `<div class="ir-card ir-p4">
          <div class="ir-entre ir-mb2">${badge(r.app)}<span class="ir-mudo">${new Date(r.data + "T00:00:00").toLocaleDateString("pt-BR")}</span></div>
          <div class="ir-grade2 ir-txt">
            <div><span class="ir-mudo-t">Ganho: </span><b>${formatBRL(ganhoTotal(r))}</b></div><div><span class="ir-mudo-t">Distância: </span><b>${formatKm(r.distanciaKm)}</b></div>
            <div><span class="ir-mudo-t">R$/km: </span><b>${formatBRL(rsPorKm(r))}</b></div><div><span class="ir-mudo-t">R$/h: </span><b>${formatBRL(rsPorHora(r))}</b></div>
            ${p.consumoKmL && p.precoCombustivel ? `<div class="ir-span2"><span class="ir-mudo-t">Lucro líquido (após combustível): </span><b class="ir-acc-good">${formatBRL(ganhoTotal(r) - custoCombustivel(r.distanciaKm, p))}</b></div>` : ""}
            ${r.observacao ? `<div class="ir-span2 ir-sec">${esc(r.observacao)}</div>` : ""}</div>
          <button type="button" class="ir-excluir" data-ir="excluir" data-id="${r.id}">${st.excluir === r.id ? "Toque de novo para excluir" : "Excluir"}</button></div>`).join("")}</div></div>`;
    }

    function telaNova() {
      const f = st.form || (st.form = { app: "uber", valor: "", gorjeta: "", distanciaKm: "", duracaoMin: "", data: iso(hoje), observacao: "" });
      const campo = (id, rot, ph, mode, req) => `<label class="ir-campo"><span>${rot}</span>
        <input id="ir-${id}" data-campo="${id}" ${mode ? `inputmode="${mode}"` : ""} placeholder="${ph}" value="${esc(f[id])}"${req ? " required" : ""} autocomplete="off"></label>`;
      main.innerHTML = `<div class="ir-col ir-gap5">
        <div><h1 class="ir-h1">Registrar corrida</h1><p class="ir-sub">Cole o texto do recibo do e-mail ou do app para preencher automaticamente, ou digite manualmente.</p></div>
        <div class="ir-card ir-p4">
          <button type="button" class="ir-link ir-link-forte" data-ir="colar">${st.colar ? "Fechar" : "📋 Colar texto do recibo (Uber, 99, InDriver...)"}</button>
          ${st.colar ? `<div class="ir-col ir-gap2 ir-mt3">
            <label class="ir-sr" for="ir-recibo">Texto do recibo</label>
            <textarea id="ir-recibo" rows="6" placeholder="Cole aqui o texto do e-mail/recibo recebido do app...">${esc(st.recibo)}</textarea>
            <div class="ir-fila"><button type="button" class="ir-btn-s" data-ir="extrair">Extrair dados</button>
              <button type="button" class="ir-link" data-ir="exemplo">Usar recibo de exemplo</button></div></div>` : ""}
          ${st.aviso ? `<p class="ir-aviso" role="status">${esc(st.aviso)}</p>` : ""}</div>
        <form class="ir-card ir-p4 ir-col ir-gap4" id="ir-form" novalidate>
          <div class="ir-campo"><span>App</span><div class="ir-apps">${APPS.map((a) =>
            `<button type="button" class="ir-app-b" data-ir="app" data-app="${a}" aria-pressed="${f.app === a}">${esc(ROTULO[a])}</button>`).join("")}</div></div>
          <div class="ir-grade2">${campo("valor", "Valor recebido (R$)", "0,00", "decimal", true)}${campo("gorjeta", "Gorjeta (R$)", "0,00", "decimal")}</div>
          <div class="ir-grade2">${campo("distanciaKm", "Distância (km)", "0,0", "decimal", true)}${campo("duracaoMin", "Duração (min)", "0", "numeric", true)}</div>
          <label class="ir-campo"><span>Data</span><input id="ir-data" data-campo="data" type="date" value="${esc(f.data)}" required></label>
          ${campo("observacao", "Observação (opcional)", "Ex: horário de pico, evento na cidade...", "")}
          <p class="ir-erro" id="ir-erro" role="alert"></p>
          <button type="submit" class="ir-btn">Salvar corrida</button></form></div>`;
    }

    function telaComunidade() {
      const resumo = resumoPorApp(st.rides);
      // Estatística da cidade: no app real é gerada todo dia por uma Cloud Function, só com dados anônimos.
      const cidade = [["uber", 1.79, 41.2, 412], ["99", 1.64, 37.9, 268], ["indriver", 2.05, 39.4, 133]];
      main.innerHTML = `<div class="ir-col ir-gap5">
        <div><h1 class="ir-h1">Comunidade</h1><p class="ir-sub">Estatísticas anônimas de ${esc(st.perfil.cidade)}, combinando dados de todos os motoristas que usam o iRun.</p></div>
        <div class="ir-card ir-lista">${cidade.map(([a, km, h, n]) => `<div class="ir-linha">${badge(a)}
          <div class="ir-dir"><div class="ir-forte">${formatBRL(km)}/km</div><div class="ir-mudo">${formatBRL(h)}/h · ${n} corridas hoje</div></div></div>`).join("")}</div>
        <div><h2 class="ir-h2">Enquanto isso, o seu histórico</h2><div class="ir-card ir-lista">${[...resumo].sort((a, b) => b.rsPorKm - a.rsPorKm).map((s) =>
          `<div class="ir-linha">${badge(s.app)}<div class="ir-dir"><div class="ir-forte">${formatBRL(s.rsPorKm)}/km</div><div class="ir-mudo">${s.totalCorridas} corridas</div></div></div>`).join("")}</div></div></div>`;
    }

    function telaDicas() {
      main.innerHTML = `<div class="ir-col ir-gap5"><div><h1 class="ir-h1">Dicas para motoristas de app</h1>
        <p class="ir-sub">Conteúdo pensado para ajudar você a rodar de forma mais estratégica e lucrativa.</p></div>
        <div class="ir-col ir-gap3">${DICAS.map(([c, t, x]) => `<div class="ir-card ir-p4"><span class="ir-pilula">${c}</span><h3 class="ir-h3">${t}</h3><p class="ir-sec">${x}</p></div>`).join("")}</div></div>`;
    }

    function telaPerfil() {
      const p = st.perfil;
      main.innerHTML = `<div class="ir-col ir-gap5"><div><h1 class="ir-h1">Seu perfil</h1><p class="ir-sub">motorista@example.com</p></div>
        <form class="ir-card ir-p4 ir-col ir-gap4" id="ir-perfil">
          <label class="ir-campo"><span>Cidade</span><input id="ir-cidade" value="${esc(p.cidade)}" autocomplete="off"></label>
          <div class="ir-campo"><span>Veículo</span><div class="ir-grade2">${["carro", "moto"].map((v) =>
            `<button type="button" class="ir-app-b ir-cap" data-ir="veiculo" data-v="${v}" aria-pressed="${p.veiculo === v}">${v}</button>`).join("")}</div></div>
          <label class="ir-campo"><span>Consumo médio (km/l)</span><input id="ir-consumo" inputmode="decimal" value="${esc(String(p.consumoKmL).replace(".", ","))}"></label>
          <label class="ir-campo"><span>Preço do combustível (R$/litro)</span><input id="ir-preco" inputmode="decimal" value="${esc(String(p.precoCombustivel).replace(".", ","))}"></label>
          <button type="submit" class="ir-btn">${st.salvo ? "Salvo ✓" : "Salvar alterações"}</button></form>
        <button type="button" class="ir-excluir ir-sair" data-ir="sair">Sair da conta</button></div>`;
    }

    function render() {
      const atual = st.tela === "perfil" ? null : st.tela;
      raiz.querySelectorAll(".ir-nav button").forEach((b) => {
        if (b.dataset.ir === atual) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current");
      });
      ({ dashboard: telaDashboard, corridas: telaCorridas, nova: telaNova, comunidade: telaComunidade, dicas: telaDicas, perfil: telaPerfil })[st.tela]();
      main.scrollTop = 0;
    }
    const ir = (tela) => { st.tela = tela; st.excluir = null; st.salvo = false; render(); };

    function lerForm() {
      if (!st.form) return;
      main.querySelectorAll("[data-campo]").forEach((i) => { st.form[i.dataset.campo] = i.value; });
    }
    function exportarCSV() {
      const linhas = [["data", "app", "valor", "gorjeta", "distanciaKm", "duracaoMin", "rsPorKm", "rsPorHora", "observacao"],
        ...st.rides.map((r) => [r.data, ROTULO[r.app], r.valor.toFixed(2), (r.gorjeta || 0).toFixed(2), r.distanciaKm.toFixed(1), String(r.duracaoMin), rsPorKm(r).toFixed(2), rsPorHora(r).toFixed(2), r.observacao || ""])];
      const csv = linhas.map((l) => l.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\n");
      const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8;" }));
      const a = document.createElement("a");
      a.href = url; a.download = `irun-corridas-exemplo-${iso(hoje)}.csv`; a.click();
      depois(() => URL.revokeObjectURL(url), 1000);
    }

    function clique(e) {
      const b = e.target.closest("[data-ir]");
      if (!b || !raiz.contains(b)) return;
      const acao = b.dataset.ir;
      if (["dashboard", "corridas", "nova", "comunidade", "dicas", "perfil"].includes(acao)) { ir(acao); return; }
      if (acao === "filtro") { st.filtro = b.dataset.f; st.excluir = null; render(); }
      else if (acao === "excluir") {
        if (st.excluir === b.dataset.id) { st.rides = st.rides.filter((r) => r.id !== b.dataset.id); st.excluir = null; }
        else st.excluir = b.dataset.id;
        const topo = main.scrollTop; render(); main.scrollTop = topo;
      }
      else if (acao === "csv") exportarCSV();
      else if (acao === "colar") { lerForm(); if (st.colar) st.recibo = (main.querySelector("#ir-recibo") || {}).value || st.recibo; st.colar = !st.colar; render(); }
      else if (acao === "exemplo") {
        const d = hoje.toLocaleDateString("pt-BR");
        main.querySelector("#ir-recibo").value = `Uber · Resumo da viagem\n${d} 18:42\nVocê recebeu R$ 27,40\nTarifa base R$ 5,00\nDistância percorrida: 11,3 km\nDuração: 24 min`;
      }
      else if (acao === "extrair") {
        lerForm();
        st.recibo = main.querySelector("#ir-recibo").value;
        if (!st.recibo.trim()) return;
        const r = parseReceipt(st.recibo), f = st.form;
        if (r.appConfianca) f.app = r.app;
        if (r.valor !== null) f.valor = String(r.valor).replace(".", ",");
        if (r.distanciaKm !== null) f.distanciaKm = String(r.distanciaKm).replace(".", ",");
        if (r.duracaoMin !== null) f.duracaoMin = String(r.duracaoMin);
        if (r.data) f.data = r.data;
        const faltam = [];
        if (r.valor === null) faltam.push("valor");
        if (r.distanciaKm === null) faltam.push("distância");
        if (r.duracaoMin === null) faltam.push("duração");
        st.aviso = faltam.length ? `Não encontrei ${faltam.join(", ")} no texto: confira e complete abaixo antes de salvar.`
          : "Consegui identificar os principais dados. Confira antes de salvar.";
        st.colar = false; render();
        if (window.Conquistas) window.Conquistas.ganhar("lab-irun");
      }
      else if (acao === "app") { lerForm(); st.form.app = b.dataset.app; const topo = main.scrollTop; render(); main.scrollTop = topo; }
      else if (acao === "veiculo") { st.perfil.veiculo = b.dataset.v; st.salvo = false; telaPerfil(); }
      else if (acao === "sair") { b.textContent = "Na demonstração não tem conta para sair."; }
    }
    function enviou(e) {
      e.preventDefault();
      if (e.target.id === "ir-form") {
        lerForm();
        const f = st.form, num = (s) => parseFloat(String(s || "").replace(",", ".")) || 0;
        const valor = num(f.valor), km = num(f.distanciaKm), min = parseInt(f.duracaoMin, 10) || 0;
        if (!(valor > 0) || !(km > 0) || !(min > 0) || !f.data) { main.querySelector("#ir-erro").textContent = "Preencha o valor, a distância e a duração."; return; }
        st.rides.push({ id: "n" + Date.now(), app: f.app, valor, gorjeta: num(f.gorjeta), distanciaKm: km, duracaoMin: min, data: f.data,
          observacao: String(f.observacao || "").trim().slice(0, 80) || undefined });
        st.form = null; st.aviso = ""; st.recibo = "";
        if (window.Conquistas) window.Conquistas.ganhar("lab-irun");
        ir("corridas");
      } else if (e.target.id === "ir-perfil") {
        const p = st.perfil, num = (s, d) => parseFloat(String(s).replace(",", ".")) || d;
        p.cidade = main.querySelector("#ir-cidade").value.trim().slice(0, 40) || p.cidade;
        p.consumoKmL = num(main.querySelector("#ir-consumo").value, p.consumoKmL);
        p.precoCombustivel = num(main.querySelector("#ir-preco").value, p.precoCombustivel);
        st.salvo = true; telaPerfil();
      }
    }
    raiz.addEventListener("click", clique);
    raiz.addEventListener("submit", enviou);
    render();

    return function desmontar() {
      timers.forEach(clearTimeout); timers.clear();
      raiz.removeEventListener("click", clique);
      raiz.removeEventListener("submit", enviou);
      raiz.classList.remove("irx");
      raiz.innerHTML = "";
    };
  };
})();
