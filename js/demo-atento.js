/* =========================================================================
   Demo Atento — versão local do app, dentro de um celular.

   Sem cadastro, sem rede, sem Firebase. No app real os micro-passos vêm do
   modelo de IA por uma função serverless; aqui são exemplos gravados, com o
   mesmo tempo de espera, só para dar o gosto da interação.
   ========================================================================= */
(function () {
  "use strict";

  const esc = (s) => String(s).replace(/[&<>"]/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  /* ── estado ───────────────────────────────────────────────────────── */
  let tarefas = [
    { id: 1, txt: "Responder o e-mail do fornecedor sobre o frete atrasado", prio: "alta", min: 10, feita: false },
    { id: 2, txt: "Organizar as fotos do fim de semana",                     prio: "baixa", min: 25, feita: false },
    { id: 3, txt: "Estudar para a prova de banco de dados",                  prio: "alta", min: 50, feita: false },
    { id: 4, txt: "Marcar o dentista",                                        prio: "media", min: 5, feita: true },
  ];
  let habitos = [
    { id: 1, nome: "Beber 2 L de água", streak: 12, ok: false },
    { id: 2, nome: "Ler 10 páginas",    streak: 4,  ok: true  },
    { id: 3, nome: "Caminhar 20 min",   streak: 0,  ok: false },
  ];
  let proxId = 5;
  let aba = "tarefas";
  let quebrando = null;   // tarefa aberta no Descomplicador
  let passos = [];
  let carregando = false;
  let disjuntor = false;

  /* ── micro-passos gravados ────────────────────────────────────────── */
  const RECEITAS = [
    { chave: /e-?mail|responder|mensagem|whats/i, passos: [
      "Abra o e-mail e leia só a primeira linha da pergunta.",
      "Escreva a resposta em uma frase, sem se preocupar com educação.",
      "Adicione “Oi, tudo bem?” no começo e “Obrigado!” no fim.",
      "Aperte enviar antes de reler pela terceira vez.",
    ]},
    { chave: /estudar|prova|ler|curso|aula|banco de dados/i, passos: [
      "Coloque o material aberto na tela, sem ler nada ainda.",
      "Leia só os títulos das seções e escolha UMA.",
      "Ponha 12 minutos no cronômetro e leia só essa seção.",
      "Escreva duas linhas do que entendeu, com suas palavras.",
      "Levante e beba água — a próxima seção fica para depois.",
    ]},
    { chave: /organizar|arrumar|limpar|foto|pasta|quarto/i, passos: [
      "Escolha um canto só. Ignore o resto do ambiente.",
      "Separe em três montes: fica, sai, decido depois.",
      "Resolva o monte “sai” agora — jogue fora ou guarde.",
      "Pare aqui. O “decido depois” é problema de outro dia.",
    ]},
    { chave: /marcar|agendar|ligar|consulta|dentista|médico|medico/i, passos: [
      "Encontre o número e deixe na tela do celular.",
      "Escreva em voz alta o que vai dizer: nome, o que precisa, quando pode.",
      "Ligue. Se cair na caixa, mande mensagem com esse mesmo texto.",
      "Anote o horário no calendário antes de largar o telefone.",
    ]},
  ];
  const GENERICO = [
    "Escreva a primeira ação física dessa tarefa — algo que se faz com as mãos.",
    "Deixe na mesa tudo que essa ação precisa, e só isso.",
    "Ponha 10 minutos no cronômetro e faça só essa parte.",
    "Ao apitar, decida: continuo mais 10 ou paro por hoje?",
  ];

  const receita = (txt) => (RECEITAS.find((r) => r.chave.test(txt)) || { passos: GENERICO }).passos;

  /* ── render ───────────────────────────────────────────────────────── */
  let raiz = null;

  function pinta() {
    if (!raiz) return;
    const pendentes = tarefas.filter((t) => !t.feita);

    let corpo;
    if (quebrando) corpo = pintaQuebra();
    else if (aba === "tarefas") corpo = pintaTarefas(pendentes);
    else corpo = pintaHabitos();

    raiz.innerHTML = `
      ${disjuntor ? pintaDisjuntor(pendentes) : ""}
      <div class="at-topo">
        <p class="at-ola">${quebrando ? "Descomplicador" : aba === "tarefas" ? "Bom te ver por aqui" : "Constância"}</p>
        <h2 class="at-titulo">${quebrando ? "Um passo de cada vez"
                                : aba === "tarefas" ? `${pendentes.length} ${pendentes.length === 1 ? "tarefa" : "tarefas"} hoje`
                                : "Seus hábitos"}</h2>
      </div>
      <div class="at-corpo">${corpo}</div>
      <nav class="at-nav">
        <button type="button" data-nav="tarefas" aria-current="${!quebrando && aba === 'tarefas'}">
          <span>◉</span>Tarefas</button>
        <button type="button" data-nav="habitos" aria-current="${!quebrando && aba === 'habitos'}">
          <span>◈</span>Hábitos</button>
      </nav>`;

    liga();
  }

  function pintaTarefas(pendentes) {
    return `
      <form class="at-add" id="at-add">
        <input id="at-novo" placeholder="Despeje o que está na cabeça…" aria-label="Nova tarefa" autocomplete="off">
        <button type="submit" aria-label="Adicionar tarefa">+</button>
      </form>
      <div class="at-acoes">
        <button class="at-acao at-acao-perigo" type="button" data-dj>⚡ Disjuntor</button>
      </div>
      ${tarefas.length === 0 ? `<p class="at-vazio">Nada por aqui. Respire.</p>` : ""}
      ${tarefas.map((t) => `
        <div class="at-tarefa ${t.feita ? "feita" : ""}" data-abrir="${t.id}">
          <button class="at-caixa" type="button" data-check="${t.id}"
                  aria-label="${t.feita ? "Desmarcar" : "Concluir"} ${esc(t.txt)}">${t.feita ? "✓" : ""}</button>
          <div>
            <div class="at-t-txt">${esc(t.txt)}</div>
            <div class="at-t-meta">
              ${t.prio === "alta" ? `<span class="at-chip at-chip-alta">prioridade alta</span>` : ""}
              <span class="at-chip at-chip-tempo">${t.min} min</span>
              ${!t.feita ? `<span class="at-chip">tocar para quebrar</span>` : ""}
            </div>
          </div>
        </div>`).join("")}`;
  }

  function pintaQuebra() {
    const feitos = passos.filter((p) => p.ok).length;
    return `
      <button class="at-voltar" type="button" data-voltar>← voltar</button>
      <div class="at-tarefa" style="cursor:default">
        <div><div class="at-t-txt">${esc(quebrando.txt)}</div></div>
      </div>
      ${carregando ? `<div class="at-carregando"><span class="at-spin"></span> quebrando em micro-passos…</div>` : ""}
      ${!carregando && passos.length ? `
        <div class="at-passos">
          ${passos.map((p, i) => `
            <div class="at-passo ${p.ok ? "ok" : ""}" data-passo="${i}">
              <span class="at-passo-n">${p.ok ? "✓" : i + 1}</span>
              <span class="at-p-txt">${esc(p.txt)}</span>
            </div>`).join("")}
        </div>
        ${feitos === passos.length ? `
          <div class="at-acoes" style="margin-top:1rem">
            <button class="at-acao" type="button" data-concluir>✓ Concluir a tarefa</button>
          </div>` : ""}` : ""}`;
  }

  function pintaHabitos() {
    return habitos.map((h) => `
      <div class="at-habito ${h.ok ? "ok" : ""}">
        <span class="at-hab-nome">${esc(h.nome)}</span>
        ${h.streak > 0 ? `<span class="at-streak">🔥 ${h.streak}</span>` : ""}
        <button class="at-hab-btn" type="button" data-hab="${h.id}"
                aria-label="${h.ok ? "Desmarcar" : "Marcar"} ${esc(h.nome)}">${h.ok ? "✓" : ""}</button>
      </div>`).join("");
  }

  function pintaDisjuntor(pendentes) {
    const t = pendentes[0];
    return `
      <div class="at-disjuntor">
        <div class="at-dj-anel" aria-hidden="true"></div>
        <p class="at-dj-rot">Modo disjuntor</p>
        <p class="at-dj-txt">${t ? esc(t.txt) : "Nada pendente. Descanse."}</p>
        <p class="at-dj-sub">Só isso. O resto pode esperar.</p>
        <button class="at-acao" type="button" data-dj-sair style="max-width:170px">Voltar</button>
      </div>`;
  }

  /* ── eventos ──────────────────────────────────────────────────────── */
  function liga() {
    raiz.querySelectorAll("[data-nav]").forEach((b) =>
      b.addEventListener("click", () => { aba = b.dataset.nav; quebrando = null; pinta(); }));

    const add = raiz.querySelector("#at-add");
    if (add) add.addEventListener("submit", (e) => {
      e.preventDefault();
      const campo = raiz.querySelector("#at-novo");
      const txt = campo.value.trim();
      if (!txt) return;
      tarefas.unshift({ id: proxId++, txt, prio: "media", min: 15, feita: false });
      pinta();
      raiz.querySelector("#at-novo").focus();
    });

    raiz.querySelectorAll("[data-check]").forEach((b) =>
      b.addEventListener("click", (e) => {
        e.stopPropagation();
        const t = tarefas.find((x) => x.id === Number(b.dataset.check));
        if (t) t.feita = !t.feita;
        pinta();
      }));

    raiz.querySelectorAll("[data-abrir]").forEach((d) =>
      d.addEventListener("click", () => {
        const t = tarefas.find((x) => x.id === Number(d.dataset.abrir));
        if (!t || t.feita) return;
        quebrando = t; passos = []; carregando = true; pinta();
        setTimeout(() => {
          passos = receita(t.txt).map((txt) => ({ txt, ok: false }));
          carregando = false; pinta();
        }, 1100);
      }));

    raiz.querySelectorAll("[data-passo]").forEach((p) =>
      p.addEventListener("click", () => {
        const i = Number(p.dataset.passo);
        passos[i].ok = !passos[i].ok;
        pinta();
      }));

    const voltar = raiz.querySelector("[data-voltar]");
    if (voltar) voltar.addEventListener("click", () => { quebrando = null; pinta(); });

    const concluir = raiz.querySelector("[data-concluir]");
    if (concluir) concluir.addEventListener("click", () => {
      quebrando.feita = true; quebrando = null; pinta();
    });

    raiz.querySelectorAll("[data-hab]").forEach((b) =>
      b.addEventListener("click", () => {
        const h = habitos.find((x) => x.id === Number(b.dataset.hab));
        if (!h) return;
        h.ok = !h.ok; h.streak += h.ok ? 1 : -1;
        if (h.streak < 0) h.streak = 0;
        pinta();
      }));

    const dj = raiz.querySelector("[data-dj]");
    if (dj) dj.addEventListener("click", () => { disjuntor = true; pinta(); });
    const djSair = raiz.querySelector("[data-dj-sair]");
    if (djSair) djSair.addEventListener("click", () => { disjuntor = false; pinta(); });
  }

  window.DemoAtento = function iniciar() {
    raiz = document.getElementById("atento-tela");
    if (raiz) pinta();
  };
})();
