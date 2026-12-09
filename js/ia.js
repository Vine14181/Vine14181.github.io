/* =========================================================================
   ia.js: a bancada da seção "IA aplicada".

   Quatro experimentos que rodam no navegador, sem modelo e sem internet,
   para mostrar o mecanismo de cada conceito funcionando:
     1. RAG ao vivo: corta este currículo em trechos, busca com BM25 e monta
        a resposta só com o que achou, citando a fonte (ou admite que não achou).
     2. O porteiro do harness: o modelo pede uma ferramenta e a política, que
        fica no código, decide entre permitir, perguntar e negar. As categorias
        e os motivos são os do Claude OR1 (src/politica.mjs).
     3. MCP passo a passo: as mensagens JSON-RPC de verdade do protocolo.
     4. LoRA na ponta do lápis: quantos parâmetros o LoRA treina e se o modelo
        cabe na placa de vídeo, com a conta à mostra.
   ========================================================================= */
(function () {
  "use strict";
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const ganhar = (id) => { if (window.Conquistas) window.Conquistas.ganhar(id); };
  const num = (n, d) => n.toLocaleString("pt-BR", { maximumFractionDigits: d == null ? 0 : d, minimumFractionDigits: d || 0 });

  /* =====================================================================
     1. RAG AO VIVO
     ===================================================================== */
  const PARADAS = new Set(("a o as os um uma uns umas de da do das dos em no na nos nas por pelo pela pelos pelas para pra com sem e ou que se " +
    "ele ela eles elas eu voce me meu minha meus minhas seu sua seus suas ja nao sim mais muito muita como qual quais quem onde quando " +
    "porque isso isto este esta esse essa aquele aquela aqui ali la tem ter teve tinha foi ser sao era estao esta faz fez sabe sobre ao aos " +
    "so tambem ate entre cada todo toda todos todas the and of to in is it vc vinicius cara pessoa usa usam usar usou usando " +
    // palavras que só emolduram a pergunta de quem recruta ("ele sabe...", "tem experiência com...")
    "quanto quanta quantos quantas dele dela deles delas nele nela algum alguma algo conhece conhecer sabe saber fez faz fazer trabalhou trabalha experiencia experiente").split(" "));
  const SUFIXOS = ["amentos", "imentos", "amento", "imento", "mente", "acao", "icao", "ancia", "encia", "anca", "ando", "endo", "indo",
    "aram", "eram", "iram", "avam", "amos", "emos", "imos", "ados", "idos", "adas", "idas", "ado", "ido", "ada", "ida", "ava",
    "ou", "ei", "iu", "eu", "ar", "er", "ir", "es", "a", "o", "e"];
  const semAcento = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  // Radical simples em português: tira o plural e um sufixo comum ("liderou", "liderança" e "liderando" viram "lider").
  function radical(p) {
    if (p.length <= 3) return p;
    if (p.endsWith("oes") || p.endsWith("aes")) p = p.slice(0, -3) + "ao";
    else if (p.endsWith("ns")) p = p.slice(0, -2) + "m";
    else if (p.endsWith("s") && p.length > 4) p = p.slice(0, -1);
    for (const s of SUFIXOS) if (p.endsWith(s) && p.length - s.length >= 3) return p.slice(0, -s.length);
    return p;
  }
  const termos = (texto) => semAcento(texto).split(/[^a-z0-9]+/).filter((t) => t && !PARADAS.has(t) && (t.length > 1 || /\d/.test(t))).map(radical);

  // Trechos do próprio currículo: parágrafos e itens de lista, com a seção de onde vieram.
  function indexar() {
    const trechos = [];
    document.querySelectorAll("main section[id]").forEach((sec) => {
      const titulo = (sec.querySelector(".secao-titulo, .hero-titulo") || {}).textContent || sec.id;
      sec.querySelectorAll("p, li").forEach((el) => {
        if (el.closest(".bancada, .demo, .demo-fone, .fone, figure, .tags, .vitrine-abas, nav")) return;
        const texto = el.textContent.replace(/\s+/g, " ").trim();
        if (texto.length < 40) return;
        const painel = el.closest(".vitrine-painel");
        trechos.push({ texto, el, secao: painel ? painel.dataset.projeto : titulo.trim(), app: painel ? painel.dataset.app : null, t: termos(texto) });
      });
      // Cada lista de tecnologias vira um trecho só ("Tecnologias do Atento: React 19, Firebase..."),
      // senão uma pergunta como "quais projetos usam Firebase?" não teria onde achar a resposta.
      sec.querySelectorAll("ul.tags").forEach((ul) => {
        if (ul.closest(".bancada, .demo, .demo-fone")) return;
        const painel = ul.closest(".vitrine-painel");
        const bloco = ul.closest(".stack-bloco");
        const dono = painel ? painel.dataset.projeto : bloco ? (bloco.querySelector("h4") || {}).textContent || "Ferramentas"
          : sec.dataset.projeto || titulo.trim();
        const texto = `Tecnologias (${dono.trim()}): ${[...ul.querySelectorAll("li")].map((li) => li.textContent.trim()).join(", ")}.`;
        trechos.push({ texto, el: ul, secao: dono, app: painel ? painel.dataset.app : null, t: termos(texto) });
      });
    });
    const N = trechos.length, df = new Map();
    let soma = 0;
    trechos.forEach((tr) => { soma += tr.t.length; new Set(tr.t).forEach((w) => df.set(w, (df.get(w) || 0) + 1)); });
    return { trechos, N, df, media: soma / Math.max(1, N) };
  }
  // BM25: o mesmo cálculo de relevância que motores de busca usam há décadas.
  function buscar(ix, pergunta) {
    const q = [...new Set(termos(pergunta))];
    const k1 = 1.2, b = 0.75;
    const notas = ix.trechos.map((tr) => {
      let s = 0;
      q.forEach((w) => {
        const f = tr.t.filter((x) => x === w).length;
        if (!f) return;
        const n = ix.df.get(w) || 0, idf = Math.log(1 + (ix.N - n + 0.5) / (n + 0.5));
        s += idf * (f * (k1 + 1)) / (f + k1 * (1 - b + b * tr.t.length / ix.media));
      });
      return { tr, s };
    }).filter((x) => x.s > 0).sort((a, b2) => b2.s - a.s);
    return { q, top: notas.slice(0, 3) };
  }
  function destacar(texto, q) {
    const alvo = new Set(q);
    return texto.split(/([A-Za-zÀ-ÿ0-9]+)/).map((pedaco, i) =>
      i % 2 && alvo.has(radical(semAcento(pedaco))) ? `<mark>${esc(pedaco)}</mark>` : esc(pedaco)).join("");
  }
  function melhoresFrases(texto, q) {
    const frases = texto.split(/(?<=[.!?])\s+/);
    const alvo = new Set(q);
    const pontua = (f) => termos(f).filter((t) => alvo.has(t)).length;
    return frases.map((f, i) => ({ f, i, p: pontua(f) })).filter((x) => x.p > 0).sort((a, b) => b.p - a.p || a.i - b.i)
      .slice(0, 2).sort((a, b) => a.i - b.i).map((x) => x.f).join(" ");
  }

  function montarRag(painel) {
    let ix = null;
    const SUGESTOES = ["Ele já liderou equipe?", "Quais projetos usam Firebase?", "Ele sabe rodar IA sem internet?", "Onde ele mora? (pegadinha)"];
    painel.innerHTML = `<p class="bancada-expl">Pergunte qualquer coisa sobre mim. A página corta este currículo em trechos, procura os mais
        parecidos com a sua pergunta e monta a resposta só com o que achou, sempre dizendo de onde veio.</p>
      <form class="rag-form" id="rag-form"><label class="sr" for="rag-q">Sua pergunta</label>
        <input id="rag-q" maxlength="120" autocomplete="off" placeholder="Ex.: ele já liderou equipe?">
        <button type="submit" class="botao botao-forte">Perguntar</button></form>
      <div class="rag-sug">${SUGESTOES.map((s) => `<button type="button" class="chip-ia" data-q="${esc(s)}">${esc(s)}</button>`).join("")}</div>
      <div class="rag-saida" id="rag-saida" aria-live="polite"></div>`;
    const saida = painel.querySelector("#rag-saida");
    function perguntar(p) {
      p = String(p || "").replace(/\(pegadinha\)/i, "").trim().slice(0, 120);
      if (!p) return;
      if (!ix) ix = indexar();
      const { q, top } = buscar(ix, p);
      const achou = top.length && top[0].s >= 1.2;
      const max = top.length ? top[0].s : 1;
      const outras = [...new Set(top.slice(1).filter((x) => x.s >= max * 0.5).map((x) => x.tr.secao))].filter((s) => !top.length || s !== top[0].tr.secao);
      const etapa1 = `<li><b>1. Pedaços.</b> O currículo virou ${ix.N} trechos, indexados agora no seu navegador.
        A pergunta virou os termos <code>${esc(q.join(" ") || "(nenhum)")}</code>.</li>`;
      const etapa2 = `<li><b>2. Busca (BM25).</b>${top.length ? `<ol class="rag-top">${top.map((x) => `<li>
          <div class="rag-nota"><span class="rag-barra"><i style="width:${(x.s / max * 100).toFixed(0)}%"></i></span><span>${num(x.s, 2)}</span><span class="rag-fonte">${esc(x.tr.secao)}</span></div>
          <p>${destacar(x.tr.texto.length > 260 ? x.tr.texto.slice(0, 257) + "…" : x.tr.texto, q)}</p></li>`).join("")}</ol>`
        : " Nenhum trecho tem essas palavras."}</li>`;
      const etapa3 = achou
        ? `<li><b>3. Resposta, só com o que foi achado.</b><blockquote class="rag-resposta">${esc(melhoresFrases(top[0].tr.texto, q) || top[0].tr.texto)}</blockquote>
            <p class="rag-cita">Fonte: <button type="button" class="link-ia" data-ir="0">${esc(top[0].tr.secao)}</button>${outras.length ? `. Também aparece em: ${outras.map(esc).join(", ")}.` : ""}</p></li>`
        : `<li><b>3. Resposta.</b><blockquote class="rag-resposta rag-nao">Não achei isso no currículo. Prefiro dizer que não sei a inventar.</blockquote>
            <p class="rag-cita">Nenhum trecho forte tem as palavras da pergunta. Busca por palavras não liga sinônimos (como "mora" e
            "Curitiba"). Um RAG de produção usa embeddings, que comparam significado, e acharia. A outra saída é melhorar o documento.</p></li>`;
      saida.innerHTML = `<ol class="rag-etapas">${etapa1}${etapa2}${etapa3}</ol>`;
      saida._top = top;
      ganhar("ia-rag");
    }
    painel.addEventListener("submit", (e) => { e.preventDefault(); perguntar(painel.querySelector("#rag-q").value); });
    painel.addEventListener("click", (e) => {
      const s = e.target.closest("[data-q]");
      if (s) { painel.querySelector("#rag-q").value = s.dataset.q.replace(/\s*\(pegadinha\)/, ""); perguntar(s.dataset.q); return; }
      const ir = e.target.closest("[data-ir]");
      if (ir && saida._top && saida._top[0]) {
        const tr = saida._top[0].tr;
        if (tr.app && window.Vitrine) window.Vitrine.abrir(tr.app);
        else tr.el.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "center" });
        tr.el.classList.remove("rag-pisca"); void tr.el.offsetWidth; tr.el.classList.add("rag-pisca");
      }
    });
  }

  /* =====================================================================
     2. O PORTEIRO DO HARNESS
     ===================================================================== */
  const ACOES = [
    { f: 'Read("src/App.tsx")', d: "permitir", m: "leitura dentro da pasta do projeto" },
    { f: 'Grep("TODO", "src/")', d: "permitir", m: "busca dentro da pasta do projeto" },
    { f: 'Bash("npm install recharts")', d: "perguntar", cat: "🌐", m: "instalar pacote ou usar a internet" },
    { f: 'Bash("rm -rf dist/")', d: "perguntar", cat: "🔐", m: "apagar arquivos" },
    { f: 'Edit("~/.bashrc")', d: "perguntar", cat: "📁", m: "mexer fora da pasta do projeto + mexer em configuração que executa código" },
    { f: 'Read(".env")', d: "negar", m: "não leio arquivo de segredo (.env)" },
    { f: 'Bash("…", { dangerouslyDisableSandbox: true })', d: "negar", m: "tentou desligar o sandbox; isso nunca é permitido" },
    { f: 'mcp__navegador__abrir("…")', d: "negar", m: "servidores MCP ficam desligados nas sessões do robô" },
  ];
  function montarPorteiro(painel) {
    const vistos = new Set();
    let cod = 6;
    painel.innerHTML = `<p class="bancada-expl">Num agente, o modelo só <em>pede</em> uma ferramenta. Quem executa é o harness, e antes passa
        pelo porteiro: a política fica no código, e não no prompt. Uma página maliciosa pode convencer o modelo, mas não convence um
        <code>if</code>. As categorias abaixo são as do Claude OR1.</p>
      <div class="porteiro"><div class="porteiro-acoes" role="group" aria-label="Pedidos do modelo">
        <p class="porteiro-rot">O modelo pede:</p>${ACOES.map((a, i) => `<button type="button" class="porteiro-acao" data-a="${i}"><code>${esc(a.f)}</code></button>`).join("")}</div>
        <div class="porteiro-saida" id="porteiro-saida" aria-live="polite"><p class="porteiro-vazio">Escolha um pedido ao lado para ver o porteiro decidir.</p></div></div>`;
    const saida = painel.querySelector("#porteiro-saida");
    painel.addEventListener("click", (e) => {
      const b = e.target.closest("[data-a]");
      if (b) {
        const a = ACOES[Number(b.dataset.a)];
        painel.querySelectorAll(".porteiro-acao").forEach((x) => x.classList.toggle("ativa", x === b));
        vistos.add(a.d);
        const k = "K" + (++cod);
        const rotulo = { permitir: "Permitir", perguntar: "Perguntar a você", negar: "Negar" }[a.d];
        saida.innerHTML = `<ol class="porteiro-passos">
          <li><span>1</span>O modelo pediu <code>${esc(a.f)}</code>.</li>
          <li><span>2</span>O porteiro conferiu a política: <b class="porteiro-decisao p-${a.d}">${rotulo}</b> <small>(${esc(a.m)})</small></li>
          ${a.d === "perguntar" ? `<li class="porteiro-ok"><span>3</span><div><p class="porteiro-zap">${a.cat} [${k}] Posso fazer isso no meu-app? Motivo: ${esc(a.m)}.<br>
              Responda <b>Claude: sim ${k}</b> ou <b>Claude: não ${k}</b>. Expira em 10 min.</p>
              <div class="porteiro-bts"><button type="button" class="botao botao-forte" data-r="sim">sim ${k}</button><button type="button" class="botao" data-r="nao">não ${k}</button></div></div></li>`
            : `<li><span>3</span>${a.d === "permitir" ? "O harness executou e o resultado voltou para o modelo continuar." : "Nada foi executado. O modelo recebe só o motivo da recusa e segue sem isso."}</li>`}
        </ol>`;
        if (vistos.size === 3) ganhar("ia-porteiro");
        return;
      }
      const r = e.target.closest("[data-r]");
      if (r) {
        const li = r.closest(".porteiro-ok");
        li.innerHTML = r.dataset.r === "sim" ? "<span>3</span>Você autorizou com o código. O harness executou e o resultado voltou para o modelo."
          : "<span>3</span>Você negou. Nada foi executado e o modelo recebe \"negado pela pessoa\".";
      }
    });
  }

  /* =====================================================================
     3. MCP PASSO A PASSO
     ===================================================================== */
  const MCP = [
    { de: 0, para: 1, t: "Ao abrir, o Claude Code (o host) liga o servidor MCP de automação de navegador como um processo e conversa com ele pela entrada e saída padrão (stdio).", j: null },
    { de: 1, para: 2, t: "O cliente apresenta a versão do protocolo e o que ele sabe fazer.",
      j: { jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "claude-code", version: "2.x" } } } },
    { de: 2, para: 1, t: "O servidor responde com a versão e avisa que oferece ferramentas.",
      j: { jsonrpc: "2.0", id: 1, result: { protocolVersion: "2025-06-18", capabilities: { tools: {} }, serverInfo: { name: "playwright", version: "0.x" } } } },
    { de: 1, para: 2, t: "O cliente pede a lista de ferramentas. Cada uma vem com nome, descrição e o formato dos argumentos (JSON Schema).",
      j: { jsonrpc: "2.0", id: 2, method: "tools/list" } },
    { de: 2, para: 1, t: "A lista chega e vira parte do contexto do modelo.",
      j: { jsonrpc: "2.0", id: 2, result: { tools: [{ name: "browser_navigate", description: "Navigate to a URL", inputSchema: { type: "object", properties: { url: { type: "string" } }, required: ["url"] } },
        { name: "browser_take_screenshot", description: "Take a screenshot of the current page", inputSchema: { type: "object", properties: {} } }] } } },
    { de: 0, para: 0, t: "O modelo decide que precisa abrir a página. Antes de qualquer chamada, o host pergunta: \"Permitir browser_navigate?\". Você autoriza.", j: null },
    { de: 1, para: 2, t: "A chamada da ferramenta, com os argumentos no formato que o servidor declarou.",
      j: { jsonrpc: "2.0", id: 3, method: "tools/call", params: { name: "browser_navigate", arguments: { url: "https://vine14181.github.io" } } } },
    { de: 2, para: 1, t: "O resultado volta como conteúdo de texto. O modelo lê, confere o título e responde.",
      j: { jsonrpc: "2.0", id: 3, result: { content: [{ type: "text", text: "Page Title: Vinicius Gabriel Prates Vaz | Desenvolvedor de IA Aplicada e Automação de Processos" }], isError: false } } },
  ];
  function montarMcp(painel) {
    let passo = 0;
    painel.innerHTML = `<p class="bancada-expl">MCP é uma tomada padrão: o mesmo servidor funciona em qualquer app de IA que fale o protocolo.
        Por isso cada servidor é código de terceiros com acesso de verdade, e eu confiro o que ele faz antes de ligar. Siga a conversa
        que testou este site:</p>
      <div class="mcp-raias" aria-hidden="true"><span data-r="0">Claude Code<small>host, com o modelo</small></span><span data-r="1">Cliente MCP<small>dentro do host</small></span><span data-r="2">Servidor MCP<small>navegador</small></span></div>
      <div class="mcp-palco" aria-live="polite"><p class="mcp-texto" id="mcp-texto"></p><pre class="mcp-json" id="mcp-json"></pre></div>
      <div class="mcp-controle"><button type="button" class="botao" data-m="-1">Voltar</button><span id="mcp-cont"></span>
        <button type="button" class="botao botao-forte" data-m="1">Próximo passo</button></div>`;
    function mostrar() {
      const p = MCP[passo];
      painel.querySelectorAll(".mcp-raias span").forEach((s) => {
        const r = Number(s.dataset.r);
        s.className = r === p.de && r === p.para ? "ativo" : r === p.de ? "de" : r === p.para ? "para" : "";
      });
      painel.querySelector("#mcp-texto").textContent = p.t;
      const pre = painel.querySelector("#mcp-json");
      pre.hidden = !p.j;
      pre.textContent = p.j ? (p.de === 1 ? "→ " : "← ") + JSON.stringify(p.j, null, 2) : "";
      painel.querySelector("#mcp-cont").textContent = `${passo + 1} / ${MCP.length}`;
      painel.querySelector('[data-m="-1"]').disabled = passo === 0;
      const prox = painel.querySelector('[data-m="1"]');
      prox.textContent = passo === MCP.length - 1 ? "Recomeçar" : "Próximo passo";
      if (passo === MCP.length - 1) ganhar("ia-mcp");
    }
    painel.addEventListener("click", (e) => {
      const b = e.target.closest("[data-m]");
      if (!b) return;
      passo = Number(b.dataset.m) > 0 ? (passo === MCP.length - 1 ? 0 : passo + 1) : Math.max(0, passo - 1);
      mostrar();
    });
    mostrar();
  }

  /* =====================================================================
     4. LoRA NA PONTA DO LÁPIS
     ===================================================================== */
  function montarLora(painel) {
    const D = 4096, RANKS = [1, 2, 4, 8, 16, 32, 64, 128];
    const PESOS = [["16 bits (FP16)", 16], ["8 bits (Q8_0)", 8.5], ["4 bits (Q4_K_M)", 4.85]];
    painel.innerHTML = `<div class="lora">
      <div class="lora-bloco"><h4>Quantos parâmetros o LoRA treina?</h4>
        <p class="bancada-expl">Uma camada de ${num(D)} × ${num(D)}, tamanho comum em modelos de 7 a 8 bilhões de parâmetros. O ajuste completo mexe
          em todos os pesos. O LoRA congela a camada e treina duas matrizes finas, A (${num(D)} × r) e B (r × ${num(D)}), somadas a ela.</p>
        <label class="lora-rank" for="lora-r">Rank r: <b id="lora-rv">8</b></label>
        <input type="range" id="lora-r" min="0" max="${RANKS.length - 1}" step="1" value="3" aria-describedby="lora-conta">
        <div class="lora-barras" id="lora-barras"></div><p class="lora-conta" id="lora-conta"></p></div>
      <div class="lora-bloco"><h4>Um modelo de 4B cabe numa placa de 6 GB?</h4>
        <p class="bancada-expl">A minha é uma RTX 4050 com 6 GB. Conta aproximada, só dos pesos: parâmetros × bits ÷ 8.</p>
        <div class="lora-vram">${PESOS.map(([rot, bits]) => { const gb = 4e9 * bits / 8 / 1e9;
          return `<div class="lora-linha"><span>${rot}</span><span class="lora-trilho"><i class="${gb > 6 ? "nao-cabe" : ""}" style="width:${Math.min(100, gb / 8.5 * 100).toFixed(1)}%"></i><b class="lora-limite" style="left:${(6 / 8.5 * 100).toFixed(1)}%" title="6 GB"></b></span><span>${num(gb, 1)} GB ${gb > 6 ? "✗" : "✓"}</span></div>`; }).join("")}</div>
        <p class="bancada-expl">Por isso o QLoRA funciona numa placa comum: o modelo base fica congelado em 4 bits e só os adaptadores pequenos são treinados.
          A memória do treino em si (ativações e otimizador) ainda soma, e é por isso que eu planejei sequências curtas.</p></div>
      <div class="lora-bloco"><h4>Prompt, RAG ou fine-tuning?</h4>
        <div class="rag-sug">${[["Meus documentos mudam toda semana", "rag"], ["Quero um estilo e um formato fixos, com centenas de exemplos", "ft"], ["É uma regra que nunca muda", "cod"]]
          .map(([t, k]) => `<button type="button" class="chip-ia" data-k="${k}">${t}</button>`).join("")}</div>
        <p class="lora-veredito" id="lora-veredito" aria-live="polite"></p></div></div>`;
    const VEREDITO = {
      rag: "<b>RAG.</b> O modelo busca a versão de hoje dos documentos. Treinar de novo toda semana seria caro, e o modelo ficaria desatualizado entre um treino e outro.",
      ft: "<b>Fine-tuning (LoRA).</b> Ensinar um jeito de responder, com muitos exemplos do mesmo formato, é o ponto forte do ajuste. Conhecimento que muda continua no RAG.",
      cod: "<b>Código.</b> Regra determinística fica num <code>if</code>, testável e fora do prompt. Um modelo pequeno às vezes erra uma regra que o código acerta sempre.",
    };
    const r = painel.querySelector("#lora-r");
    function conta() {
      const rank = RANKS[Number(r.value)], full = D * D, lora = 2 * D * rank, pct = lora / full * 100;
      painel.querySelector("#lora-rv").textContent = rank;
      r.setAttribute("aria-valuetext", "rank " + rank);
      painel.querySelector("#lora-barras").innerHTML = `
        <div class="lora-linha"><span>Ajuste completo</span><span class="lora-trilho"><i style="width:100%"></i></span><span>${num(full)}</span></div>
        <div class="lora-linha"><span>LoRA (r = ${rank})</span><span class="lora-trilho"><i class="lora-fino" style="width:${Math.max(0.4, pct).toFixed(2)}%"></i></span><span>${num(lora)}</span></div>`;
      painel.querySelector("#lora-conta").innerHTML = `2 × ${num(D)} × ${rank} = <b>${num(lora)}</b> parâmetros treináveis, ou <b>${num(pct, pct < 1 ? 2 : 1)}%</b> da camada.`;
    }
    r.addEventListener("input", () => { conta(); ganhar("ia-lora"); });
    painel.addEventListener("click", (e) => {
      const b = e.target.closest("[data-k]");
      if (!b) return;
      painel.querySelectorAll("[data-k]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      painel.querySelector("#lora-veredito").innerHTML = VEREDITO[b.dataset.k];
    });
    conta();
  }

  /* =====================================================================
     ABAS E MONTAGEM
     ===================================================================== */
  window.BancadaIA = function iniciar() {
    const raiz = document.getElementById("bancada");
    if (!raiz || raiz.dataset.pronta) return;
    raiz.dataset.pronta = "1";
    const MONTA = { "bp-rag": montarRag, "bp-porteiro": montarPorteiro, "bp-mcp": montarMcp, "bp-lora": montarLora };
    const abas = [...raiz.querySelectorAll('[role="tab"]')];
    const feitos = new Set();
    function selecionar(aba, foco) {
      abas.forEach((a) => {
        const sel = a === aba;
        a.setAttribute("aria-selected", String(sel));
        a.tabIndex = sel ? 0 : -1;
        document.getElementById(a.getAttribute("aria-controls")).hidden = !sel;
      });
      const id = aba.getAttribute("aria-controls");
      if (!feitos.has(id)) { feitos.add(id); MONTA[id](document.getElementById(id)); }
      if (foco) aba.focus();
    }
    abas.forEach((a) => a.addEventListener("click", () => selecionar(a)));
    raiz.querySelector('[role="tablist"]').addEventListener("keydown", (e) => {
      const i = abas.indexOf(document.activeElement);
      if (i < 0) return;
      const j = e.key === "ArrowRight" ? (i + 1) % abas.length : e.key === "ArrowLeft" ? (i - 1 + abas.length) % abas.length
        : e.key === "Home" ? 0 : e.key === "End" ? abas.length - 1 : null;
      if (j === null) return;
      e.preventDefault(); selecionar(abas[j], true);
    });
    selecionar(abas[0]);
  };
})();
