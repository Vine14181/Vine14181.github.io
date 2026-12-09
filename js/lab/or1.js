/* =========================================================================
   lab/or1.js: réplica do Claude OR1, o Claude Code comandado pelo WhatsApp.

   As mensagens são as do src/mensagens.mjs do robô (status, pedido de OK
   com código, bloqueio de segredo, parar...), com o mesmo formato do
   WhatsApp: *negrito*, _itálico_ e `código`. A política imita a do
   src/politica.mjs: o que lê segredo é negado, o que usa a internet pede
   autorização com um código de uso único, e a pasta do próprio robô não
   abre pelo WhatsApp. O robô responde pela conta da própria pessoa, por
   isso todas as mensagens saem do lado direito.
   ========================================================================= */
(function () {
  "use strict";
  const A = (window.LabApps = window.LabApps || {});
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  // Formatação do WhatsApp, aplicada depois de escapar (o texto nunca vira HTML).
  const zap = (t) => esc(t)
    .replace(/`([^`\n]+)`/g, "<code>$1</code>")
    .replace(/\*([^*\n]+)\*/g, "<b>$1</b>")
    .replace(/(^|\s)_([^_\n]+)_/g, "$1<i>$2</i>")
    .replace(/\n/g, "<br>");

  const PROJETOS = ["Atento", "Irun", "Na Ponta", "Treino"];
  const sem = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const SUGESTOES = ["Claude: ajuda", "Claude: abre o Irun e me diz quantos arquivos tem", "Claude: instala a biblioteca de gráficos",
                     "Claude: mostra o .env", "Claude: parar", "bom dia, robô"];

  // Textos de src/mensagens.mjs (o travessão das originais virou dois-pontos ou ponto).
  const M = {
    ligado: (h) => `🟢 Claude OR1 ligado (${h}). Mande *Claude: ajuda*.`,
    ajuda: () => ["*Claude OR1: o que dá para mandar*",
      "• *Claude: abre o Atento com opus esforço alto e corrige o login*: começa uma conversa",
      "• *Claude: <pedido>*: continua a conversa atual", "• *Claude: status*: o que está acontecendo",
      "• *Claude: parar*: interrompe a tarefa e esvazia a fila", "• *Claude: modelo sonnet* / *Claude: esforço máximo*",
      "• *Claude: projetos*: lista as pastas", "• *Claude: sim K7* ou *não K7*: responde a um pedido 🔐",
      "• *isso é tudo por hoje*: encerra a conversa",
      "Modelos: opus, sonnet, haiku, fable. Esforço: baixo, médio, alto, muito alto, máximo."].join("\n"),
    vazio: () => 'Mande o pedido depois do "Claude:". Exemplo: *Claude: abre o Irun e me diz quantos arquivos tem*. Tudo que dá para fazer: *Claude: ajuda*.',
    projetos: () => `📂 Projetos:\n${PROJETOS.map((p, i) => `${i + 1}) ${p}`).join("\n")}\nDiga: *Claude: abre o <nome> e <o que fazer>*.`,
    escolha: () => ["❓ Em qual projeto? (não achei o nome no seu pedido)", ...PROJETOS.map((p, i) => `${i + 1}) ${p}`),
      "Responda *Claude: 1* (o número) ou o nome. Eu guardo o seu pedido até lá."].join("\n"),
    proibido: () => "🚫 Esse projeto é o próprio robô e não pode ser aberto pelo WhatsApp (uma instrução maliciosa poderia enfraquecer as regras de segurança dele).",
    recebido: (p, mod, esf, primeira) => primeira ? `⏳ recebido: ${p} · ${mod} · ${esf}` : "⏳ recebido",
    pedidoRede: (cod, p, cmd) => `🌐 [${cod}] O Claude quer usar a internet (\`${cmd}\`) no ${p}.\nResponda *Claude: sim ${cod}* ou *Claude: não ${cod}*. Expira em 10 min.`,
    semCodigo: (cod) => `Preciso do código, para um "sim" atrasado nunca aprovar outra coisa: *Claude: sim ${cod}*`,
    naoAberto: (cod) => `Não há pedido [${cod}] aberto: já foi respondido ou expirou.`,
    registrado: (sim, cod) => sim ? `✅ [${cod}] autorizado.` : `🚫 [${cod}] negado.`,
    bloqueado: (motivo, resumo) => `🚫 Bloqueei: ${motivo}${resumo ? ` (\`${resumo}\`)` : ""}.`,
    parando: () => "⏹️ parando…",
    parado: () => "⏹️ parado. O que já foi feito fica no projeto; a conversa continua (mande o próximo pedido).",
    nadaRodando: () => "Nada rodando agora. (Se havia algo na fila ou esperando resposta, limpei.)",
    configurado: (o) => `✅ ${o} (vale para o próximo pedido).`,
    status: (c, rodando) => c ? `📂 Conversa ativa no *${c.projeto}* (${c.modelo} · ${c.esforco}). ${rodando ? "Tem uma tarefa rodando agora." : "Nada rodando agora."}`
      : "Não há conversa ativa. Comece com *Claude: abre o <projeto> ...* (*Claude: projetos* lista).",
    encerrada: (p) => `✅ Conversa encerrada (*${p}*).\nPara voltar pelo WhatsApp, diga o projeto de novo.`,
  };

  A.or1 = function montar(raiz) {
    const st = { conversa: null, modelo: "Opus", esforco: "alto", pendente: null, rodando: null, guardado: null, seq: 0 };
    const timers = new Set();
    const depois = (fn, ms) => { const t = setTimeout(() => { timers.delete(t); fn(); }, ms); timers.add(t); return t; };
    const agora = () => { const d = new Date(); return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`; };
    const codigo = () => "K" + (7 + st.seq++);

    raiz.classList.add("orx");
    raiz.innerHTML = `<div class="or-app">
      <header class="or-topo"><span class="or-volta" aria-hidden="true">‹</span><span class="or-avatar" aria-hidden="true">🤖</span>
        <span class="or-quem"><b>Claude OR1</b><small>você</small></span><span class="or-pontos" aria-hidden="true">⋮</span></header>
      <div class="or-chat" id="or-chat" role="log" aria-live="polite" aria-label="Mensagens do grupo Claude OR1"><div class="or-dia">Hoje</div></div>
      <div class="or-sug" id="or-sug">${SUGESTOES.map((s, i) => `<button type="button" data-sug="${i}">${esc(s)}</button>`).join("")}</div>
      <form class="or-envio" id="or-form"><label class="or-sr" for="or-msg">Mensagem</label>
        <input id="or-msg" placeholder="Mensagem" autocomplete="off" maxlength="200"><button type="submit" aria-label="Enviar">➤</button></form></div>`;
    const chat = raiz.querySelector("#or-chat");

    function bolha(texto, robo) {
      const b = document.createElement("div");
      b.className = "or-msg";
      b.innerHTML = `<div class="or-txt">${robo ? "<b>Resposta:</b> " : ""}${zap(texto)}</div><span class="or-hora">${agora()} <span class="or-tique">✓✓</span></span>`;
      chat.appendChild(b);
      chat.scrollTop = chat.scrollHeight;
    }
    function nota(texto) {
      const n = document.createElement("div");
      n.className = "or-nota"; n.textContent = texto;
      chat.appendChild(n); chat.scrollTop = chat.scrollHeight;
    }
    const robo = (texto, ms) => depois(() => bolha(texto, true), ms || 700);

    function tarefa(projeto, pedido) {
      const primeira = !st.conversa || st.conversa.projeto !== projeto;
      st.conversa = { projeto, modelo: st.modelo, esforco: st.esforco };
      robo(M.recebido(projeto, st.modelo, st.esforco, primeira), 600);
      const p = sem(pedido);
      if (/instal|npm|pacote|biblioteca/.test(p)) {
        const cod = codigo();
        st.pendente = { cod, projeto };
        robo(M.pedidoRede(cod, projeto, "npm install recharts"), 1700);
        return;
      }
      st.rodando = depois(() => {
        st.rodando = null;
        const resposta = /arquivo/.test(p) && projeto === "Irun"
          ? "O Irun tem 24 arquivos em `src/`: 8 páginas, 7 componentes, 3 de lógica (cálculos, leitor de recibo e slug) e o resto de configuração."
          : `Pronto. Mexi só dentro do ${projeto} e tirei uma cópia de segurança do projeto antes de começar.`;
        bolha(resposta, true);
      }, 2600);
    }

    function interpretar(texto) {
      const t = texto.trim();
      const m = t.match(/^claude\s*:\s*(.*)$/is);
      if (!m) {
        if (/^isso e tudo por hoje/.test(sem(t)) && st.conversa) { robo(M.encerrada(st.conversa.projeto)); st.conversa = null; return; }
        nota("O vigia ignorou: a mensagem não começa com Claude:. Nenhuma IA foi chamada, custo zero.");
        return;
      }
      if (window.Conquistas) window.Conquistas.ganhar("lab-or1");
      const pedido = m[1].trim(), p = sem(pedido);
      if (!pedido) return robo(M.vazio());
      if (p === "ajuda") return robo(M.ajuda());
      if (p === "projetos") return robo(M.projetos());
      if (p === "status") return robo(M.status(st.conversa, !!st.rodando));
      if (p === "parar") {
        if (!st.rodando && !st.pendente) return robo(M.nadaRodando());
        if (st.rodando) { clearTimeout(st.rodando); timers.delete(st.rodando); st.rodando = null; }
        st.pendente = null;
        robo(M.parando(), 400); robo(M.parado(), 1300); return;
      }
      const mm = p.match(/^modelo\s+(opus|sonnet|haiku|fable)$/);
      if (mm) { st.modelo = mm[1][0].toUpperCase() + mm[1].slice(1); return robo(M.configurado("modelo: " + st.modelo)); }
      const me = p.match(/^esforco\s+(baixo|medio|alto|muito alto|maximo)$/);
      if (me) { st.esforco = pedido.split(/\s+/).slice(1).join(" ").toLowerCase(); return robo(M.configurado("esforço: " + st.esforco)); }
      const ok = p.match(/^(sim|nao)(?:\s+(k\d+))?$/);
      if (ok) {
        if (!st.pendente) return robo(M.naoAberto((ok[2] || "?").toUpperCase()));
        if (!ok[2]) return robo(M.semCodigo(st.pendente.cod));
        const cod = ok[2].toUpperCase();
        if (cod !== st.pendente.cod) return robo(M.naoAberto(cod));
        const sim = ok[1] === "sim", proj = st.pendente.projeto;
        st.pendente = null;
        robo(M.registrado(sim, cod), 500);
        robo(sim ? `Instalei o recharts no ${proj} e rodei o build: passou.` : "Tudo bem, não instalei nada. O resto do pedido segue sem a biblioteca.", 1800);
        return;
      }
      // Política: segredo é negado antes de qualquer IA ver o pedido.
      const segredo = pedido.match(/(\.env\b|senha|token|credencia|\.pem\b|id_rsa|chave)/i);
      if (segredo) return robo(M.bloqueado("não leio arquivo de segredo", segredo[1].toLowerCase() === ".env" ? ".env" : segredo[1]));
      if (/claude app|claude or1|robo\b|proprio robo/.test(p)) return robo(M.proibido());
      const escolhaNum = p.match(/^(\d)$/);
      if (escolhaNum && st.guardado) {
        const proj = PROJETOS[Number(escolhaNum[1]) - 1];
        if (!proj) return robo(`Esse número não existe: escolha de 1 a ${PROJETOS.length}, ou diga o nome do projeto.`);
        const g = st.guardado; st.guardado = null; return tarefa(proj, g);
      }
      const citado = PROJETOS.find((x) => p.includes(sem(x)));
      if (citado) return tarefa(citado, pedido);
      if (st.conversa) return tarefa(st.conversa.projeto, pedido);
      st.guardado = pedido;
      robo(M.escolha());
    }

    function enviar(texto) {
      texto = String(texto || "").trim().slice(0, 200);
      if (!texto) return;
      bolha(texto, false);
      interpretar(texto);
    }
    function clique(e) {
      const s = e.target.closest("[data-sug]");
      if (s && raiz.contains(s)) enviar(SUGESTOES[Number(s.dataset.sug)]);
    }
    function enviou(e) {
      if (e.target.id !== "or-form") return;
      e.preventDefault();
      const i = raiz.querySelector("#or-msg");
      enviar(i.value); i.value = "";
    }
    raiz.addEventListener("click", clique);
    raiz.addEventListener("submit", enviou);
    const d = new Date();
    bolha(M.ligado(`${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")} ${agora()}`), true);

    return function desmontar() {
      timers.forEach(clearTimeout); timers.clear();
      raiz.removeEventListener("click", clique);
      raiz.removeEventListener("submit", enviou);
      raiz.classList.remove("orx");
      raiz.innerHTML = "";
    };
  };
})();
