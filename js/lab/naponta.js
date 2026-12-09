/* =========================================================================
   lab/naponta.js: réplica do Na Ponta para Android.

   O app real é uma interface em HTML, CSS e JS dentro de um WebView. Esta
   réplica segue o código dele: a mesma marcação do ui.js (ledger, notice,
   donut, tx...), os gráficos portados do charts.js, as categorias e o mapa
   do Open Finance do data.js e a formatação do core.js. O que muda: os
   lançamentos são inventados, ficam só na memória desta página e os
   assistentes respondem com contas feitas aqui, sem modelo de IA.
   ========================================================================= */
(function () {
  "use strict";
  const A = (window.LabApps = window.LabApps || {});

  const esc = (s) => String(s).replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  /* ── formatação (mesmas regras do core.js) ───────────────────────── */
  function fmtNum(n, dec) {
    dec = dec == null ? 2 : dec;
    const neg = n < 0;
    const s = Math.abs(n).toFixed(dec).split(".");
    s[0] = s[0].replace(/\B(?=(\d{3})+(?!\d))/g, ".");
    return (neg ? "-" : "") + (dec ? s[0] + "," + s[1] : s[0]);
  }
  const fmtBRL = (n) => (n < 0 ? "\u2212" : "") + "R$\u00a0" + fmtNum(Math.abs(n));
  const fmtPct = (x) => fmtNum(x * 100, 1).replace(/,0$/, "") + "%";
  function compact(n) {
    const a = Math.abs(n), s = n < 0 ? "\u2212" : "";
    const f1 = (x) => fmtNum(x, x >= 100 ? 0 : 1).replace(/,0$/, "");
    if (a >= 1e6) return s + "R$ " + f1(a / 1e6) + " mi";
    if (a >= 1e3) return s + "R$ " + f1(a / 1e3) + " mil";
    return s + "R$ " + Math.round(a);
  }
  function niceMax(v) {
    if (v <= 0) return 1;
    const e = Math.pow(10, Math.floor(Math.log10(v))), f = v / e;
    return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * e;
  }

  const MESES = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto",
                 "Setembro", "Outubro", "Novembro", "Dezembro"];
  const MES3 = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];
  const SEMANA = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];
  const MON3 = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

  /* ── dados reais do app (data.js) ─────────────────────────────────── */
  const DESPESAS = {
    "🏠 Moradia": ["Aluguel", "Condomínio", "IPTU", "Manutenção"],
    "🍽️ Alimentação": ["Supermercado", "Restaurantes", "Delivery", "Lanches"],
    "🚗 Transporte": ["Combustível", "Uber/Táxi", "Estacionamento", "Manutenção Veículo", "Transporte Público"],
    "💊 Saúde": ["Plano de Saúde", "Farmácia", "Consultas", "Academia"],
    "📚 Educação": ["Mensalidade", "Livros", "Cursos"],
    "👕 Vestuário": ["Roupas", "Calçados", "Acessórios"],
    "🎮 Lazer": ["Streaming", "Jogos", "Viagens", "Hobbies"],
    "💡 Contas": ["Luz", "Água", "Gás", "Internet", "Telefone"],
    "🐕 Pets": ["Ração", "Veterinário", "Petshop"],
    "💇 Pessoal": ["Cabeleireiro", "Cosméticos", "Cuidados"],
    "📦 Compras": ["Eletrônicos", "Casa", "Presentes"],
    "💳 Financeiro": ["Juros", "Multas", "Taxas Bancárias", "Seguros"],
    "📌 Outros": ["Outros"],
  };
  const RECEITAS = {
    "💰 Salário": ["Salário Principal", "13º", "Férias"],
    "💼 Freelance": ["Projetos", "Consultoria"],
    "📈 Investimentos": ["Dividendos", "Rendimentos", "Juros"],
    "🎁 Presentes": ["Bonificações", "Presentes"],
    "💵 Vendas": ["Vendas"],
    "📌 Outras Receitas": ["Outras"],
  };
  const PAGAMENTOS = ["Pix", "Cartão Crédito", "Cartão Débito", "Dinheiro", "Boleto", "Transferência"];
  // Parte do mapa real "rótulo do banco (Open Finance) → categoria" do data.js.
  const MAPA_PIERRE = {
    "Supermercado": ["🍽️ Alimentação", "Supermercado"],
    "Restaurantes, bares e lanchonetes": ["🍽️ Alimentação", "Restaurantes"],
    "Farmácia": ["💊 Saúde", "Farmácia"],
    "Táxi e transporte privado urbano": ["🚗 Transporte", "Uber/Táxi"],
    "Streaming": ["🎮 Lazer", "Streaming"],
    "Eletricidade": ["💡 Contas", "Luz"],
  };

  // Ícones Lucide (ISC), os mesmos do sprite do app.
  const ICO = {
    "layout-dashboard": '<rect width="7" height="9" x="3" y="3" rx="1"/><rect width="7" height="5" x="14" y="3" rx="1"/><rect width="7" height="9" x="14" y="12" rx="1"/><rect width="7" height="5" x="3" y="16" rx="1"/>',
    "receipt-text": '<path d="M13 16H8"/><path d="M14 8H8"/><path d="M16 12H8"/><path d="M4 3a1 1 0 0 1 1-1 1.3 1.3 0 0 1 .7.2l.933.6a1.3 1.3 0 0 0 1.4 0l.934-.6a1.3 1.3 0 0 1 1.4 0l.933.6a1.3 1.3 0 0 0 1.4 0l.933-.6a1.3 1.3 0 0 1 1.4 0l.934.6a1.3 1.3 0 0 0 1.4 0l.933-.6A1.3 1.3 0 0 1 19 2a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1 1.3 1.3 0 0 1-.7-.2l-.933-.6a1.3 1.3 0 0 0-1.4 0l-.934.6a1.3 1.3 0 0 1-1.4 0l-.933-.6a1.3 1.3 0 0 0-1.4 0l-.933.6a1.3 1.3 0 0 1-1.4 0l-.934-.6a1.3 1.3 0 0 0-1.4 0l-.933.6a1.3 1.3 0 0 1-.7.2 1 1 0 0 1-1-1z"/>',
    "chart-column": '<path d="M3 3v16a2 2 0 0 0 2 2h16"/><path d="M18 17V9"/><path d="M13 17V5"/><path d="M8 17v-3"/>',
    "messages-square": '<path d="M16 10a2 2 0 0 1-2 2H6.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 2 14.286V4a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/><path d="M20 9a2 2 0 0 1 2 2v10.286a.71.71 0 0 1-1.212.502l-2.202-2.202A2 2 0 0 0 17.172 19H10a2 2 0 0 1-2-2v-1"/>',
    "settings": '<path d="M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915"/><circle cx="12" cy="12" r="3"/>',
    "eye": '<path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0"/><circle cx="12" cy="12" r="3"/>',
    "eye-off": '<path d="M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49"/><path d="M14.084 14.158a3 3 0 0 1-4.242-4.242"/><path d="M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143"/><path d="m2 2 20 20"/>',
    "plus": '<path d="M5 12h14"/><path d="M12 5v14"/>',
    "search": '<path d="m21 21-4.34-4.34"/><circle cx="11" cy="11" r="8"/>',
    "sliders-horizontal": '<path d="M10 5H3"/><path d="M12 19H3"/><path d="M14 3v4"/><path d="M16 17v4"/><path d="M21 12h-9"/><path d="M21 19h-5"/><path d="M21 5h-7"/><path d="M8 10v4"/><path d="M8 12H3"/>',
    "x": '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
    "chevron-left": '<path d="m15 18-6-6 6-6"/>',
    "chevron-right": '<path d="m9 18 6-6-6-6"/>',
    "send-horizontal": '<path d="M3.714 3.048a.498.498 0 0 0-.683.627l2.843 7.627a2 2 0 0 1 0 1.396l-2.842 7.627a.498.498 0 0 0 .682.627l18-8.5a.5.5 0 0 0 0-.904z"/><path d="M6 12h16"/>',
    "circle-alert": '<circle cx="12" cy="12" r="10"/><line x1="12" x2="12" y1="8" y2="12"/><line x1="12" x2="12.01" y1="16" y2="16"/>',
    "check": '<path d="M20 6 9 17l-5-5"/>',
    "book-open": '<path d="M12 5v16"/><path d="M20.001 19A2 2 0 0022 17V5a2 2 0 00-1.999-2L16 3.002A5 5 0 0012 5a5 5 0 00-4-2H4a2 2 0 00-2 2v12a2 2 0 001.999 2H8a5 5 0 014 2 5 5 0 014-2z"/>',
    "compass": '<circle cx="12" cy="12" r="10"/><path d="m16.24 7.76-1.804 5.411a2 2 0 0 1-1.265 1.265L7.76 16.24l1.804-5.411a2 2 0 0 1 1.265-1.265z"/>',
    "wrench": '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.106-3.105c.32-.322.863-.22.983.218a6 6 0 0 1-8.259 7.057l-7.91 7.91a1 1 0 0 1-2.999-3l7.91-7.91a6 6 0 0 1 7.057-8.259c.438.12.54.662.219.984z"/>',
    "message-circle": '<path d="M2.992 16.342a2 2 0 0 1 .094 1.167l-1.065 3.29a1 1 0 0 0 1.236 1.168l3.413-.998a2 2 0 0 1 1.099.092 10 10 0 1 0-4.777-4.719"/>',
    "key-round": '<path d="M2.586 17.414A2 2 0 0 0 2 18.828V21a1 1 0 0 0 1 1h3a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h1a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h.172a2 2 0 0 0 1.414-.586l.814-.814a6.5 6.5 0 1 0-4-4z"/><circle cx="16.5" cy="7.5" r=".5" fill="currentColor"/>',
  };
  const ic = (n, cls) => `<svg class="ic${cls ? " " + cls : ""}" viewBox="0 0 24 24" aria-hidden="true">${ICO[n]}</svg>`;

  /* ── datas ─────────────────────────────────────────────────────────── */
  const chave = (y, m, d) => y * 10000 + m * 100 + d;
  function parseData(s) {
    const r = /^(\d{1,2})\/(\d{1,2})\/(\d{4})/.exec(s);
    return r ? { y: +r[3], m: +r[2], d: +r[1], key: chave(+r[3], +r[2], +r[1]) } : null;
  }
  const fmtData = (y, m, d) => `${String(d).padStart(2, "0")}/${String(m).padStart(2, "0")}/${y}`;
  const diasNoMes = (y, m) => new Date(y, m, 0).getDate();
  function deslocaMes(y, m, k) { const dt = new Date(y, m - 1 + k, 1); return { y: dt.getFullYear(), m: dt.getMonth() + 1 }; }

  /* ── lançamentos inventados, sempre relativos à data de hoje ───────── */
  function gerar(hoje) {
    const rows = []; let id = 0;
    function add(y, m, d, tipo, cat, sub, desc, valor, metodo, status) {
      d = Math.max(1, Math.min(diasNoMes(y, m), d));
      rows.push({ ID: String(++id), Data: fmtData(y, m, d), Tipo: tipo, Categoria: cat, Subcategoria: sub,
        "Descrição": desc, Valor: Math.round(valor * 100) / 100, "Método Pagamento": metodo, Status: status || "Pago" });
    }
    const y0 = hoje.getFullYear(), m0 = hoje.getMonth() + 1, d0 = hoje.getDate();
    [1.0, 1.06, 0.94].forEach((f, i) => {
      const { y, m } = deslocaMes(y0, m0, i - 3);
      add(y, m, 5, "Receita", "💰 Salário", "Salário Principal", "Salário", 4800, "Transferência");
      add(y, m, 6, "Despesa", "🏠 Moradia", "Aluguel", "Aluguel do apartamento", 1350, "Pix");
      add(y, m, 6, "Despesa", "🏠 Moradia", "Condomínio", "Condomínio", 420, "Boleto");
      add(y, m, 3, "Despesa", "🍽️ Alimentação", "Supermercado", "Mercado do bairro", 612.4 * f, "Cartão Débito");
      add(y, m, 18, "Despesa", "🍽️ Alimentação", "Supermercado", "Atacarejo", 388.9 * f, "Cartão Crédito");
      add(y, m, 8, "Despesa", "🍽️ Alimentação", "Delivery", "Pedido de comida", 74.5, "Cartão Crédito");
      add(y, m, 22, "Despesa", "🍽️ Alimentação", "Restaurantes", "Almoço de domingo", 96, "Pix");
      add(y, m, 4, "Despesa", "🚗 Transporte", "Combustível", "Posto de combustível", 230 * f, "Cartão Crédito");
      add(y, m, 14, "Despesa", "🚗 Transporte", "Uber/Táxi", "Corrida por aplicativo", 38.7, "Cartão Crédito");
      add(y, m, 2, "Despesa", "🎮 Lazer", "Streaming", "Assinatura de streaming", 39.9, "Cartão Crédito");
      add(y, m, 7, "Despesa", "💡 Contas", "Internet", "Internet fibra", 99.9, "Boleto");
      add(y, m, 12, "Despesa", "💡 Contas", "Luz", "Conta de luz", 148 + i * 21, "Boleto");
      add(y, m, 1, "Despesa", "💊 Saúde", "Academia", "Mensalidade da academia", 109.9, "Cartão Crédito");
      add(y, m, 20, "Despesa", "💊 Saúde", "Farmácia", "Farmácia", 57.3 * f, "Cartão Débito");
      // Sem categoria de propósito: é o que o Técnico aprende a arrumar.
      add(y, m, 16, "Despesa", "📌 Outros", "Outros", "Pix Barbearia do Zé", 45, "Pix");
      if (i === 1) add(y, m, 25, "Receita", "💼 Freelance", "Projetos", "Automação para pequena empresa", 900, "Pix");
      if (i === 2) add(y, m, 28, "Despesa", "📦 Compras", "Eletrônicos", "Fone de ouvido", 189, "Cartão Crédito");
    });
    const atras = (n) => Math.max(1, d0 - n);
    add(y0, m0, atras(4), "Receita", "💰 Salário", "Salário Principal", "Salário", 4800, "Transferência");
    add(y0, m0, atras(3), "Despesa", "🏠 Moradia", "Aluguel", "Aluguel do apartamento", 1350, "Pix");
    add(y0, m0, atras(3), "Despesa", "🏠 Moradia", "Condomínio", "Condomínio", 420, "Boleto", "Pendente");
    add(y0, m0, atras(6), "Despesa", "🍽️ Alimentação", "Supermercado", "Mercado do bairro", 244.96, "Cartão Débito");
    add(y0, m0, atras(5), "Despesa", "🚗 Transporte", "Combustível", "Posto de combustível", 92, "Cartão Crédito");
    add(y0, m0, atras(1), "Despesa", "🍽️ Alimentação", "Delivery", "Pedido de comida", 74.5, "Cartão Crédito");
    add(y0, m0, atras(2), "Despesa", "💡 Contas", "Internet", "Internet fibra", 99.9, "Boleto", "Pendente");
    add(y0, m0, atras(7), "Despesa", "🎮 Lazer", "Streaming", "Assinatura de streaming", 39.9, "Cartão Crédito");
    add(y0, m0, atras(8), "Despesa", "💊 Saúde", "Academia", "Mensalidade da academia", 109.9, "Cartão Crédito");
    add(y0, m0, atras(0), "Despesa", "📌 Outros", "Outros", "Pix Barbearia do Zé", 45, "Pix");
    add(y0, m0, d0 + 6, "Despesa", "📚 Educação", "Mensalidade", "Faculdade", 389, "Boleto", "Pendente");
    return rows;
  }

  /* ── contas (mesmas regras do core.js) ─────────────────────────────── */
  const ehReceita = (r) => r.Tipo === "Receita";
  const ehDespesa = (r) => r.Tipo === "Despesa";
  const noMes = (r, y, m) => { const p = parseData(r.Data); return !!p && p.y === y && p.m === m; };
  function resumo(rows, y, m) {
    let receitas = 0, despesas = 0;
    rows.forEach((r) => { if (!noMes(r, y, m)) return; if (ehReceita(r)) receitas += r.Valor; else if (ehDespesa(r)) despesas += r.Valor; });
    return { receitas, despesas, saldo: receitas - despesas };
  }
  function porCategoria(rows, y, m) {
    const by = {};
    rows.forEach((r) => { if (ehDespesa(r) && noMes(r, y, m)) by[r.Categoria] = (by[r.Categoria] || 0) + r.Valor; });
    return by;
  }
  function ultimosMeses(rows, n, y, m) {
    const out = [];
    for (let k = n - 1; k >= 0; k--) {
      const p = deslocaMes(y, m, -k), s = resumo(rows, p.y, p.m);
      out.push({ y: p.y, m: p.m, mes: MES3[p.m - 1], receitas: s.receitas, despesas: s.despesas, saldo: s.saldo });
    }
    return out;
  }
  const porData = (a, b) => parseData(b.Data).key - parseData(a.Data).key || Number(b.ID) - Number(a.ID);
  const splitCat = (cat) => { const i = cat.indexOf(" "); return i > 0 ? { em: cat.slice(0, i), nm: cat.slice(i + 1) } : { em: "", nm: cat }; };
  const sem = (s) => String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

  /* ── gráficos SVG (portados do charts.js do app) ───────────────────── */
  function donut(segs, o) {
    const size = o.size || 156, th = o.thick || 20, r = (size - th) / 2, cx = size / 2, circ = 2 * Math.PI * r;
    const total = segs.reduce((s, x) => s + x.value, 0) || 1, gap = segs.length > 1 ? 2 : 0;
    let off = 0, h = "";
    segs.forEach((s) => {
      const len = s.value / total * circ;
      h += `<circle class="seg ${s.cls}" cx="${cx}" cy="${cx}" r="${r}" stroke-width="${th}" stroke-dasharray="${Math.max(len - gap, 0.8)} ${circ}" stroke-dashoffset="${-off}" transform="rotate(-90 ${cx} ${cx})"/>`;
      off += len;
    });
    return `<svg class="donut" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" role="img" aria-label="${esc(o.aria || "")}">
      <circle cx="${cx}" cy="${cx}" r="${r}" fill="none" stroke="currentColor" stroke-width="${th}" opacity=".08"/>${h}
      <text x="${cx}" y="${cx - 2}" class="c-total" text-anchor="middle">${esc(o.total || "")}</text>
      <text x="${cx}" y="${cx + 16}" class="c-lbl" text-anchor="middle">${esc(o.label || "")}</text></svg>`;
  }
  function barras(data, o) {
    const W = o.width, H = o.height || 190, L = 52, R = 6, T = 10, B = 26;
    const max = niceMax(Math.max(1, ...data.map((d) => Math.max(d.a, d.b))));
    const ih = H - T - B, iw = W - L - R, y = (v) => T + ih - (v / max) * ih;
    let h = "";
    [0, 0.5, 1].forEach((f) => {
      const yy = y(max * f);
      h += `<line class="${f ? "grid" : "base"}" x1="${L}" x2="${W - R}" y1="${yy}" y2="${yy}"/>`;
      h += `<text x="${L - 8}" y="${yy + 4}" text-anchor="end">${o.hide ? "•••" : esc(compact(max * f))}</text>`;
    });
    const gw = iw / data.length, bw = Math.min(18, gw * 0.28);
    data.forEach((d, i) => {
      const cx = L + gw * i + gw / 2, dim = !d.active ? " dim" : "";
      [[d.a, "b-in", cx - bw - 1.5], [d.b, "b-out", cx + 1.5]].forEach(([v, cls, x]) => {
        const hg = Math.max((v / max) * ih, v > 0 ? 2 : 0);
        if (hg) h += `<rect class="${cls}${dim}" x="${x}" y="${T + ih - hg}" width="${bw}" height="${hg}" rx="${Math.min(4, bw / 3)}"/>`;
      });
      h += `<text x="${cx}" y="${H - 7}" text-anchor="middle"${d.active ? ' class="x-on"' : ""}>${esc(d.label)}</text>`;
      h += `<rect class="hit" x="${L + gw * i}" y="${T}" width="${gw}" height="${ih + B}" data-acao="mes" data-i="${i}" role="button" aria-label="${esc(d.label)}"/>`;
    });
    return `<svg class="chart" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(o.aria || "")}">${h}</svg>`;
  }
  function linha(data, o) {
    const W = o.width, H = o.height || 230, L = 52, R = 18, T = 26, B = 28;
    const vals = []; data.forEach((d) => vals.push(d.receitas, d.despesas, d.saldo));
    const hi = niceMax(Math.max(1, ...vals)), loRaw = Math.min(0, ...vals), lo = loRaw < 0 ? -niceMax(-loRaw) : 0;
    const ih = H - T - B, iw = W - L - R;
    const x = (i) => L + (data.length > 1 ? iw * i / (data.length - 1) : iw / 2);
    const y = (v) => T + ih - ((v - lo) / (hi - lo)) * ih;
    let h = "";
    [lo, (lo + hi) / 2, hi].forEach((v) => {
      h += `<line class="grid" x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}"/>`;
      h += `<text x="${L - 8}" y="${y(v) + 4}" text-anchor="end">${o.hide ? "•••" : esc(compact(v))}</text>`;
    });
    if (lo < 0) h += `<line class="base" x1="${L}" x2="${W - R}" y1="${y(0)}" y2="${y(0)}"/>`;
    const path = (k) => data.map((d, i) => (i ? "L" : "M") + x(i).toFixed(1) + " " + y(d[k]).toFixed(1)).join(" ");
    const base = y(Math.max(lo, 0)).toFixed(1);
    h += `<path class="a-saldo" d="${path("saldo")} L${x(data.length - 1).toFixed(1)} ${base} L${x(0).toFixed(1)} ${base} Z"/>`;
    h += `<path class="l-in" d="${path("receitas")}"/><path class="l-out" d="${path("despesas")}"/><path class="l-saldo" d="${path("saldo")}"/>`;
    data.forEach((d, i) => {
      const anc = i === 0 ? "start" : i === data.length - 1 ? "end" : "middle";
      h += `<circle class="p-saldo" cx="${x(i)}" cy="${y(d.saldo)}" r="4"/>`;
      if (!o.hide) h += `<text x="${x(i)}" y="${y(d.saldo) + (d.saldo < 0 ? 18 : -10)}" class="v-saldo" text-anchor="${anc}">${esc(compact(d.saldo))}</text>`;
      h += `<text x="${x(i)}" y="${H - 8}" text-anchor="${anc}"${d.active ? ' class="x-on"' : ""}>${esc(d.label)}</text>`;
    });
    return `<svg class="chart" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(o.aria || "")}">${h}</svg>`;
  }

  /* ── texto rico dos assistentes: **negrito**, títulos e listas, sempre escapado ── */
  function rich(t) {
    return esc(t).split(/\n{2,}/).map((bloco) => {
      const linhas = bloco.split("\n");
      if (linhas.every((l) => /^[-•] /.test(l))) return "<ul>" + linhas.map((l) => "<li>" + neg(l.slice(2)) + "</li>").join("") + "</ul>";
      if (/^### /.test(bloco)) return "<h3>" + neg(bloco.slice(4)) + "</h3>";
      return "<p>" + neg(bloco).replace(/\n/g, "<br>") + "</p>";
    }).join("");
    function neg(s) { return s.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>"); }
  }

  /* =====================================================================
     MONTAGEM
     ===================================================================== */
  A.naponta = function montar(raiz) {
    const hoje = new Date();
    const T0 = { y: hoje.getFullYear(), m: hoje.getMonth() + 1, d: hoje.getDate() };
    T0.key = chave(T0.y, T0.m, T0.d);
    const ontem = new Date(hoje); ontem.setDate(hoje.getDate() - 1);
    const KEY_ONTEM = chave(ontem.getFullYear(), ontem.getMonth() + 1, ontem.getDate());

    const st = {
      rows: gerar(hoje), tab: "dashboard", ym: { y: T0.y, m: T0.m }, hide: false,
      q: "", soAbertas: false, asst: "advisor", chats: { advisor: [], technician: [], pierre: [] },
      pensando: null, memoria: [], importou: false,
    };
    let proxId = st.rows.length + 1;
    const timers = new Set();
    const depois = (fn, ms) => { const t = setTimeout(() => { timers.delete(t); fn(); }, ms); timers.add(t); };
    const fmtMoney = (n) => st.hide ? "R$\u00a0••••" : fmtBRL(n);
    const sinal = (r) => st.hide ? "R$\u00a0••••" : (ehReceita(r) ? "+" : "\u2212") + fmtBRL(r.Valor);

    raiz.classList.add("npx");
    raiz.innerHTML = `
      <div class="np-app">
        <div class="np-main">
          <header class="topbar"><h1 id="np-titulo">Na Ponta</h1>
            <button type="button" class="icon-btn" data-acao="olho" aria-label="Ocultar valores">${ic("eye")}</button>
            <button type="button" class="icon-btn" data-acao="config" aria-label="Configurações">${ic("settings")}</button>
          </header>
          <div class="view" id="np-view"></div>
          <button type="button" class="fab" data-acao="nova" aria-label="Nova transação">${ic("plus")}</button>
        </div>
        <nav class="tabbar" aria-label="Seções do Na Ponta">
          ${[["dashboard", "Dashboard", "layout-dashboard"], ["transactions", "Transações", "receipt-text"],
             ["reports", "Relatórios", "chart-column"], ["assistants", "Assistentes", "messages-square"]]
            .map(([id, nm, i]) => `<button type="button" class="tab" data-tab="${id}"><span class="tab-ic">${ic(i)}</span>${nm}</button>`).join("")}
        </nav>
        <div class="np-layer" id="np-layer"></div>
        <div class="np-toasts" id="np-toasts" role="status" aria-live="polite"></div>
      </div>`;
    const view = raiz.querySelector("#np-view");
    const layer = raiz.querySelector("#np-layer");
    const fab = raiz.querySelector(".fab");

    function toast(txt) {
      const box = raiz.querySelector("#np-toasts");
      const t = document.createElement("div");
      t.className = "toast"; t.textContent = txt;
      box.appendChild(t);
      depois(() => t.remove(), 2600);
    }
    const largura = () => Math.max(240, Math.floor(view.clientWidth - 36));

    /* ── trechos compartilhados ─────────────────────────────────────── */
    function barraMes() {
      const agora = st.ym.y === T0.y && st.ym.m === T0.m;
      return `<div class="month">
        <button type="button" class="icon-btn" data-acao="mes-ant" aria-label="Mês anterior">${ic("chevron-left")}</button>
        <h2>${MESES[st.ym.m - 1]} ${st.ym.y}</h2>
        <button type="button" class="icon-btn" data-acao="mes-prox" aria-label="Próximo mês">${ic("chevron-right")}</button>
        ${agora ? "" : '<button type="button" class="link-btn today-btn" data-acao="mes-hoje">Mês atual</button>'}</div>`;
    }
    const sec = (titulo, direita, corpo) =>
      `<section class="sec"><div class="sec-head"><h2>${titulo}</h2>${direita || ""}</div>${corpo}</section>`;
    function txRow(r, comData) {
      const sc = splitCat(r.Categoria);
      const meta = r.Status !== "Pago" ? `<span class="st ${r.Status}">${r.Status}</span>`
        : `<span class="tx-meta">${comData ? curta(r.Data) : esc(r["Método Pagamento"])}</span>`;
      return `<button type="button" class="tx" data-acao="detalhe" data-id="${r.ID}">
        <span class="tx-ic" aria-hidden="true">${sc.em || (ehReceita(r) ? "💵" : "📌")}</span>
        <span class="tx-main"><span class="tx-desc">${esc(r["Descrição"] || "(sem descrição)")}</span><span class="tx-sub">${esc(r.Subcategoria || sc.nm)}</span></span>
        <span class="tx-side"><span class="money tx-amt${ehReceita(r) ? " in" : ""}">${sinal(r)}</span>${meta}</span></button>`;
    }
    const curta = (s) => { const p = parseData(s); return p ? p.d + " " + MON3[p.m - 1] : esc(s); };
    function rotuloDia(p) {
      if (p.key === T0.key) return "Hoje";
      if (p.key === KEY_ONTEM) return "Ontem";
      const lbl = SEMANA[new Date(p.y, p.m - 1, p.d).getDay()] + ", " + p.d + " de " + MESES[p.m - 1].toLowerCase();
      return p.y !== T0.y ? lbl + " de " + p.y : lbl;
    }

    /* ── Dashboard ──────────────────────────────────────────────────── */
    function telaDashboard() {
      const { y, m } = st.ym, s = resumo(st.rows, y, m), neg = s.saldo < 0;
      let nota;
      if (!s.receitas && !s.despesas) nota = "Nada lançado em " + MESES[m - 1].toLowerCase() + " ainda.";
      else if (!s.receitas) nota = "Nenhuma receita lançada neste mês.";
      else if (!neg) nota = "Sobraram " + fmtPct(s.saldo / s.receitas) + " do que entrou.";
      else nota = "As despesas passaram as receitas em " + fmtMoney(-s.saldo) + ".";
      const ledger = `<section class="ledger${neg ? " is-neg" : ""}" aria-label="Conta do mês">
        <div class="lg-row"><span class="lg-lbl">Receitas</span><span class="lg-op" aria-hidden="true"></span><span class="lg-num">${fmtMoney(s.receitas)}</span></div>
        <div class="lg-row"><span class="lg-lbl">Despesas</span><span class="lg-op" aria-hidden="true">\u2212</span><span class="lg-num">${fmtMoney(s.despesas)}</span></div>
        <div class="lg-rule" aria-hidden="true"></div>
        <div class="lg-row lg-total"><span class="lg-lbl">Saldo do mês</span><span class="lg-op" aria-hidden="true">${neg ? "\u2212" : ""}</span>
          <span class="lg-mark"><span class="lg-num">${fmtMoney(Math.abs(s.saldo))}</span></span></div>
        <p class="lg-note">${esc(nota)}</p></section>`;

      const abertas = st.rows.filter((r) => ehDespesa(r) && noMes(r, y, m) && r.Status !== "Pago");
      const aviso = abertas.length ? `<button type="button" class="notice" data-acao="abertas">${ic("circle-alert")}
        <span>${abertas.length} ${abertas.length === 1 ? "despesa pendente" : "despesas pendentes"}, somando ${fmtMoney(abertas.reduce((a, r) => a + r.Valor, 0))}</span>${ic("chevron-right")}</button>` : "";

      const by = porCategoria(st.rows, y, m);
      const cats = Object.keys(by).filter((c) => by[c] > 0).sort((a, b) => by[b] - by[a]);
      const total = cats.reduce((a, c) => a + by[c], 0);
      let rosca;
      if (!total) rosca = '<p class="empty-line">Nenhuma despesa neste mês.</p>';
      else {
        const top = cats.slice(0, 5), resto = cats.slice(5), somaResto = resto.reduce((a, c) => a + by[c], 0);
        const segs = top.map((c, i) => ({ value: by[c], cls: "k" + (i + 1) }));
        if (somaResto > 0) segs.push({ value: somaResto, cls: "k0" });
        const li = (rot, v, k) => { const sc = splitCat(rot);
          return `<li><button type="button" data-acao="aba" data-tab="transactions"><span class="dot ${k}" aria-hidden="true"></span>
            <span class="nm">${esc((sc.em ? sc.em + " " : "") + sc.nm)}<span class="pct">${fmtPct(v / total)}</span></span><span class="money vl">${fmtMoney(v)}</span></button></li>`; };
        rosca = `<div class="donut-wrap">${donut(segs, { total: st.hide ? "••••" : compact(total), label: "em despesas", aria: "Despesas por categoria" })}
          <ul class="legend">${top.map((c, i) => li(c, by[c], "k" + (i + 1))).join("")}
          ${resto.length ? li(resto.length === 1 ? resto[0] : "Outras " + resto.length + " categorias", somaResto, "k0") : ""}</ul></div>`;
      }

      const meses = ultimosMeses(st.rows, 6, y, m);
      const grafico = `<div class="np-grafico" data-grafico="barras"></div>
        <div class="keys"><span><i class="sw in"></i>Receitas</span><span><i class="sw out"></i>Despesas</span></div>`;
      const rec = [...st.rows].sort(porData).slice(0, 8);

      view.innerHTML = `<div class="page dash">${barraMes()}${ledger}${aviso}
        ${sec("Despesas por categoria", "", rosca)}
        ${sec("Receitas e despesas", '<span class="muted small">Últimos 6 meses</span>', grafico)}
        ${sec("Transações recentes", '<button type="button" class="link-btn" data-acao="aba" data-tab="transactions">Ver todas</button>',
              "<div>" + rec.map((r) => txRow(r, true)).join("") + "</div>")}</div>`;
      const host = view.querySelector('[data-grafico="barras"]');
      host.innerHTML = barras(meses.map((x, i) => ({ label: x.mes, a: x.receitas, b: x.despesas, active: i === meses.length - 1 })),
        { width: largura(), height: 190, hide: st.hide, aria: "Receitas e despesas dos últimos 6 meses" });
      host._meses = meses;
    }

    /* ── Transações ─────────────────────────────────────────────────── */
    function telaTransacoes(manterBusca) {
      const q = sem(st.q.trim());
      let lista = st.rows.filter((r) => !q || sem(r["Descrição"] + " " + r.Categoria + " " + r.Subcategoria).includes(q));
      if (st.soAbertas) lista = lista.filter((r) => ehDespesa(r) && r.Status !== "Pago");
      lista.sort(porData);
      const saldo = lista.reduce((a, r) => a + (ehReceita(r) ? r.Valor : -r.Valor), 0);
      const grupos = [];
      lista.forEach((r) => {
        const p = parseData(r.Data), g = grupos[grupos.length - 1];
        if (!g || g.key !== p.key) grupos.push({ key: p.key, p, itens: [r] }); else g.itens.push(r);
      });
      const corpo = grupos.map((g) => {
        const soma = g.itens.reduce((a, r) => a + (ehReceita(r) ? r.Valor : -r.Valor), 0);
        return `<div class="day"><span>${esc(rotuloDia(g.p))}</span><span class="money">${st.hide ? "R$\u00a0••••" : (soma > 0 ? "+" : "") + fmtBRL(soma)}</span></div>
          <div>${g.itens.map((r) => txRow(r, false)).join("")}</div>`;
      }).join("");
      const html = `<div class="page"><div class="tx-tools">
          <div class="search-row"><label class="search">${ic("search")}<span class="sr">Buscar</span>
            <input type="search" id="np-busca" placeholder="Buscar descrição, categoria ou valor" value="${esc(st.q)}" autocomplete="off"></label>
            <button type="button" class="filter-btn" data-acao="filtro" aria-label="Só pendentes" aria-pressed="${st.soAbertas}">${ic("sliders-horizontal")}${st.soAbertas ? '<span class="badge">1</span>' : ""}</button></div>
          ${st.soAbertas ? '<div class="active-filters"><button type="button" class="chip removable" data-acao="filtro">Pendentes e atrasadas ' + ic("x") + "</button></div>" : ""}
          <div class="count-line"><span>${lista.length} ${lista.length === 1 ? "transação" : "transações"}</span><span class="money">Saldo ${st.hide ? "R$\u00a0••••" : (saldo > 0 ? "+" : "") + fmtBRL(saldo)}</span></div>
        </div><div id="np-lista">${corpo || '<p class="empty-line">Nada encontrado.</p>'}</div></div>`;
      if (manterBusca) {
        // Só troca a lista: recriar o campo de busca tiraria o foco a cada letra.
        const tmp = document.createElement("div"); tmp.innerHTML = html;
        view.querySelector("#np-lista").replaceWith(tmp.querySelector("#np-lista"));
        view.querySelector(".count-line").replaceWith(tmp.querySelector(".count-line"));
        return;
      }
      view.innerHTML = html;
    }

    /* ── Relatórios ─────────────────────────────────────────────────── */
    function telaRelatorios() {
      const { y, m } = st.ym;
      const meses = ultimosMeses(st.rows, 6, y, m);
      const doMes = st.rows.filter((r) => ehDespesa(r) && noMes(r, y, m)).sort((a, b) => b.Valor - a.Valor).slice(0, 5);
      const by = porCategoria(st.rows, y, m);
      const cats = Object.keys(by).sort((a, b) => by[b] - by[a]);
      const total = cats.reduce((a, c) => a + by[c], 0), max = by[cats[0]] || 1;
      view.innerHTML = `<div class="page">${barraMes()}
        ${sec("Evolução mensal", '<span class="muted small">Últimos 6 meses</span>', '<div class="np-grafico" data-grafico="linha"></div><div class="keys"><span><i class="sw saldo"></i>Saldo</span><span><i class="sw in"></i>Receitas</span><span><i class="sw out"></i>Despesas</span></div>')}
        ${sec("Maiores gastos do mês", "", doMes.length ? '<ol class="rank">' + doMes.map((r, i) =>
          `<li><span class="n">${i + 1}</span><span><span class="d">${esc(r["Descrição"])}</span><br><span class="c">${esc(r.Categoria)}</span></span><span class="money v">${fmtMoney(r.Valor)}</span></li>`).join("") + "</ol>"
          : '<p class="empty-line">Nenhuma despesa neste mês.</p>')}
        ${sec("Despesas por categoria", "", '<div class="hbars">' + cats.map((c) =>
          `<div class="hbar"><div class="top"><span>${esc(c)} <span class="muted small">${fmtPct(by[c] / total)}</span></span><span class="money">${fmtMoney(by[c])}</span></div>
           <div class="track"><div class="fill" style="width:${(by[c] / max * 100).toFixed(1)}%"></div></div></div>`).join("") + "</div>")}</div>`;
      view.querySelector('[data-grafico="linha"]').innerHTML = linha(
        meses.map((x, i) => ({ label: x.mes, receitas: x.receitas, despesas: x.despesas, saldo: x.saldo, active: i === meses.length - 1 })),
        { width: largura(), height: 230, hide: st.hide, aria: "Evolução mensal" });
    }

    /* ── Assistentes ────────────────────────────────────────────────── */
    const ASSIST = {
      advisor: { label: "Conselheiro", icon: "compass", placeholder: "Pergunte sobre suas finanças…",
        sub: "Análises com base nos seus dados reais. Um resumo deles é enviado à IA configurada em Configurações. Não substitui um assessor certificado.",
        welcome: "Olá! Sou seu conselheiro financeiro. Posso analisar seu mês, sugerir estratégias para dívidas e parcelas, e montar um plano de investimentos com base nos seus dados reais.",
        examples: ["Quanto posso investir por mês?", "Qual dívida devo quitar primeiro?"] },
      technician: { label: "Técnico", icon: "wrench", placeholder: "Ensine algo ao Técnico…",
        sub: "Ensine como seus dados devem ser tratados. O Técnico guarda na memória deste aparelho e aplica no app: recategoriza transações, registra recorrências e fatos do seu perfil.",
        welcome: "Sou o Técnico, seu arquiteto de dados. Me diga como interpretar suas finanças e eu guardo e aplico automaticamente. Pode falar naturalmente: eu transformo em regras.",
        examples: ['Todo Pix para a "Barbearia" é Pessoal > Cabeleireiro.', "Considere que trabalho como autônomo e minha renda varia por mês."] },
      pierre: { label: "Pierre", icon: "message-circle", placeholder: "Fale com o Pierre…",
        sub: "Converse sobre seu dinheiro com os dados reais das contas conectadas ao Pierre (Open Finance).",
        welcome: "Oi! Eu sou o Pierre. Tô de olho nas suas contas conectadas. Pode me perguntar em linguagem normal.",
        examples: ["Quanto eu gastei esse mês?", "Como tá minha fatura do cartão?", "Onde meu dinheiro mais foi embora?"] },
    };

    function telaAssistentes() {
      const id = st.asst, a = ASSIST[id], msgs = st.chats[id];
      const ferramenta = id === "advisor"
        ? `<button type="button" class="chip" data-acao="diag"${st.pensando ? " disabled" : ""}>${ic("book-open")}Diagnóstico do mês</button>`
        : id === "technician"
          ? `<button type="button" class="chip" data-acao="memoria">${ic("book-open")}O que já ensinei${st.memoria.length ? " (" + st.memoria.length + ")" : ""}</button>`
          : `<button type="button" class="chip" data-acao="importar"${st.importou ? " disabled" : ""}>${ic("chevron-right")}Importar do Pierre</button>`;
      view.innerHTML = `<div class="chat">
        <div class="chat-top"><div class="seg" role="group" aria-label="Assistente">
          ${Object.keys(ASSIST).map((k) => `<button type="button" data-acao="asst" data-asst="${k}" aria-pressed="${k === id}">${ic(ASSIST[k].icon)}${ASSIST[k].label}</button>`).join("")}</div>
          <p class="chat-sub">${esc(a.sub)}</p><div class="chat-tools">${ferramenta}</div></div>
        <div class="chat-log" id="np-log">
          <div class="msg model"><div class="rich">${rich(a.welcome)}</div>
            ${msgs.length ? "" : '<div class="examples">' + a.examples.map((ex, i) => `<button type="button" class="chip" data-acao="exemplo" data-i="${i}">${esc(ex)}</button>`).join("") + "</div>"}</div>
          ${msgs.map((mm) => mm.role === "user" ? `<div class="msg user"><div class="bubble">${esc(mm.text)}</div></div>`
            : `<div class="msg model"><div class="rich">${rich(mm.text)}</div>${mm.feitos ? '<div class="feitos">' + mm.feitos.map((f) => `<div>${ic("check")}<span>${esc(f)}</span></div>`).join("") + "</div>" : ""}
               <p class="hint">Resposta simulada nesta demonstração, calculada com os números da tela.</p></div>`).join("")}
          ${st.pensando === id ? '<div class="msg model"><div class="thinking" role="status" aria-label="Pensando"><i></i><i></i><i></i></div></div>' : ""}
        </div>
        <form class="composer" id="np-composer"><label class="sr" for="np-ta">Mensagem</label>
          <textarea class="input" id="np-ta" rows="1" placeholder="${esc(a.placeholder)}"></textarea>
          <button type="submit" class="send" aria-label="Enviar">${ic("send-horizontal")}</button></form></div>`;
      const log = view.querySelector("#np-log");
      log.scrollTop = log.scrollHeight;
    }

    function responder(id, texto) {
      const mesAtual = resumo(st.rows, T0.y, T0.m);
      const ant = deslocaMes(T0.y, T0.m, -1), mesAnt = resumo(st.rows, ant.y, ant.m);
      const by = porCategoria(st.rows, T0.y, T0.m);
      const cats = Object.keys(by).sort((a, b) => by[b] - by[a]);
      const t = sem(texto);
      if (id === "advisor") {
        const media = ultimosMeses(st.rows, 4, T0.y, T0.m).slice(0, 3).reduce((a, x) => a + x.saldo, 0) / 3;
        if (/diagnostico/.test(t)) {
          const abertas = st.rows.filter((r) => ehDespesa(r) && noMes(r, T0.y, T0.m) && r.Status !== "Pago");
          const varia = mesAnt.despesas ? (mesAtual.despesas - mesAnt.despesas) / mesAnt.despesas : 0;
          return { text: `### Diagnóstico de ${MESES[T0.m - 1].toLowerCase()}\n\n` +
            `Até hoje entraram **${fmtBRL(mesAtual.receitas)}** e saíram **${fmtBRL(mesAtual.despesas)}**, sobrando **${fmtBRL(mesAtual.saldo)}**.\n\n` +
            `- A maior parte foi para ${cats[0] || "nenhuma categoria"} (${fmtPct((by[cats[0]] || 0) / (mesAtual.despesas || 1))} das despesas).\n` +
            `- Ainda há ${abertas.length} ${abertas.length === 1 ? "conta aberta" : "contas abertas"}, somando ${fmtBRL(abertas.reduce((a, r) => a + r.Valor, 0))}. Reserve esse valor antes de qualquer gasto extra.\n` +
            `- No mês passado as despesas fecharam em ${fmtBRL(mesAnt.despesas)}. Até agora você está ${varia <= 0 ? "abaixo" : "acima"} disso.\n\n` +
            `**Próximo passo:** separe ${fmtBRL(Math.max(0, media * 0.5))} por mês para uma reserva, metade da sobra média dos últimos três meses.` };
        }
        if (/divida|quitar/.test(t)) return { text: "Não encontrei dívida com juros nos seus lançamentos, só contas do mês em aberto. Pague primeiro o que vence antes e o que tem multa (boletos), e deixe o cartão no débito automático para não cair no rotativo." };
        return { text: `Nos últimos três meses sobraram, em média, **${fmtBRL(media)}** por mês. Um começo seguro é investir **${fmtBRL(media * 0.5)}** por mês e deixar o resto como folga até a reserva de emergência chegar a seis meses de despesas.` };
      }
      if (id === "technician") {
        // Sem \b: no JavaScript ele só enxerga letras sem acento, então "\bé" nunca casaria.
        const m = texto.match(/["“]([^"”]{2,40})["”].*?\s(?:é|e|vai para|fica em|para)\s+(?:de\s+|do\s+|da\s+)?([^>.]+?)(?:\s*>\s*([^.]+?))?\s*\.?$/i);
        if (m) {
          const alvo = sem(m[1]), cat = Object.keys(DESPESAS).find((c) => sem(c).includes(sem(m[2]).trim()));
          if (cat) {
            const sub = m[3] && DESPESAS[cat].find((s) => sem(s) === sem(m[3]).trim()) || DESPESAS[cat][0];
            let n = 0;
            st.rows.forEach((r) => { if (ehDespesa(r) && sem(r["Descrição"]).includes(alvo) && r.Categoria !== cat) { r.Categoria = cat; r.Subcategoria = sub; n++; } });
            st.memoria.push(`"${m[1]}" → ${cat} › ${sub}`);
            return { text: `Entendi: tudo com **"${m[1]}"** vai para ${cat} › ${sub}. Guardei a regra e já apliquei nas transações antigas.`,
              feitos: [`Regra guardada: "${m[1]}" → ${cat} › ${sub}`, `${n} ${n === 1 ? "transação recategorizada" : "transações recategorizadas"}`] };
          }
        }
        if (/autonom|renda varia/.test(t)) {
          st.memoria.push("Perfil: autônomo, renda variável");
          return { text: "Anotado. Vou considerar renda variável nas análises: o Conselheiro passa a usar a média dos últimos meses, e não o último salário.", feitos: ["Fato do perfil guardado: autônomo, renda variável"] };
        }
        return { text: 'Não consegui transformar isso em regra. Tente no formato: Todo Pix para a "nome" é Categoria > Subcategoria.' };
      }
      // Pierre
      if (/fatura|cartao/.test(t)) {
        const fat = st.rows.filter((r) => noMes(r, T0.y, T0.m) && r["Método Pagamento"] === "Cartão Crédito").reduce((a, r) => a + r.Valor, 0);
        return { text: `A fatura do cartão está em **${fmtBRL(fat)}** neste mês, contando só o que já entrou no app.` };
      }
      if (/onde|embora|mais/.test(t)) return { text: "Seus maiores gastos do mês:\n\n" + cats.slice(0, 3).map((c) => `- ${c}: ${fmtBRL(by[c])}`).join("\n") };
      return { text: `Neste mês você gastou **${fmtBRL(mesAtual.despesas)}** e recebeu **${fmtBRL(mesAtual.receitas)}**.` };
    }

    function enviar(id, texto, diag) {
      if (!texto.trim() || st.pensando) return;
      st.chats[id].push({ role: "user", text: diag ? "Diagnóstico do mês" : texto });
      st.pensando = id;
      render();
      depois(() => {
        const r = responder(id, texto);
        st.chats[id].push({ role: "model", text: r.text, feitos: r.feitos });
        st.pensando = null;
        if (r.feitos && r.feitos.some((f) => /recategoriz/.test(f))) toast(r.feitos[1] + ".");
        if (window.Conquistas) window.Conquistas.ganhar("lab-naponta");
        if (st.tab === "assistants") render();
      }, diag ? 1400 : 900);
    }

    function importarPierre() {
      if (st.importou) return;
      st.importou = true;
      toast("Buscando transações dos seus bancos…");
      depois(() => {
        const feed = [["Farmácia", "Drogaria", 38.9], ["Streaming", "Assinatura de música", 21.9],
                      ["Restaurantes, bares e lanchonetes", "Lanchonete", 32.5], ["Táxi e transporte privado urbano", "Corrida por aplicativo", 27.4]];
        feed.forEach(([rot, desc, v], i) => {
          const [cat, sub] = MAPA_PIERRE[rot];
          const d = Math.max(1, T0.d - i);
          st.rows.push({ ID: String(proxId++), Data: fmtData(T0.y, T0.m, d), Tipo: "Despesa", Categoria: cat, Subcategoria: sub,
            "Descrição": desc, Valor: v, "Método Pagamento": "Cartão Crédito", Status: "Pago" });
        });
        st.chats.pierre.push({ role: "model", text: "Importei 4 transações das contas conectadas. Cada uma chegou com o rótulo do banco e virou categoria pelo mapa do app:\n\n" +
          feed.map(([rot]) => `- ${rot} → ${MAPA_PIERRE[rot].join(" › ")}`).join("\n"),
          feitos: ["4 transações importadas", "1 transferência interna ignorada"] });
        toast("4 transações importadas, 1 transferência interna ignorada.");
        if (window.Conquistas) window.Conquistas.ganhar("lab-naponta");
        if (st.tab === "assistants") render();
      }, 1200);
    }

    /* ── folhas (nova transação, detalhe, memória, configurações) ───── */
    function abrirFolha(titulo, corpo, rodape) {
      layer.innerHTML = `<div class="scrim" data-acao="fechar"></div>
        <div class="sheet" role="dialog" aria-modal="true" aria-label="${esc(titulo)}"><div class="grip"></div>
          <div class="sheet-head"><h2>${esc(titulo)}</h2><button type="button" class="icon-btn" data-acao="fechar" aria-label="Fechar">${ic("x")}</button></div>
          <div class="sheet-body">${corpo}</div>${rodape ? '<div class="sheet-foot">' + rodape + "</div>" : ""}</div>`;
      requestAnimationFrame(() => { layer.querySelector(".scrim").classList.add("in"); layer.querySelector(".sheet").classList.add("in"); });
    }
    function fecharFolha() {
      const s = layer.querySelector(".sheet"), sc = layer.querySelector(".scrim");
      if (!s) return;
      s.classList.remove("in"); sc.classList.remove("in");
      depois(() => { layer.innerHTML = ""; }, 260);
    }

    let form = null;
    function folhaNova() {
      form = { tipo: "Despesa", cat: "", sub: "", dia: "Hoje", pag: "Pix", status: "Pago" };
      abrirFolha("Nova transação", corpoNova(), '<button type="button" class="btn primary block" data-acao="salvar">Salvar transação</button>');
    }
    function corpoNova() {
      const cats = form.tipo === "Despesa" ? DESPESAS : RECEITAS;
      const chips = (lista, campo) => '<div class="chips">' + lista.map((v) =>
        `<button type="button" class="chip" data-acao="campo" data-campo="${campo}" data-valor="${esc(v)}" aria-pressed="${form[campo] === v}">${esc(v)}</button>`).join("") + "</div>";
      return `<div class="seg" role="group" aria-label="Tipo">
          ${["Despesa", "Receita"].map((t) => `<button type="button" data-acao="tipo" data-valor="${t}" aria-pressed="${form.tipo === t}">${t}</button>`).join("")}</div>
        <div class="field"><span class="lbl">Valor</span><label class="amount${form.tipo === "Receita" ? " is-in" : ""}"><span class="cur">R$</span>
          <input id="np-valor" inputmode="decimal" placeholder="0,00" autocomplete="off" aria-label="Valor"></label></div>
        <div class="field"><label class="lbl" for="np-desc">Descrição</label><input class="input" id="np-desc" placeholder="Ex.: almoço no restaurante" autocomplete="off"></div>
        <div class="field"><span class="lbl">Categoria</span><div class="cat-grid">
          ${Object.keys(cats).map((c) => { const sc = splitCat(c);
            return `<button type="button" class="cat" data-acao="campo" data-campo="cat" data-valor="${esc(c)}" aria-pressed="${form.cat === c}"><span class="em">${sc.em}</span>${esc(sc.nm)}</button>`; }).join("")}</div></div>
        ${form.cat ? '<div class="field"><span class="lbl">Subcategoria</span>' + chips(cats[form.cat], "sub") + "</div>" : ""}
        <div class="field"><span class="lbl">Data</span>${chips(["Hoje", "Ontem"], "dia")}</div>
        <div class="field"><span class="lbl">Pagamento</span>${chips(PAGAMENTOS, "pag")}</div>
        <div class="field"><span class="lbl">Status</span>${chips(["Pago", "Pendente", "Atrasado"], "status")}</div>
        <p class="err" id="np-err" role="alert"></p>`;
    }
    function redesenharNova() {
      const body = layer.querySelector(".sheet-body");
      const v = body.querySelector("#np-valor").value, d = body.querySelector("#np-desc").value, top = body.scrollTop;
      body.innerHTML = corpoNova();
      body.querySelector("#np-valor").value = v; body.querySelector("#np-desc").value = d; body.scrollTop = top;
    }
    function salvarNova() {
      const body = layer.querySelector(".sheet-body");
      const valor = parseFloat(body.querySelector("#np-valor").value.replace(/\./g, "").replace(",", ".")) || 0;
      const err = body.querySelector("#np-err");
      if (!(valor > 0)) { err.textContent = "Informe um valor maior que zero."; return; }
      if (!form.cat) { err.textContent = "Escolha uma categoria."; return; }
      const dt = form.dia === "Hoje" ? hoje : ontem;
      const desc = body.querySelector("#np-desc").value.trim().slice(0, 80);
      st.rows.push({ ID: String(proxId++), Data: fmtData(dt.getFullYear(), dt.getMonth() + 1, dt.getDate()), Tipo: form.tipo,
        Categoria: form.cat, Subcategoria: form.sub || (form.tipo === "Despesa" ? DESPESAS : RECEITAS)[form.cat][0],
        "Descrição": desc || splitCat(form.cat).nm, Valor: Math.round(valor * 100) / 100, "Método Pagamento": form.pag, Status: form.status });
      st.ym = { y: T0.y, m: T0.m };
      fecharFolha(); toast("Transação salva."); render();
      if (window.Conquistas) window.Conquistas.ganhar("lab-naponta");
    }
    function folhaDetalhe(idRow) {
      const r = st.rows.find((x) => x.ID === idRow); if (!r) return;
      const sc = splitCat(r.Categoria);
      abrirFolha("Transação", `<div class="detail-head"><span class="tx-ic" aria-hidden="true">${sc.em || "📌"}</span><h3>${esc(r["Descrição"])}</h3></div>
        <p class="detail-amt${ehReceita(r) ? " in" : ""}">${sinal(r)}</p>
        <dl class="dl">${[["Data", r.Data], ["Tipo", r.Tipo], ["Categoria", r.Categoria], ["Subcategoria", r.Subcategoria], ["Pagamento", r["Método Pagamento"]], ["Status", r.Status]]
          .map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>`,
        (r.Status !== "Pago" ? `<button type="button" class="btn primary" data-acao="pagar" data-id="${r.ID}">${ic("check")}Marcar como paga</button>` : "") +
        `<button type="button" class="btn danger" data-acao="excluir" data-id="${r.ID}">Excluir</button>`);
    }
    function folhaMemoria() {
      abrirFolha("O que já ensinei", st.memoria.length
        ? '<div class="mem-group">' + st.memoria.map((m) => `<div class="mem-item">${ic("check")}<span>${esc(m)}</span></div>`).join("") + "</div>"
        : '<p class="empty-line">Nada ainda. Ensine uma regra ao Técnico, por exemplo sobre a barbearia.</p>');
    }
    function folhaConfig() {
      abrirFolha("Configurações", `
        <div class="card"><h3>${ic("key-round")}Inteligência artificial</h3>
          <p class="desc">Opcional: só os assistentes (Conselheiro, Técnico e Pierre) usam. As chaves ficam criptografadas no Android Keystore deste celular e só são enviadas ao serviço de cada uma.</p>
          <span class="state">Nenhuma chave nesta demonstração</span></div>
        <div class="card"><h3>Pierre (Open Finance)</h3>
          <p class="desc">Opcional. Mostra os saldos e importa as transações dos bancos que você conectou no Pierre.</p></div>
        <div class="card"><h3>Seus dados</h3>
          <p class="desc">Ficam só neste celular. O backup gera um arquivo .json onde você escolher; restaurar junta com o que já existe, sem apagar nada.</p></div>
        <p class="about">Na Ponta · réplica para o currículo, sem rede e sem chaves</p>`);
    }

    /* ── render e eventos ───────────────────────────────────────────── */
    const TITULOS = { dashboard: "Na Ponta", transactions: "Transações", reports: "Relatórios", assistants: "Assistentes" };
    function render(manterRolagem) {
      const topo = manterRolagem ? view.scrollTop : 0;
      raiz.querySelector("#np-titulo").textContent = TITULOS[st.tab];
      raiz.querySelectorAll(".tab").forEach((b) => {
        if (b.dataset.tab === st.tab) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current");
      });
      const olho = raiz.querySelector('[data-acao="olho"]');
      olho.innerHTML = ic(st.hide ? "eye-off" : "eye");
      olho.setAttribute("aria-label", st.hide ? "Mostrar valores" : "Ocultar valores");
      fab.hidden = st.tab === "assistants";
      view.classList.toggle("fixed", st.tab === "assistants");
      if (st.tab === "dashboard") telaDashboard();
      else if (st.tab === "transactions") telaTransacoes();
      else if (st.tab === "reports") telaRelatorios();
      else telaAssistentes();
      if (st.tab !== "assistants") view.scrollTop = topo;
    }

    function clique(e) {
      const b = e.target.closest("[data-acao], [data-tab]");
      if (!b || !raiz.contains(b)) return;
      const acao = b.dataset.acao;
      if (!acao && b.dataset.tab) { st.tab = b.dataset.tab; render(); return; }
      switch (acao) {
        case "aba": st.tab = b.dataset.tab; render(); break;
        case "olho": st.hide = !st.hide; render(true); break;
        case "config": folhaConfig(); break;
        case "nova": folhaNova(); break;
        case "mes-ant": st.ym = deslocaMes(st.ym.y, st.ym.m, -1); render(true); break;
        case "mes-prox": st.ym = deslocaMes(st.ym.y, st.ym.m, 1); render(true); break;
        case "mes-hoje": st.ym = { y: T0.y, m: T0.m }; render(true); break;
        case "mes": {
          const host = b.closest(".np-grafico"), mm = host && host._meses && host._meses[Number(b.dataset.i)];
          if (mm) { st.ym = { y: mm.y, m: mm.m }; render(true); }
          break;
        }
        case "abertas": st.soAbertas = true; st.q = ""; st.tab = "transactions"; render(); break;
        case "filtro": st.soAbertas = !st.soAbertas; render(); break;
        case "detalhe": folhaDetalhe(b.dataset.id); break;
        case "pagar": {
          const r = st.rows.find((x) => x.ID === b.dataset.id);
          if (r) { r.Status = "Pago"; fecharFolha(); toast("Marcada como paga."); render(true);
            if (window.Conquistas) window.Conquistas.ganhar("lab-naponta"); }
          break;
        }
        case "excluir": st.rows = st.rows.filter((x) => x.ID !== b.dataset.id); fecharFolha(); toast("Transação excluída."); render(true); break;
        case "fechar": fecharFolha(); break;
        case "tipo": form.tipo = b.dataset.valor; form.cat = ""; form.sub = ""; redesenharNova(); break;
        case "campo": form[b.dataset.campo] = b.dataset.valor; if (b.dataset.campo === "cat") form.sub = ""; redesenharNova(); break;
        case "salvar": salvarNova(); break;
        case "asst": st.asst = b.dataset.asst; render(); break;
        case "exemplo": enviar(st.asst, ASSIST[st.asst].examples[Number(b.dataset.i)], false); break;
        case "diag": enviar("advisor", "Diagnóstico completo do mês, por favor.", true); break;
        case "memoria": folhaMemoria(); break;
        case "importar": importarPierre(); render(); break;
      }
    }
    function digitou(e) {
      if (e.target.id === "np-busca") { st.q = e.target.value; telaTransacoes(true); }
    }
    function enviou(e) {
      if (e.target.id !== "np-composer") return;
      e.preventDefault();
      const ta = raiz.querySelector("#np-ta");
      const txt = ta.value.trim().slice(0, 300);
      if (txt) enviar(st.asst, txt, false);
    }
    function tecla(e) {
      if (e.key === "Escape" && layer.querySelector(".sheet")) { e.stopPropagation(); fecharFolha(); }
      if (e.key === "Enter" && !e.shiftKey && e.target.id === "np-ta") { e.preventDefault(); raiz.querySelector("#np-composer").requestSubmit(); }
    }
    raiz.addEventListener("click", clique);
    raiz.addEventListener("input", digitou);
    raiz.addEventListener("submit", enviou);
    raiz.addEventListener("keydown", tecla);
    render();

    return function desmontar() {
      timers.forEach(clearTimeout); timers.clear();
      raiz.removeEventListener("click", clique);
      raiz.removeEventListener("input", digitou);
      raiz.removeEventListener("submit", enviou);
      raiz.removeEventListener("keydown", tecla);
      raiz.classList.remove("npx");
      raiz.innerHTML = "";
    };
  };
})();
