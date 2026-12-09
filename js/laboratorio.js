/* =========================================================================
   laboratorio.js: a vitrine do Laboratório.

   Abas no topo, uma por projeto. Cada aba mostra o texto e um celular com a
   réplica do app (js/lab/*.js). Cada réplica se registra assim:
       window.LabApps[id] = function (raiz) { ...; return desmontar; }
   Só a réplica da aba aberta fica montada. Ao trocar de aba, a anterior é
   desmontada e para os cronômetros e animações dela.

   Cada app é desenhado na largura de um celular de verdade (390 px) e
   encolhido com zoom para caber na moldura. Assim as proporções são as do
   app real, em vez de cada fonte e margem ser diminuída à mão.
   ========================================================================= */
(function () {
  "use strict";
  const LARGURA = 390;
  let vitrine = null, abas = [], atual = null;

  // Calcula o zoom pela largura real da moldura (que encolhe no celular).
  function ajustar(tela, raiz) {
    const w = tela.clientWidth, h = tela.clientHeight;
    if (!w || !h) return;
    const z = w / LARGURA;
    raiz.style.zoom = String(z);
    raiz.style.height = (h / z) + "px";
  }

  function desmontar() {
    if (!atual) return;
    try { if (typeof atual.desmontar === "function") atual.desmontar(); } finally {
      if (atual.obs) atual.obs.disconnect();
      atual.raiz.remove();
      atual = null;
    }
  }

  function montar(app) {
    desmontar();
    const painel = document.getElementById("vp-" + app);
    const tela = painel && painel.querySelector(".fone-tela");
    const fn = window.LabApps && window.LabApps[app];
    if (!tela || typeof fn !== "function") return;
    const raiz = document.createElement("div");
    raiz.className = "app-raiz";
    tela.appendChild(raiz);
    ajustar(tela, raiz);
    const obs = "ResizeObserver" in window ? new ResizeObserver(() => ajustar(tela, raiz)) : null;
    if (obs) obs.observe(tela);
    atual = { app, raiz, obs, desmontar: fn(raiz) };
  }

  function selecionar(aba, opcoes) {
    opcoes = opcoes || {};
    abas.forEach((a) => {
      const sel = a === aba;
      a.setAttribute("aria-selected", String(sel));
      a.tabIndex = sel ? 0 : -1;
      const p = document.getElementById(a.getAttribute("aria-controls"));
      if (p) p.hidden = !sel;
    });
    if (opcoes.foco) aba.focus();
    // Mantém a aba escolhida à vista na fila rolável (só na horizontal).
    const fila = aba.parentElement;
    if (fila.scrollWidth > fila.clientWidth) {
      const l = aba.offsetLeft - fila.offsetLeft;
      if (l < fila.scrollLeft || l + aba.offsetWidth > fila.scrollLeft + fila.clientWidth) fila.scrollLeft = l - 12;
    }
    if (!atual || atual.app !== aba.dataset.app || opcoes.remontar) montar(aba.dataset.app);
  }

  function teclas(e) {
    const i = abas.indexOf(document.activeElement);
    if (i < 0) return;
    let j = null;
    if (e.key === "ArrowRight") j = (i + 1) % abas.length;
    else if (e.key === "ArrowLeft") j = (i - 1 + abas.length) % abas.length;
    else if (e.key === "Home") j = 0;
    else if (e.key === "End") j = abas.length - 1;
    if (j === null) return;
    e.preventDefault();
    selecionar(abas[j], { foco: true });
  }

  window.Vitrine = function iniciar() {
    vitrine = document.getElementById("vitrine");
    if (!vitrine || vitrine.dataset.pronta) return;
    vitrine.dataset.pronta = "1";
    abas = [...vitrine.querySelectorAll('[role="tab"]')];
    abas.forEach((a) => a.addEventListener("click", () => selecionar(a)));
    vitrine.querySelector('[role="tablist"]').addEventListener("keydown", teclas);
    selecionar(abas.find((a) => a.getAttribute("aria-selected") === "true") || abas[0]);
  };

  // Usado pelo terminal: "abrir cont" escolhe a aba e rola até a vitrine.
  window.Vitrine.abrir = function (app) {
    if (!vitrine) window.Vitrine();
    const aba = abas.find((a) => a.dataset.app === app);
    if (!aba) return false;
    selecionar(aba);
    const reduz = matchMedia("(prefers-reduced-motion: reduce)").matches;
    vitrine.scrollIntoView({ behavior: reduz ? "auto" : "smooth", block: "start" });
    return true;
  };
})();
