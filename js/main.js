/* =========================================================================
   main.js cuida do tema, da navegação, das revelações e do arranque das
   demonstrações.
   ========================================================================= */
(function () {
  "use strict";

  const menos = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ── tema ─────────────────────────────────────────────────────────── */
  const raiz = document.documentElement;
  const CHAVE = "tema-vv";

  function aplica(t) {
    if (t) raiz.setAttribute("data-tema", t);
    else raiz.removeAttribute("data-tema");
  }

  // Sem preferência salva, segue o sistema. O atributo só aparece na escolha
  // explícita, que é o que permite o CSS cair no @media do sistema por padrão.
  try {
    const salvo = localStorage.getItem(CHAVE);
    if (salvo === "claro" || salvo === "escuro") aplica(salvo);
    else if (window.matchMedia("(prefers-color-scheme: dark)").matches) aplica("escuro");
  } catch { /* navegação privada: segue o padrão claro */ }

  const btn = document.getElementById("tema");
  if (btn) btn.addEventListener("click", () => {
    const escuro = raiz.getAttribute("data-tema") === "escuro";
    const novo = escuro ? "claro" : "escuro";
    aplica(novo);
    try { localStorage.setItem(CHAVE, novo); } catch { /* ignora */ }
    if (window.Conquistas) window.Conquistas.ganhar("tema");
  });

  /* ── cabeçalho grudento ───────────────────────────────────────────── */
  const topo = document.querySelector(".topo");
  const marcaTopo = () => topo.classList.toggle("grudou", window.scrollY > 8);
  marcaTopo();
  addEventListener("scroll", marcaTopo, { passive: true });

  /* ── seção ativa no menu ──────────────────────────────────────────── */
  const links = [...document.querySelectorAll(".nav-links a")];
  const secoes = links
    .map((a) => document.querySelector(a.getAttribute("href")))
    .filter(Boolean);

  if (secoes.length) {
    const espiao = new IntersectionObserver((entradas) => {
      entradas.forEach((e) => {
        if (!e.isIntersecting) return;
        links.forEach((a) =>
          a.classList.toggle("ativo", a.getAttribute("href") === "#" + e.target.id));
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    secoes.forEach((s) => espiao.observe(s));
  }

  /* ── revelação ao rolar ───────────────────────────────────────────── */
  const reveláveis = document.querySelectorAll(
    ".secao-titulo, .sobre-texto, .numeros, .linha-item, .projeto-cabeca, .projeto-resumo, " +
    ".fatos, .demo, .cartao, .ia-cartao, .atento-texto, .demo-fone, .stack-bloco, .contato-lista");

  if (!menos && "IntersectionObserver" in window) {
    reveláveis.forEach((el) => el.classList.add("revela"));
    const obs = new IntersectionObserver((entradas, o) => {
      entradas.forEach((e) => {
        if (!e.isIntersecting) return;
        e.target.classList.add("visivel");
        o.unobserve(e.target);
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: .1 });
    reveláveis.forEach((el) => obs.observe(el));
  }

  /* ── contadores ───────────────────────────────────────────────────── */
  const nums = document.querySelectorAll("[data-conta]");
  if (nums.length && "IntersectionObserver" in window) {
    const obs = new IntersectionObserver((entradas, o) => {
      entradas.forEach((e) => {
        if (!e.isIntersecting) return;
        o.unobserve(e.target);
        conta(e.target);
      });
    }, { threshold: .6 });
    nums.forEach((n) => obs.observe(n));
  }

  function conta(el) {
    const de = Number(el.dataset.de || 0);
    const para = Number(el.dataset.para || 0);
    const pre = el.dataset.prefixo || "";
    const suf = el.dataset.sufixo || "";
    if (menos) { el.textContent = pre + para + suf; return; }

    const dur = 1100;
    const inicio = performance.now();
    function passo(agora) {
      const p = Math.min(1, (agora - inicio) / dur);
      const suave = 1 - Math.pow(1 - p, 3);          // easeOutCubic
      el.textContent = pre + Math.round(de + (para - de) * suave) + suf;
      if (p < 1) requestAnimationFrame(passo);
    }
    requestAnimationFrame(passo);
  }

  /* ── demonstrações, só quando chegam perto da tela ────────────────── */
  function aoAparecer(id, iniciar) {
    const alvo = document.getElementById(id);
    if (!alvo || typeof iniciar !== "function") return;
    if (!("IntersectionObserver" in window)) { iniciar(); return; }
    const obs = new IntersectionObserver((entradas, o) => {
      entradas.forEach((e) => {
        if (!e.isIntersecting) return;
        o.disconnect();
        iniciar();
      });
    }, { rootMargin: "600px" });
    obs.observe(alvo);
  }

  // Observa a SECAO, nao o elemento da demo: no desktop o celular do Atento
  // fica bem abaixo do topo da secao, e observar so ele fazia a demo nao
  // montar para quem parava de rolar no comeco da secao.
  aoAparecer("ia", window.BancadaIA);
  aoAparecer("escola-vlz", window.DemoEscola);
  aoAparecer("atento", window.DemoAtento);
  aoAparecer("homelab", window.DemoHomelab);
  aoAparecer("laboratorio", window.Vitrine);

  /* ── ano do rodapé ────────────────────────────────────────────────── */
  const ano = document.getElementById("ano");
  if (ano) ano.textContent = new Date().getFullYear();
})();
