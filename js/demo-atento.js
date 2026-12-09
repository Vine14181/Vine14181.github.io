/* =========================================================================
   Demo do Atento. Espelha a tela real do app como uma conta comum vê (a que
   usa o Google Gemini): cabeçalho, Brain Dump com botão de gravar, os quatro
   atalhos rápidos, o Disjuntor em destaque, a barra "Fale com a IA…" e os 5
   ícones de navegação (Diário, Tarefas, Início, Hábitos e Perfil).

   Sem cadastro, sem rede, sem Firebase. No app real a fala e o texto livre
   vão para o Gemini por uma função serverless; aqui a interpretação é
   simulada com respostas pré-gravadas, para dar o gosto da interação.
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
  let diario = [
    { data: "ontem", humor: "🙂", texto: "Consegui fechar duas tarefas grandes antes do almoço." },
    { data: "há 3 dias", humor: "😩", texto: "Dia difícil de concentrar, mas o Disjuntor ajudou a não travar de vez." },
  ];
  let proxId = 5;
  let aba = "inicio";      // inicio | tarefas | habitos | diario | perfil
  let quebrando = null;    // tarefa aberta no Descomplicador
  let passos = [];
  let carregando = false;
  let disjuntor = false;
  let gravando = false;
  let pensando = false;
  let bannerSemana = false; // liga um resumo leve quando vem de "Organizar semana"

  /* ── micropassos gravados (Descomplicador) ───────────────────────── */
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
      "Levante e beba água. A próxima seção fica para depois.",
    ]},
    { chave: /organizar|arrumar|limpar|foto|pasta|quarto/i, passos: [
      "Escolha um canto só. Ignore o resto do ambiente.",
      "Separe em três montes: fica, sai, decido depois.",
      "Resolva o monte “sai” agora. Jogue fora ou guarde.",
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
    "Escreva a primeira ação física dessa tarefa, algo que se faz com as mãos.",
    "Deixe na mesa tudo que essa ação precisa, e só isso.",
    "Ponha 10 minutos no cronômetro e faça só essa parte.",
    "Ao apitar, decida: continuo mais 10 ou paro por hoje?",
  ];
  const receita = (txt) => (RECEITAS.find((r) => r.chave.test(txt)) || { passos: GENERICO }).passos;

  // Frases "ouvidas" pelo microfone. Elas se alternam a cada toque para não repetir sempre a mesma.
  const FALAS = [
    "preciso responder o cliente sobre o pedido atrasado",
    "lembrar de pagar o boleto do cartão amanhã",
    "separar os documentos pra reunião de sexta",
  ];
  let falaIdx = 0;

  /* ── interpretação do Brain Dump (texto livre → tarefa) ───────────── */
  function interpretar(texto) {
    const alarme = /amanhã|lembrar|não esquecer|hoje às|hoje as/i.test(texto);
    return {
      txt: texto.charAt(0).toUpperCase() + texto.slice(1),
      prio: /urgente|hoje|atrasad|precis/i.test(texto) ? "alta" : "media",
      min: 15,
      feita: false,
      tipo: alarme ? "alarme" : "tarefa",
    };
  }

  /* ── render ───────────────────────────────────────────────────────── */
  let raiz = null;

  function pinta() {
    if (!raiz) return;
    const pendentes = tarefas.filter((t) => !t.feita);

    let corpo;
    if (quebrando) corpo = pintaQuebra();
    else if (aba === "inicio") corpo = pintaInicio();
    else if (aba === "tarefas") corpo = pintaTarefas(pendentes);
    else if (aba === "habitos") corpo = pintaHabitos();
    else if (aba === "diario") corpo = pintaDiario();
    else corpo = pintaPerfil();

    raiz.innerHTML = `
      ${disjuntor ? pintaDisjuntor(pendentes) : ""}
      <div class="at-topo">
        <div class="at-marca"><span class="at-raio">⚡</span> Atento</div>
        <p class="at-motor">Seu copiloto de IA para TDAH</p>
      </div>
      <div class="at-corpo">${corpo}</div>
      ${aba !== "inicio" || quebrando ? "" : pintaEntrada()}
      <nav class="at-nav">
        <button type="button" data-nav="diario" aria-current="${!quebrona() && aba === 'diario'}">
          <span>📓</span>Diário</button>
        <button type="button" data-nav="tarefas" aria-current="${!quebrona() && aba === 'tarefas'}">
          <span>☑</span>Tarefas</button>
        <button type="button" data-nav="inicio" class="at-nav-centro"
                aria-current="${!quebrona() && aba === 'inicio'}" aria-label="Início">
          <span>⚡</span></button>
        <button type="button" data-nav="habitos" aria-current="${!quebrona() && aba === 'habitos'}">
          <span>🌱</span>Hábitos</button>
        <button type="button" data-nav="perfil" aria-current="${!quebrona() && aba === 'perfil'}">
          <span>👤</span>Perfil</button>
      </nav>`;

    liga();
  }

  function quebrona() { return !!quebrando; }

  function pintaInicio() {
    return `
      <h2 class="at-titulo-grande">O que você precisa<br>tirar da cabeça?</h2>
      <p class="at-sub">Fale ou digite. A IA organiza pra você.</p>

      <div class="at-mic-area">
        <button class="at-mic ${gravando ? "gravando" : ""}" type="button" data-mic
                aria-label="${gravando ? "Parar gravação" : "Gravar"}">🎙️</button>
        <p class="at-mic-legenda">${gravando ? "Ouvindo…" : "Toque para gravar"}</p>
      </div>

      <div class="at-atalhos">
        <button class="at-atalho" type="button" data-atalho="cadastrar"><span>☑</span>Cadastrar tarefa</button>
        <button class="at-atalho" type="button" data-atalho="dia"><span>📅</span>Organizar meu dia</button>
        <button class="at-atalho" type="button" data-atalho="semana"><span>🗓️</span>Organizar semana</button>
        <button class="at-atalho" type="button" data-atalho="travado"><span>🛡️</span>Estou travado</button>
      </div>

      <button class="at-disjuntor-pill" type="button" data-dj>⚠️ Sobrecarga! Ativar o Disjuntor</button>

      ${pensando ? `<div class="at-carregando" style="margin-top:1rem"><span class="at-spin"></span> a IA está organizando…</div>` : ""}
    `;
  }

  function pintaEntrada() {
    return `
      <form class="at-entrada" id="at-entrada">
        <input id="at-fale" placeholder="Fale com a IA…" autocomplete="off" aria-label="Fale com a IA">
        <button type="button" class="at-entrada-ico" data-mic-inline aria-label="Gravar">🎙️</button>
        <button type="submit" class="at-entrada-ico at-entrada-enviar" aria-label="Enviar">➤</button>
      </form>`;
  }

  function pintaTarefas(pendentes) {
    return `
      ${bannerSemana ? `<div class="at-semana-banner">📅 Esta semana: ${pendentes.length} pendentes, ${tarefas.length - pendentes.length} concluída${tarefas.length - pendentes.length === 1 ? "" : "s"}</div>` : ""}
      <div class="at-add" style="margin-top:${bannerSemana ? ".7rem" : "0"}">
        <form id="at-add-form" style="display:flex;gap:.45rem;flex:1">
          <input id="at-novo" placeholder="Despeje o que está na cabeça…" aria-label="Nova tarefa" autocomplete="off">
          <button type="submit" aria-label="Adicionar tarefa">+</button>
        </form>
      </div>
      ${tarefas.length === 0 ? `<p class="at-vazio">Nada por aqui. Respire.</p>` : ""}
      ${tarefas.map((t) => `
        <div class="at-tarefa ${t.feita ? "feita" : ""}">
          <button class="at-caixa" type="button" data-check="${t.id}"
                  aria-label="${t.feita ? "Desmarcar" : "Concluir"} ${esc(t.txt)}">${t.feita ? "✓" : ""}</button>
          ${t.feita
            ? `<div class="at-t-corpo">
                 <div class="at-t-txt">${esc(t.txt)}</div>
                 <div class="at-t-meta"><span class="at-chip at-chip-tempo">${t.min} min</span></div>
               </div>`
            : `<button type="button" class="at-t-corpo" data-abrir="${t.id}"
                       aria-label="Quebrar em micropassos: ${esc(t.txt)}">
                 <div class="at-t-txt">${esc(t.txt)}</div>
                 <div class="at-t-meta">
                   ${t.prio === "alta" ? `<span class="at-chip at-chip-alta">prioridade alta</span>` : ""}
                   <span class="at-chip at-chip-tempo">${t.min} min</span>
                   <span class="at-chip">tocar para quebrar</span>
                 </div>
               </button>`}
        </div>`).join("")}`;
  }

  function pintaQuebra() {
    const feitos = passos.filter((p) => p.ok).length;
    return `
      <button class="at-voltar" type="button" data-voltar>← voltar</button>
      <div class="at-tarefa" style="cursor:default">
        <div><div class="at-t-txt">${esc(quebrando.txt)}</div></div>
      </div>
      ${carregando ? `<div class="at-carregando"><span class="at-spin"></span> quebrando em micropassos…</div>` : ""}
      ${!carregando && passos.length ? `
        <div class="at-passos">
          ${passos.map((p, i) => `
            <button type="button" class="at-passo ${p.ok ? "ok" : ""}" data-passo="${i}"
                    aria-pressed="${p.ok}">
              <span class="at-passo-n">${p.ok ? "✓" : i + 1}</span>
              <span class="at-p-txt">${esc(p.txt)}</span>
            </button>`).join("")}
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

  function pintaDiario() {
    return `
      <div class="at-diario-novo">
        <textarea id="at-diario-texto" placeholder="Como foi seu dia?" rows="2"></textarea>
        <button class="at-acao" type="button" id="at-diario-salvar">Salvar</button>
      </div>
      <div id="at-diario-lista">
        ${diario.map((d) => `
          <div class="at-diario-item">
            <span class="at-diario-humor">${d.humor}</span>
            <div><div class="at-diario-data">${esc(d.data)}</div><div class="at-diario-texto">${esc(d.texto)}</div></div>
          </div>`).join("")}
      </div>`;
  }

  function pintaPerfil() {
    const concluidas = tarefas.filter((t) => t.feita).length;
    const maiorStreak = Math.max(...habitos.map((h) => h.streak), 0);
    return `
      <div class="at-perfil-card">
        <div class="at-perfil-linha"><span>Motor de IA</span><strong>Google Gemini</strong></div>
        <div class="at-perfil-linha"><span>Tarefas concluídas</span><strong>${concluidas}</strong></div>
        <div class="at-perfil-linha"><span>Maior sequência de hábito</span><strong>${maiorStreak} dias 🔥</strong></div>
        <div class="at-perfil-linha"><span>Tema</span><strong>Escuro</strong></div>
        <button class="at-acao at-acao-perigo" type="button" id="at-sair" style="margin-top:1rem;width:100%">Sair</button>
        <p class="at-nota-demo" id="at-nota-sair" hidden>Isso aqui é só uma demonstração. No app real isso encerraria sua sessão.</p>
      </div>`;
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
  function processarEntrada(texto) {
    if (!texto.trim()) return;
    pensando = true; pinta();
    setTimeout(() => {
      const nova = interpretar(texto);
      tarefas.unshift({ id: proxId++, ...nova });
      pensando = false; aba = "tarefas"; bannerSemana = false;
      pinta();
    }, 950);
  }

  function liga() {
    raiz.querySelectorAll("[data-nav]").forEach((b) =>
      b.addEventListener("click", () => {
        aba = b.dataset.nav; quebrando = null; bannerSemana = false; pinta();
      }));

    const mic = raiz.querySelector("[data-mic]");
    if (mic) mic.addEventListener("click", () => {
      if (gravando) return;
      gravando = true; pinta();
      setTimeout(() => {
        gravando = false;
        processarEntrada(FALAS[falaIdx++ % FALAS.length]);
      }, 1500);
    });
    const micInline = raiz.querySelector("[data-mic-inline]");
    if (micInline) micInline.addEventListener("click", () => {
      const campo = raiz.querySelector("#at-fale");
      campo.value = "gravando…"; campo.disabled = true;
      setTimeout(() => {
        campo.disabled = false;
        processarEntrada(FALAS[falaIdx++ % FALAS.length]);
      }, 1300);
    });

    raiz.querySelectorAll("[data-atalho]").forEach((b) =>
      b.addEventListener("click", () => {
        const acao = b.dataset.atalho;
        if (acao === "cadastrar") {
          aba = "tarefas"; bannerSemana = false; pinta();
          const campo = raiz.querySelector("#at-novo"); if (campo) campo.focus();
        } else if (acao === "dia") {
          aba = "tarefas"; bannerSemana = false; pinta();
        } else if (acao === "semana") {
          aba = "tarefas"; bannerSemana = true; pinta();
        } else if (acao === "travado") {
          const alvo = tarefas.find((t) => !t.feita);
          if (!alvo) { aba = "tarefas"; pinta(); return; }
          quebrando = alvo; passos = []; carregando = true; pinta();
          setTimeout(() => {
            passos = receita(alvo.txt).map((txt) => ({ txt, ok: false }));
            carregando = false; pinta();
            if (window.Conquistas) window.Conquistas.ganhar("atento-micropassos");
          }, 1100);
        }
      }));

    const entrada = raiz.querySelector("#at-entrada");
    if (entrada) entrada.addEventListener("submit", (e) => {
      e.preventDefault();
      const campo = raiz.querySelector("#at-fale");
      const txt = campo.value.trim();
      if (!txt) return;
      campo.value = "";
      processarEntrada(txt);
    });

    const addForm = raiz.querySelector("#at-add-form");
    if (addForm) addForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const campo = raiz.querySelector("#at-novo");
      const txt = campo.value.trim();
      if (!txt) return;
      tarefas.unshift({ id: proxId++, txt, prio: "media", min: 15, feita: false });
      pinta();
      const novoCampo = raiz.querySelector("#at-novo");
      if (novoCampo) novoCampo.focus();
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
            if (window.Conquistas) window.Conquistas.ganhar("atento-micropassos");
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
    if (dj) dj.addEventListener("click", () => {
      disjuntor = true; pinta();
      if (window.Conquistas) window.Conquistas.ganhar("atento-disjuntor");
    });
    const djSair = raiz.querySelector("[data-dj-sair]");
    if (djSair) djSair.addEventListener("click", () => { disjuntor = false; pinta(); });

    const diarioSalvar = raiz.querySelector("#at-diario-salvar");
    if (diarioSalvar) diarioSalvar.addEventListener("click", () => {
      const campo = raiz.querySelector("#at-diario-texto");
      const txt = campo.value.trim();
      if (!txt) return;
      diario.unshift({ data: "agora há pouco", humor: "🙂", texto: txt });
      pinta();
    });

    const sair = raiz.querySelector("#at-sair");
    if (sair) sair.addEventListener("click", () => {
      raiz.querySelector("#at-nota-sair").hidden = false;
    });
  }

  window.DemoAtento = function iniciar() {
    raiz = document.getElementById("atento-tela");
    if (raiz) pinta();
  };
})();
