/* =========================================================================
   laboratorio.js: a vitrine dos outros projetos.

   Os cartões estão no HTML (a página funciona e é indexada sem JavaScript).
   Aqui entram os filtros por assunto e a caixa que abre a "versão de bolso"
   de cada projeto. As demos ficam em demos-lab.js e se registram em
   window.LabDemos[id] = function (elemento) { ...; return desmontar; }.
   ========================================================================= */
(function () {
  "use strict";

  // Fecha só se o clique caiu fora do retângulo da caixa (no fundo escuro).
  function cliqueFora(e, caixa) {
    if (e.target !== caixa) return false;
    const r = caixa.getBoundingClientRect();
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
  }

  function iniciar() {
    const grade = document.getElementById("lab-grade");
    const caixa = document.getElementById("lab-caixa");
    if (!grade || !caixa) return;

    const cartoes = [...grade.querySelectorAll(".lab-cartao")];
    const filtros = [...document.querySelectorAll(".lab-filtro")];
    const contagem = document.getElementById("lab-contagem");

    /* ── filtros ──────────────────────────────────────────────────── */
    function filtrar(tag) {
      let visiveis = 0;
      cartoes.forEach((c) => {
        const mostra = tag === "todos" || (c.dataset.tags || "").split(" ").includes(tag);
        c.hidden = !mostra;
        if (mostra) visiveis++;
      });
      filtros.forEach((f) => f.setAttribute("aria-pressed", String(f.dataset.filtro === tag)));
      if (contagem) contagem.textContent = `${visiveis} ${visiveis === 1 ? "projeto" : "projetos"}`;
    }
    filtros.forEach((f) => f.addEventListener("click", () => filtrar(f.dataset.filtro)));
    filtrar("todos");

    /* ── caixa da demo ────────────────────────────────────────────── */
    const titulo = caixa.querySelector("#lab-caixa-titulo");
    const aviso = caixa.querySelector(".lab-caixa-aviso");
    const corpo = caixa.querySelector(".lab-caixa-corpo");
    let desmontar = null;
    let origem = null;

    grade.querySelectorAll("[data-demo]").forEach((botao) => {
      if (!window.LabDemos || !window.LabDemos[botao.dataset.demo]) return;
      botao.hidden = false;
      botao.addEventListener("click", () => abrir(botao));
    });

    // Desmonta a demo atual na hora (para cronômetros e animações) e esvazia a caixa.
    function limpar() {
      if (typeof desmontar === "function") desmontar();
      desmontar = null;
      corpo.innerHTML = "";
    }

    function abrir(botao) {
      const cartao = botao.closest(".lab-cartao");
      const demo = window.LabDemos[botao.dataset.demo];
      limpar();
      origem = botao;
      titulo.textContent = cartao.dataset.projeto;
      aviso.textContent = cartao.dataset.aviso ||
        "Versão de bolso, com dados de exemplo. Roda aqui no seu navegador e nada é enviado.";
      desmontar = demo(corpo);
      if (!caixa.open) caixa.showModal();
      corpo.scrollTop = 0;
    }

    // O evento "close" chega depois, numa tarefa separada. Se a caixa já foi reaberta
    // com outra demo nesse meio tempo, ele não pode apagar a demo nova.
    caixa.addEventListener("close", () => {
      if (caixa.open) return;
      limpar();
      if (origem) origem.focus();
    });
    caixa.querySelector(".caixa-fechar").addEventListener("click", () => caixa.close());
    caixa.addEventListener("click", (e) => { if (cliqueFora(e, caixa)) caixa.close(); });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", iniciar);
  else iniciar();
})();
