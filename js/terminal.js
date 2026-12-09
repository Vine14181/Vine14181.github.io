/* =========================================================================
   terminal.js: um terminal de brincadeira para navegar pelo currículo.

   Abre pelo botão >_ do topo. Os comandos leem a própria página (seções e
   cartões marcados com data-projeto), então a lista de projetos do terminal
   nunca fica diferente da página. Histórico com as setas, Tab completa.
   ========================================================================= */
(function () {
  "use strict";

  // Fecha só se o clique caiu fora do retângulo da caixa (no fundo escuro).
  // Comparar só e.target fecharia também com clique no espaço entre os itens.
  function cliqueFora(e, caixa) {
    if (e.target !== caixa) return false;
    const r = caixa.getBoundingClientRect();
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
  }

  const PROMPT = "visitante@vine14181:~$";
  let dialogo = null, saida = null, entrada = null;
  const historico = [];
  let posHist = 0;

  const COMANDOS = {
    ajuda: "mostra esta lista",
    sobre: "quem sou eu, em quatro linhas",
    trajetoria: "por onde passei",
    ia: "o que eu sei de IA, com o nível de cada tema",
    projetos: "lista todos os projetos da página",
    abrir: "abrir <número ou nome> leva até o projeto",
    contato: "e-mail, telefone e links",
    conquistas: "quantas demonstrações você já explorou",
    tema: "tema claro ou tema escuro",
    limpar: "limpa a tela",
    sair: "fecha o terminal",
  };

  const SOBRE = [
    "Vinicius Gabriel Prates Vaz, de Curitiba (PR).",
    "Resolvo problemas de operação com automação e software.",
    "Trabalhei cinco anos em logística e produção e liderei uma equipe de seis pessoas no Grupo Boticário.",
    "Hoje curso Análise e Desenvolvimento de Sistemas na Estácio.",
  ];
  const TRAJETORIA = [
    "abr/2019 a nov/2020   Assistente Administrativo na Manserv (cliente Volvo)",
    "jul/2021 a dez/2022   Operador de Produção Documental na Xerox",
    "ago/2023 a mar/2026   Líder Operacional II na Logística de Venda Direta do Grupo Boticário",
    "jan/2026 até hoje     Análise e Desenvolvimento de Sistemas na Estácio",
  ];

  /* ── projetos lidos da página ─────────────────────────────────────── */
  function projetos() {
    return [...document.querySelectorAll("[data-projeto]")].map((el) => ({
      nome: el.dataset.projeto,
      resumo: el.dataset.resumo || "",
      el,
    }));
  }

  /* ── saída ────────────────────────────────────────────────────────── */
  function linha(texto, classe) {
    const p = document.createElement("p");
    if (classe) p.className = classe;
    p.textContent = texto;
    saida.appendChild(p);
  }
  function linhaLink(texto, href) {
    const p = document.createElement("p");
    const a = document.createElement("a");
    a.href = href; a.textContent = texto;
    if (href.startsWith("http")) { a.target = "_blank"; a.rel = "noopener"; }
    p.appendChild(a);
    saida.appendChild(p);
  }
  const rolar = () => { saida.scrollTop = saida.scrollHeight; };

  /* ── comandos ─────────────────────────────────────────────────────── */
  function executar(bruto) {
    const texto = bruto.trim();
    linha(`${PROMPT} ${texto}`, "term-eco");
    if (!texto) return;
    historico.push(texto); posHist = historico.length;

    const [cmd, ...resto] = texto.split(/\s+/);
    const arg = resto.join(" ");
    const c = cmd.toLowerCase();

    if (c === "sudo") {
      linha("[sudo] senha para visitante: ********");
      linha("Brincadeira. Aqui ninguém precisa de senha para me contratar:", "term-ok");
      linhaLink("viniciuspratesvaz@gmail.com", "mailto:viniciuspratesvaz@gmail.com");
      if (window.Conquistas) window.Conquistas.ganhar("terminal-sudo");
    } else if (c === "ajuda" || c === "help" || c === "?") {
      Object.entries(COMANDOS).forEach(([k, v]) => linha(`${k.padEnd(12)}${v}`));
      linha("Tem mais alguns escondidos. Experimente.", "term-dica");
    } else if (c === "sobre" || (c === "cat" && /sobre/.test(arg))) {
      SOBRE.forEach((l) => linha(l));
    } else if (c === "trajetoria" || c === "trajetória" || (c === "cat" && /traj/.test(arg))) {
      TRAJETORIA.forEach((l) => linha(l));
    } else if (c === "ia" || (c === "cat" && /ia/.test(arg))) {
      // Lido dos cartões da seção, para o terminal nunca contar outra história.
      document.querySelectorAll(".ia-cartao").forEach((card) => {
        const t = card.querySelector("h3"), n = card.querySelector(".ia-nivel");
        if (t && n) linha(`${t.textContent.padEnd(20)}${n.textContent.toLowerCase()}`);
      });
      linha('A bancada da seção 03 tem RAG, harness, MCP e LoRA para mexer. Digite "abrir ia".', "term-dica");
    } else if (c === "projetos" || (c === "ls" && /proj/.test(arg))) {
      const lista = projetos();
      lista.forEach((p, i) => linha(`${String(i + 1).padStart(2)}  ${p.nome.padEnd(24)}${p.resumo}`));
      linha(`Digite "abrir 1" ou "abrir ${lista[0] ? lista[0].nome.toLowerCase().split(" ")[0] : "atento"}".`, "term-dica");
    } else if (c === "abrir" || c === "cd") {
      abrirProjeto(arg);
    } else if (c === "contato" || (c === "cat" && /contato/.test(arg))) {
      linhaLink("viniciuspratesvaz@gmail.com", "mailto:viniciuspratesvaz@gmail.com");
      linhaLink("(41) 99573-2179", "tel:+5541995732179");
      linhaLink("linkedin.com/in/vinicius-gpv", "https://www.linkedin.com/in/vinicius-gpv");
      linhaLink("github.com/Vine14181", "https://github.com/Vine14181");
    } else if (c === "conquistas") {
      if (!window.Conquistas) { linha("Conquistas indisponíveis."); return; }
      const r = window.Conquistas.resumo();
      linha(`Você explorou ${r.feitas} de ${r.total}.`, "term-ok");
      r.faltam.slice(0, 3).forEach((d) => linha("Dica: " + d, "term-dica"));
    } else if (c === "tema") {
      const atual = document.documentElement.getAttribute("data-tema") === "escuro" ? "escuro" : "claro";
      const quer = /escuro|dark/.test(arg) ? "escuro" : /claro|light/.test(arg) ? "claro" : (atual === "escuro" ? "claro" : "escuro");
      if (quer !== atual) document.getElementById("tema").click();
      linha(`Tema ${quer}.`, "term-ok");
    } else if (c === "limpar" || c === "clear" || c === "cls") {
      saida.innerHTML = "";
    } else if (c === "sair" || c === "exit" || c === "quit") {
      dialogo.close();
    } else if (c === "ls") {
      linha("sobre.txt   trajetoria.txt   contato.txt   projetos/");
    } else if (c === "cat") {
      linha(arg ? `cat: ${arg}: arquivo não encontrado` : "cat: diga qual arquivo. Experimente: cat sobre.txt");
    } else if (c === "whoami") {
      linha("visitante. Por enquanto.");
    } else if (c === "pwd") {
      linha("/home/visitante/curriculo-do-vinicius");
    } else if (c === "date" || c === "data") {
      linha(new Date().toLocaleString("pt-BR", { dateStyle: "full", timeStyle: "short" }));
    } else if (c === "echo") {
      linha(arg);
    } else if (c === "historico" || c === "history") {
      historico.forEach((h, i) => linha(`${String(i + 1).padStart(3)}  ${h}`));
    } else if (c === "rm") {
      linha("Aqui não se apaga nada sem backup. Regra da casa.", "term-erro");
    } else if (c === "ping") {
      linha("pong. Tudo no ar por aqui.", "term-ok");
    } else if (c === "cafe" || c === "café" || c === "coffee") {
      linha("☕ Servido. Agora sim dá para depurar.");
    } else {
      linha(`comando não encontrado: ${cmd}. Digite ajuda.`, "term-erro");
    }
  }

  function normalizar(s) {
    return s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  }

  function abrirProjeto(arg) {
    const lista = projetos();
    if (!arg) { linha("abrir o quê? Digite projetos para ver a lista.", "term-dica"); return; }
    if (/^ia\b|^bancada/.test(normalizar(arg))) {
      linha("Abrindo IA aplicada...", "term-ok");
      setTimeout(() => { dialogo.close(); document.getElementById("ia").scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" }); }, 350);
      return;
    }
    const n = Number(arg);
    const alvo = Number.isInteger(n) && n >= 1 ? lista[n - 1]
      : lista.find((p) => normalizar(p.nome).includes(normalizar(arg)));
    if (!alvo) { linha(`Não achei "${arg}". Digite projetos para ver a lista.`, "term-erro"); return; }
    linha(`Abrindo ${alvo.nome}...`, "term-ok");
    setTimeout(() => {
      dialogo.close();
      // Projeto do Laboratório: escolhe a aba certa da vitrine (o painel escondido não tem onde rolar).
      if (alvo.el.matches(".vitrine-painel") && window.Vitrine && window.Vitrine.abrir(alvo.el.dataset.app)) return;
      alvo.el.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
    }, 350);
  }

  /* ── montagem ─────────────────────────────────────────────────────── */
  function montar() {
    dialogo = document.createElement("dialog");
    dialogo.className = "caixa terminal";
    dialogo.setAttribute("aria-label", "Terminal do currículo");
    dialogo.innerHTML = `
      <div class="terminal-barra">
        <span class="janela-bolas" aria-hidden="true"><i></i><i></i><i></i></span>
        <span>terminal do currículo</span>
        <button type="button" class="caixa-fechar" aria-label="Fechar o terminal">✕</button>
      </div>
      <div class="terminal-saida" role="log" aria-live="polite"></div>
      <form class="terminal-linha">
        <label for="terminal-entrada">${PROMPT}</label>
        <input id="terminal-entrada" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="send">
      </form>`;
    document.body.appendChild(dialogo);
    saida = dialogo.querySelector(".terminal-saida");
    entrada = dialogo.querySelector("input");

    dialogo.querySelector(".caixa-fechar").addEventListener("click", () => dialogo.close());
    dialogo.addEventListener("click", (e) => { if (cliqueFora(e, dialogo)) dialogo.close(); });
    dialogo.querySelector("form").addEventListener("submit", (e) => {
      e.preventDefault();
      executar(entrada.value);
      entrada.value = "";
      rolar();
    });
    entrada.addEventListener("keydown", (e) => {
      if (e.key === "ArrowUp" && historico.length) {
        e.preventDefault(); posHist = Math.max(0, posHist - 1); entrada.value = historico[posHist];
      } else if (e.key === "ArrowDown" && historico.length) {
        e.preventDefault(); posHist = Math.min(historico.length, posHist + 1); entrada.value = historico[posHist] || "";
      } else if (e.key === "Tab") {
        const v = entrada.value.trim().toLowerCase();
        const achou = Object.keys(COMANDOS).filter((k) => k.startsWith(v));
        if (v && achou.length === 1) { e.preventDefault(); entrada.value = achou[0] + " "; }
      }
    });

    const botao = document.getElementById("abrir-terminal");
    if (botao) botao.addEventListener("click", abrir);
  }

  function abrir() {
    if (!saida.childElementCount) {
      linha("Terminal do currículo. Digite ajuda para ver os comandos.", "term-ok");
      linha('Comece por "projetos" ou "sobre".', "term-dica");
    }
    dialogo.showModal();
    entrada.focus();
    rolar();
    if (window.Conquistas) window.Conquistas.ganhar("terminal");
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", montar);
  else montar();
})();
