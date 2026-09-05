/* =========================================================================
   Demo Escola VLZ — reconstrução das três telas principais.

   Roda 100% local: nada sai do navegador. As telas seguem o layout, os
   tokens de cor e o comportamento do sistema real (Next.js + Prisma), que
   fica em escola-vlz.onrender.com e exige login.
   ========================================================================= */
(function () {
  "use strict";

  const URLS = {
    aula:  "escola-vlz.onrender.com/cursos/ia-aplicada/aula/cms9csqyk0002…",
    chat:  "escola-vlz.onrender.com/turma/cms9csocl0004…-turma-01/chat",
    prova: "escola-vlz.onrender.com/cursos/ia-aplicada/provas/cmtnp3xsr0007…",
  };

  const esc = (s) => String(s).replace(/[&<>"]/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  /* ── tela 1: aula ─────────────────────────────────────────────────── */
  const CHECKLIST = [
    "Sei explicar a diferença entre um modelo que gera texto e um que decide uma ação.",
    "Consigo identificar, num processo que conheço, onde a IA entra e onde ela atrapalha.",
    "Escrevi pelo menos um prompt com papel, contexto, restrição e formato de saída.",
  ];

  function telaAula(painel) {
    painel.innerHTML = `
      <div class="vlz-env">
        <a class="vlz-volta" href="#demo-vlz" onclick="return false">← IA Aplicada na Operação</a>
        <h1 class="vlz-h1">Onde a IA cabe num processo real</h1>
        <p class="vlz-trilha">Módulo 2 · Fundamentos aplicados</p>

        <div class="vlz-video">
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor"
               stroke-width="1.6" aria-hidden="true">
            <path d="M2 2l20 20M10.7 5.1A9 9 0 0 1 22 12c0 1.6-.4 3-1.2 4.3M6.3 6.3A9 9 0 0 0 2 12a9 9 0 0 0 9 9 8.9 8.9 0 0 0 5.7-2"/>
          </svg>
          <span>Vídeo em produção — em breve disponível aqui.</span>
        </div>

        <div class="vlz-barra">
          <span class="vlz-min">⏱ 18 min</span>
          <div class="vlz-btns">
            <button class="vlz-btn" type="button" id="vlz-ia">✨ Estudar com IA</button>
            <button class="vlz-btn vlz-btn-forte" type="button" id="vlz-done" aria-pressed="false">
              Marcar como concluída
            </button>
          </div>
        </div>

        <div class="vlz-obj">
          <strong>Objetivo da aula:</strong> reconhecer, num processo que você já opera,
          os pontos em que um modelo de linguagem agrega valor — e os pontos em que ele
          só adiciona risco.
        </div>

        <article class="vlz-prosa">
          <p>Toda automação começa com a mesma pergunta errada: <em>“onde eu coloco a IA?”</em>
             A pergunta certa é anterior — <strong>qual decisão desse processo é cara, repetitiva
             e reversível?</strong> Cara justifica o esforço. Repetitiva dá volume para valer a
             pena. Reversível é o que permite errar sem quebrar nada.</p>

          <h3>Os três tipos de tarefa</h3>
          <ul>
            <li><strong>Transformar</strong> — o texto entra num formato e sai em outro. Resumo de
                ocorrência, padronização de descrição de item, extração de campo de uma nota.</li>
            <li><strong>Classificar</strong> — dado um item, escolher entre categorias conhecidas.
                Triagem de chamado, motivo de devolução, prioridade de pedido.</li>
            <li><strong>Decidir e agir</strong> — o modelo escolhe e executa. É onde mora o risco:
                exige limite, registro e um humano no caminho.</li>
          </ul>

          <p>Na prática, quase todo ganho real de operação está nos dois primeiros. O terceiro é
             o que rende demonstração bonita e incidente feio.</p>

          <h3>O custo escondido</h3>
          <p>Um modelo erra em silêncio. Uma planilha com fórmula errada também, mas a planilha
             erra sempre igual — dá para achar. O modelo erra <em>às vezes</em>, e isso muda o tipo
             de controle que você precisa: amostragem, e não conferência total.</p>
        </article>

        <div class="vlz-ex">
          <h3>Exercício prático</h3>
          <p>Escolha um processo que você opera hoje. Liste cinco decisões que ele exige e
             classifique cada uma em transformar, classificar ou decidir. Depois marque quais
             são reversíveis. As reversíveis e repetitivas são a sua primeira automação.</p>
        </div>

        <div class="vlz-check">
          <h3>Checklist de fixação</h3>
          <ul id="vlz-check-lista">
            ${CHECKLIST.map((t, i) => `
              <li><label>
                <input type="checkbox" id="vlz-ck-${i}">
                <span>${esc(t)}</span>
              </label></li>`).join("")}
          </ul>
        </div>
      </div>`;

    const done = painel.querySelector("#vlz-done");
    done.addEventListener("click", () => {
      const ativo = done.getAttribute("aria-pressed") === "true";
      done.setAttribute("aria-pressed", String(!ativo));
      done.textContent = ativo ? "Marcar como concluída" : "✓ Aula concluída";
    });

    painel.querySelector("#vlz-ia").addEventListener("click", (e) => {
      const b = e.currentTarget;
      b.textContent = "✨ Resumo e flashcards gerados pela IA";
      b.disabled = true;
      b.style.opacity = ".65";
    });
  }

  /* ── tela 2: chat ─────────────────────────────────────────────────── */
  const HORA = (min) => {
    const d = new Date(Date.now() - min * 60000);
    return d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
  };

  const MSGS = [
    { autor: "Prof. Rafael Meireles", eu: false, texto: "Pessoal, subi os slides da aula 2 nos materiais. Quem não conseguiu abrir me avisa aqui.", min: 52 },
    { autor: "Camila Andrade",        eu: false, texto: "Abriu certinho, professor. Uma dúvida: no exercício, “reversível” vale para decisão que dá pra desfazer no sistema ou também no processo físico?", min: 47 },
    { autor: "Prof. Rafael Meireles", eu: false, texto: "Boa pergunta. Vale para o processo inteiro. Se desfazer custa caro no mundo real, não é reversível — mesmo que o sistema deixe apagar o registro.", min: 45 },
    { autor: "Você",                  eu: true,  texto: "Faz sentido. No estoque, estornar uma saída no sistema é fácil, mas a caixa já saiu na carreta.", min: 41 },
    { autor: "Prof. Rafael Meireles", eu: false, texto: "Exatamente esse é o ponto. Guarde esse exemplo, ele cai na prova. 😄", min: 39 },
  ];

  const RESPOSTAS = [
    "Boa! Anota isso no seu exercício, é exatamente o raciocínio que eu quero ver.",
    "Perfeito. Quem quiser aprofundar, tem um material extra no módulo 3.",
    "Concordo. E repara que isso muda o controle: amostragem em vez de conferência total.",
    "Isso mesmo. Traz esse exemplo na próxima aula ao vivo, vale a pena discutir com a turma.",
  ];

  function telaChat(painel) {
    painel.innerHTML = `
      <div class="vlz-chat">
        <div class="vlz-chat-topo">
          <a class="vlz-volta" href="#demo-vlz" onclick="return false">← Minhas turmas</a>
          <h2>IA Aplicada na Operação — Turma 01</h2>
          <p>Conversa aberta entre todos os alunos desta turma e quem responde por ela.</p>
        </div>
        <div class="vlz-msgs" id="vlz-msgs"></div>
        <div class="vlz-sse"><i></i> conectado por SSE · <code>/api/chat/[channelId]/stream</code></div>
        <form class="vlz-envio" id="vlz-form">
          <input id="vlz-input" placeholder="Escreva uma mensagem…" autocomplete="off"
                 aria-label="Mensagem para a turma">
          <button class="vlz-btn vlz-btn-forte" type="submit">Enviar</button>
        </form>
      </div>`;

    const lista = painel.querySelector("#vlz-msgs");
    let resposta = 0;

    function pinta(m) {
      const el = document.createElement("div");
      el.className = "vlz-msg" + (m.eu ? " vlz-msg-eu" : "");
      el.innerHTML =
        (m.eu ? "" : `<span class="vlz-autor">${esc(m.autor)}</span>`) +
        `<div class="vlz-bolha">${esc(m.texto)}</div>` +
        `<span class="vlz-hora">${m.hora || HORA(m.min || 0)}</span>`;
      lista.appendChild(el);
      lista.scrollTop = lista.scrollHeight;
      return el;
    }

    MSGS.forEach(pinta);

    painel.querySelector("#vlz-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const campo = painel.querySelector("#vlz-input");
      const txt = campo.value.trim();
      if (!txt) return;
      campo.value = "";
      pinta({ eu: true, texto: txt, hora: HORA(0) });

      // No sistema real esta resposta chega pelo EventSource, empurrada pelo
      // servidor. Aqui ela é simulada só para mostrar o comportamento.
      const dig = document.createElement("div");
      dig.className = "vlz-digitando";
      dig.textContent = "Prof. Rafael está digitando…";
      lista.appendChild(dig);
      lista.scrollTop = lista.scrollHeight;

      setTimeout(() => {
        dig.remove();
        pinta({ autor: "Prof. Rafael Meireles", eu: false,
                texto: RESPOSTAS[resposta++ % RESPOSTAS.length], hora: HORA(0) });
      }, 1400 + Math.random() * 900);
    });
  }

  /* ── tela 3: prova ────────────────────────────────────────────────── */
  const QUESTOES = [
    {
      prompt: "Numa operação de estoque, qual destas é a melhor primeira candidata à automação com IA?",
      opts: ["Aprovar a baixa definitiva de um item avariado",
             "Padronizar a descrição de itens cadastrados com texto livre",
             "Decidir sozinho o remanejamento entre centros de distribuição",
             "Autorizar o pagamento de frete acima do orçado"],
      certa: 1,
      porque: "É repetitiva, de alto volume e reversível — dá para revisar sem custo real.",
    },
    {
      prompt: "Por que o cronômetro de uma prova não pode viver apenas no navegador?",
      opts: ["Porque o JavaScript é lento para contar o tempo",
             "Porque o fuso horário do aluno pode estar errado",
             "Porque a submissão é um endpoint comum e pode ser chamada sem o contador rodar",
             "Porque o React perde o estado ao trocar de aba"],
      certa: 2,
      porque: "O relógio confiável é o startedAt gravado no banco e conferido no servidor.",
    },
    {
      prompt: "Um modelo de linguagem erra “às vezes”. Que tipo de controle isso exige?",
      opts: ["Conferência total de 100% das saídas",
             "Amostragem periódica com critério de aceitação",
             "Nenhum controle, se o modelo for grande o bastante",
             "Apenas revisão quando o usuário reclamar"],
      certa: 1,
      porque: "Erro intermitente não se pega com conferência total — se pega com amostragem.",
    },
    {
      prompt: "O que caracteriza uma decisão “reversível” num processo logístico?",
      opts: ["Poder apagar o registro no sistema",
             "Ter aprovação de um gestor",
             "Estar documentada em procedimento",
             "Poder ser desfeita sem custo relevante no mundo real"],
      certa: 3,
      porque: "Se desfazer custa caro fisicamente, não é reversível — mesmo que o sistema permita.",
    },
  ];

  const SEG_TOTAL = 240; // 4 minutos, para a demonstração

  function telaProva(painel) {
    let respostas = {};
    let restante = SEG_TOTAL;
    let timer = null;
    let enviada = false;

    function mmss(s) {
      s = Math.max(0, s);
      return String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0");
    }

    function pintaProva() {
      painel.innerHTML = `
        <div class="vlz-env">
          <a class="vlz-volta" href="#demo-vlz" onclick="return false">← Provas do curso</a>
          <h1 class="vlz-h1">Prova do Módulo 2</h1>
          <p class="vlz-trilha">Tentativa 1 de 2 · nota mínima 60%</p>

          <div class="vlz-prova-topo" style="margin-top:1rem">
            <span class="vlz-relogio" id="vlz-relogio">⏱ ${mmss(restante)}</span>
            <span class="vlz-contagem" id="vlz-contagem">0/${QUESTOES.length} respondidas</span>
          </div>

          <div id="vlz-qs">
            ${QUESTOES.map((q, i) => `
              <div class="vlz-q">
                <p class="vlz-q-prompt">${i + 1}. ${esc(q.prompt)}</p>
                <div class="vlz-opts">
                  ${q.opts.map((o, j) => `
                    <label class="vlz-opt">
                      <input type="radio" name="q${i}" value="${j}">
                      <span>${esc(o)}</span>
                    </label>`).join("")}
                </div>
              </div>`).join("")}
          </div>

          <button class="vlz-btn vlz-btn-forte" type="button" id="vlz-enviar"
                  style="width:100%;justify-content:center;padding:.6rem">
            Enviar prova
          </button>
          <p class="vlz-min" style="margin-top:.6rem;text-align:center">
            O tempo é conferido no servidor — fechar esta aba não pausa nada.
          </p>
        </div>`;

      painel.querySelectorAll('input[type="radio"]').forEach((r) => {
        r.addEventListener("change", () => {
          respostas[r.name] = Number(r.value);
          painel.querySelector("#vlz-contagem").textContent =
            `${Object.keys(respostas).length}/${QUESTOES.length} respondidas`;
        });
      });

      painel.querySelector("#vlz-enviar").addEventListener("click", () => corrige(false));
    }

    function tick() {
      restante -= 1;
      const rel = painel.querySelector("#vlz-relogio");
      if (!rel) return;
      rel.textContent = "⏱ " + mmss(restante);
      rel.classList.toggle("urgente", restante <= 30);
      if (restante <= 0) corrige(true);
    }

    function corrige(expirou) {
      if (enviada) return;
      enviada = true;
      clearInterval(timer);

      // Espelha a regra do servidor: tentativa expirada é encerrada em branco.
      const finais = expirou ? {} : respostas;
      let acertos = 0;
      QUESTOES.forEach((q, i) => { if (finais["q" + i] === q.certa) acertos++; });
      const pct = Math.round((acertos / QUESTOES.length) * 100);

      painel.innerHTML = `
        <div class="vlz-env vlz-resultado">
          <div class="vlz-nota">${pct}%</div>
          <h3>${expirou ? "Tempo esgotado" : (pct >= 60 ? "Aprovado" : "Não atingiu a nota mínima")}</h3>
          <p>${expirou
              ? "A tentativa foi encerrada em branco pelo servidor. Aproveitar respostas enviadas fora do tempo tornaria o cronômetro decorativo."
              : `Você acertou ${acertos} de ${QUESTOES.length} questões. A correção acontece no servidor, junto com a checagem do tempo.`}</p>
          <div class="vlz-gab">
            ${QUESTOES.map((q, i) => {
              const ok = finais["q" + i] === q.certa;
              return `<div class="vlz-gab-item ${ok ? "vlz-ok" : "vlz-erro"}">
                        <strong>${i + 1}. ${ok ? "Correta" : "Incorreta"}</strong> —
                        ${esc(q.opts[q.certa])}. <em>${esc(q.porque)}</em>
                      </div>`;
            }).join("")}
          </div>
          <button class="vlz-btn" type="button" id="vlz-refazer" style="margin-top:1.4rem">
            Refazer a demonstração
          </button>
        </div>`;

      painel.querySelector("#vlz-refazer").addEventListener("click", () => {
        respostas = {}; restante = SEG_TOTAL; enviada = false;
        pintaProva(); timer = setInterval(tick, 1000);
      });
    }

    pintaProva();
    clearInterval(timer);
    timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }

  /* ── montagem e abas ──────────────────────────────────────────────── */
  window.DemoEscola = function iniciar() {
    const tela = document.getElementById("vlz-tela");
    if (!tela) return;

    const abas = [...document.querySelectorAll("#demo-vlz .aba")];
    const paineis = {
      "aba-aula":  document.getElementById("painel-aula"),
      "aba-chat":  document.getElementById("painel-chat"),
      "aba-prova": document.getElementById("painel-prova"),
    };
    const barra = document.getElementById("vlz-url");
    let pararProva = null;
    const montado = {};

    function monta(id) {
      if (montado[id]) return;
      montado[id] = true;
      if (id === "aba-aula") telaAula(paineis[id]);
      if (id === "aba-chat") telaChat(paineis[id]);
    }

    function seleciona(id) {
      abas.forEach((a) => {
        const ativa = a.id === id;
        a.setAttribute("aria-selected", String(ativa));
        a.tabIndex = ativa ? 0 : -1;
        paineis[a.id].hidden = !ativa;
      });
      barra.textContent = id === "aba-aula" ? URLS.aula : id === "aba-chat" ? URLS.chat : URLS.prova;

      if (pararProva) { pararProva(); pararProva = null; }
      if (id === "aba-prova") {
        // Recomeça a cada visita: um cronômetro rodando escondido não demonstra nada.
        pararProva = telaProva(paineis["aba-prova"]);
      } else {
        monta(id);
      }
    }

    abas.forEach((a) => {
      a.addEventListener("click", () => seleciona(a.id));
      a.addEventListener("keydown", (e) => {
        const i = abas.indexOf(a);
        let alvo = null;
        if (e.key === "ArrowRight") alvo = abas[(i + 1) % abas.length];
        if (e.key === "ArrowLeft") alvo = abas[(i - 1 + abas.length) % abas.length];
        if (e.key === "Home") alvo = abas[0];
        if (e.key === "End") alvo = abas[abas.length - 1];
        if (alvo) { e.preventDefault(); seleciona(alvo.id); alvo.focus(); }
      });
    });

    // tema da janela, independente do tema do site
    const btnTema = document.getElementById("vlz-tema");
    btnTema.addEventListener("click", () => {
      const atual = tela.getAttribute("data-v") === "escuro";
      tela.setAttribute("data-v", atual ? "claro" : "escuro");
      btnTema.setAttribute("aria-label",
        atual ? "Mudar a demonstração para o tema escuro" : "Mudar a demonstração para o tema claro");
    });

    monta("aba-aula");
    barra.textContent = URLS.aula;
  };
})();
