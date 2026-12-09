/* =========================================================================
   conquistas.js: pequenas conquistas para quem explora as demonstrações.

   Cada demo chama Conquistas.ganhar("id") quando o visitante faz algo que
   vale a pena ver. Um troféu no canto mostra o progresso e, clicado, lista
   o que já foi visto e dá dicas do que falta. O progresso fica salvo só
   neste navegador (localStorage) e nada é enviado a lugar nenhum.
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

  const CHAVE = "conquistas-vv";

  // A ordem segue a da página. A dica aparece enquanto a conquista está bloqueada.
  const LISTA = [
    { id: "ia-rag",             icone: "🔎", titulo: "Pergunta com fonte",        dica: "Na bancada de IA, faça uma pergunta ao currículo." },
    { id: "ia-porteiro",        icone: "🚪", titulo: "Porteiro testado",          dica: "Na bancada de IA, veja o porteiro permitir, perguntar e negar." },
    { id: "ia-mcp",             icone: "🔌", titulo: "Fluente em MCP",            dica: "Na bancada de IA, siga a conversa MCP até o fim." },
    { id: "ia-lora",            icone: "🎛️", titulo: "Rank ajustado",             dica: "Na bancada de IA, mexa no rank do LoRA." },
    { id: "escola-prova",       icone: "📝", titulo: "Prova entregue",            dica: "Faça a prova cronometrada da Escola VLZ." },
    { id: "escola-chat",        icone: "💬", titulo: "Voz na turma",              dica: "Mande uma mensagem no chat da turma, na Escola VLZ." },
    { id: "atento-micropassos", icone: "🪜", titulo: "Um passo de cada vez",       dica: "No Atento, toque numa tarefa para quebrá-la em micropassos." },
    { id: "atento-disjuntor",   icone: "🛡️", titulo: "Disjuntor armado",           dica: "Ative o Disjuntor do Atento." },
    { id: "homelab-casa",       icone: "🏠", titulo: "Em casa",                   dica: "No Homelab, abra o app dentro de casa." },
    { id: "homelab-vpn",        icone: "🚌", titulo: "De qualquer lugar",         dica: "No Homelab, abra o app fora de casa." },
    { id: "homelab-apagao",     icone: "⚡", titulo: "Sobreviveu ao apagão",       dica: "No Homelab, simule um apagão." },
    { id: "homelab-firewall",   icone: "🧱", titulo: "Barrado na porta",          dica: "No Homelab, tente invadir pelo Wi-Fi." },
    { id: "homelab-ia",         icone: "🧠", titulo: "IA sem internet",           dica: "No Homelab, pergunte algo à IA do celular." },
    { id: "lab-naponta",        icone: "💰", titulo: "Contas no lugar",           dica: "No Na Ponta, lance uma despesa pelo botão + ou ensine uma regra ao Técnico." },
    { id: "lab-irun",           icone: "🚗", titulo: "Motorista esperto",         dica: "No iRun, extraia os dados de um recibo em Registrar." },
    { id: "lab-treino",         icone: "🏋️", titulo: "Treino registrado",         dica: "No Treino, finalize um treino com carga registrada." },
    { id: "lab-cont",           icone: "🥗", titulo: "Desafio aceito",            dica: "No Cont, registre uma refeição pela foto." },
    { id: "lab-or1",            icone: "📲", titulo: "Pedido pelo WhatsApp",      dica: "No Claude OR1, mande um pedido começando com Claude:." },
    { id: "lab-escrituras",     icone: "📖", titulo: "Estudo em dia",             dica: "No Estudo das Escrituras, peça a correção de uma resposta." },
    { id: "terminal",           icone: "⌨️", titulo: "Modo terminal",             dica: "Abra o terminal pelo botão >_ do topo." },
    { id: "terminal-sudo",      icone: "🔑", titulo: "Pediu com jeitinho",         dica: "No terminal, experimente o comando sudo." },
    { id: "tema",               icone: "🌗", titulo: "Lado escuro",               dica: "Troque o tema do site no botão do topo." },
  ];

  const ganhas = new Set();
  try {
    JSON.parse(localStorage.getItem(CHAVE) || "[]").forEach((id) => ganhas.add(id));
  } catch { /* sem armazenamento (navegação privada): começa do zero e segue funcionando */ }

  let botao = null, conta = null, dialogo = null, avisos = null, confirmarZerar = false;

  const total = () => LISTA.length;
  const feitas = () => LISTA.filter((c) => ganhas.has(c.id)).length;

  function salvar() {
    try { localStorage.setItem(CHAVE, JSON.stringify([...ganhas])); } catch { /* ignora */ }
  }

  function montar() {
    botao = document.createElement("button");
    botao.type = "button";
    botao.className = "trofeu";
    botao.setAttribute("aria-haspopup", "dialog");
    botao.innerHTML = `<span aria-hidden="true">🏆</span><span class="trofeu-conta"></span>`;
    conta = botao.querySelector(".trofeu-conta");
    botao.addEventListener("click", abrir);

    avisos = document.createElement("div");
    avisos.className = "avisos";
    avisos.setAttribute("role", "status");
    avisos.setAttribute("aria-live", "polite");

    dialogo = document.createElement("dialog");
    dialogo.className = "caixa conquistas";
    dialogo.setAttribute("aria-labelledby", "t-conquistas");
    // Clique no fundo escuro (fora da caixa) fecha, como o Esc.
    dialogo.addEventListener("click", (e) => { if (cliqueFora(e, dialogo)) dialogo.close(); });

    document.body.append(botao, avisos, dialogo);
    atualizarBotao();
  }

  function atualizarBotao() {
    if (!botao) return;
    conta.textContent = `${feitas()}/${total()}`;
    botao.setAttribute("aria-label", `Conquistas: ${feitas()} de ${total()}. Abrir a lista`);
    botao.classList.toggle("trofeu-completo", feitas() === total());
  }

  function abrir() {
    confirmarZerar = false;
    const pct = Math.round((feitas() / total()) * 100);
    dialogo.innerHTML = `
      <div class="caixa-topo">
        <h2 id="t-conquistas">🏆 Conquistas</h2>
        <button type="button" class="caixa-fechar" data-fechar aria-label="Fechar">✕</button>
      </div>
      <p class="conq-resumo">Você explorou <strong>${feitas()} de ${total()}</strong>. Cada demonstração da página esconde uma ou mais.</p>
      <div class="conq-barra" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}" aria-label="Progresso"><i style="width:${pct}%"></i></div>
      <ul class="conq-lista" role="list">
        ${LISTA.map((c) => {
          const ok = ganhas.has(c.id);
          return `<li class="${ok ? "conq-ok" : "conq-falta"}">
            <span class="conq-icone" aria-hidden="true">${ok ? c.icone : "🔒"}</span>
            <span><strong>${ok ? c.titulo : "Ainda escondida"}</strong>
            <small>${ok ? "Conquistada" : "Dica: " + c.dica}</small></span></li>`;
        }).join("")}
      </ul>
      <div class="caixa-rodape">
        <button type="button" class="botao" data-zerar>Zerar o progresso</button>
        ${feitas() === total() ? `<a class="botao botao-forte" href="#contato" data-fechar>Vamos conversar</a>` : ""}
      </div>`;
    dialogo.querySelectorAll("[data-fechar]").forEach((el) => el.addEventListener("click", () => dialogo.close()));
    const zerar = dialogo.querySelector("[data-zerar]");
    zerar.addEventListener("click", () => {
      // Sem confirm(): pede um segundo clique, que funciona em qualquer navegador.
      if (!confirmarZerar) { confirmarZerar = true; zerar.textContent = "Clique de novo para confirmar"; return; }
      ganhas.clear(); salvar(); atualizarBotao(); abrir();
    });
    if (!dialogo.open) dialogo.showModal();
  }

  function avisar(c, final) {
    const el = document.createElement("div");
    el.className = "aviso" + (final ? " aviso-final" : "");
    el.innerHTML = final
      ? `<span aria-hidden="true">🎉</span><span><strong>Você viu tudo!</strong> Obrigado pela visita. Que tal conversarmos? <a href="#contato">Ir para o contato</a></span>`
      : `<span aria-hidden="true">${c.icone}</span><span><small>Conquista</small><strong></strong></span>`;
    if (!final) el.querySelector("strong").textContent = c.titulo;
    avisos.appendChild(el);
    setTimeout(() => { el.classList.add("aviso-saindo"); setTimeout(() => el.remove(), 400); }, final ? 9000 : 3800);
  }

  window.Conquistas = {
    ganhar(id) {
      const c = LISTA.find((x) => x.id === id);
      if (!c || ganhas.has(id)) return;
      ganhas.add(id);
      salvar();
      atualizarBotao();
      if (!avisos) return;
      avisar(c, false);
      if (feitas() === total()) setTimeout(() => avisar(null, true), 900);
    },
    abrir: () => { if (dialogo) abrir(); },
    resumo: () => ({ feitas: feitas(), total: total(),
                     faltam: LISTA.filter((c) => !ganhas.has(c.id)).map((c) => c.dica) }),
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", montar);
  else montar();
})();
