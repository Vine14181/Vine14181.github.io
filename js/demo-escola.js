/* =========================================================================
   Demo da Escola VLZ. Reconstrução das 5 áreas reais de navegação do sistema
   (Início, Meus cursos, Turma, Calendário e Perfil), com as três telas mais
   ricas (aula, chat e prova) totalmente interativas.

   Roda 100% local: nada sai do navegador, exceto o vídeo do YouTube, que só
   carrega se a pessoa clicar em "reproduzir" (facade sem requisição alguma
   até esse clique). Os identificadores nas rotas abaixo são fictícios, não
   correspondem a nenhum registro real do sistema em produção.
   ========================================================================= */
(function () {
  "use strict";

  const ROTAS = {
    dashboard:  "escola-vlz.onrender.com/dashboard",
    cursos:     "escola-vlz.onrender.com/cursos",
    aula:       "escola-vlz.onrender.com/cursos/ia-aplicada/aula/onde-a-ia-cabe-no-processo",
    provas:     "escola-vlz.onrender.com/cursos/ia-aplicada/provas/prova-modulo-2",
    turmaLista: "escola-vlz.onrender.com/turma",
    chat:       "escola-vlz.onrender.com/turma/turma-01-ia-aplicada/chat",
    calendario: "escola-vlz.onrender.com/calendario",
    perfil:     "escola-vlz.onrender.com/perfil",
  };

  const esc = (s) => String(s).replace(/[&<>"]/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  /* ================================================================
     INÍCIO (dashboard)
     ================================================================ */
  function telaDashboard(painel, ir) {
    painel.innerHTML = `
      <div class="vlz-env">
        <h1 class="vlz-h1" style="margin-top:0">Olá! 👋</h1>
        <p class="vlz-trilha">Bem-vindo(a) de volta à sua plataforma de estudos.</p>

        <button type="button" class="vlz-card-curso" data-ir-curso>
          <div>
            <h3>IA Aplicada na Operação</h3>
            <p class="vlz-trilha">Turma 01</p>
            <div class="vlz-progresso">
              <div class="vlz-progresso-barra"><span style="width:38%"></span></div>
              <span class="vlz-progresso-txt">5/13 aulas · 38%</span>
            </div>
          </div>
          <span class="vlz-seta">›</span>
        </button>

        <a class="vlz-banner" href="#" data-ir-provas>
          <span class="vlz-banner-ico">📄</span>
          <span>
            <strong>1 prova disponível</strong>
            <span class="vlz-trilha" style="display:block">Corrigida na hora, com o resultado na tela.</span>
          </span>
          <span class="vlz-badge">1</span>
        </a>

        <h3 class="vlz-sub-titulo">Próximos da sua turma</h3>
        <ul class="vlz-agenda">
          <li><span class="vlz-agenda-tipo vlz-agenda-live">ao vivo</span>
              <span>Aula ao vivo do Módulo 3</span><span class="vlz-agenda-data">dia 10</span></li>
          <li><span class="vlz-agenda-tipo vlz-agenda-prazo">prazo</span>
              <span>Prova do Módulo 2 fecha</span><span class="vlz-agenda-data">dia 18</span></li>
          <li><span class="vlz-agenda-tipo vlz-agenda-live">ao vivo</span>
              <span>Live de dúvidas com o professor</span><span class="vlz-agenda-data">dia 24</span></li>
        </ul>
      </div>`;

    painel.querySelector("[data-ir-curso]").addEventListener("click", () => ir("cursos"));
    painel.querySelector("[data-ir-provas]").addEventListener("click", (e) => {
      e.preventDefault(); ir("cursos", "prova");
    });
  }

  /* ================================================================
     MEUS CURSOS (currículo, aula e prova)
     ================================================================ */
  const MODULOS = [
    { titulo: "Módulo 1: Fundamentos", aulas: [
      { titulo: "O que muda com IA generativa", feita: true },
      { titulo: "Onde a IA cabe num processo real", atual: true },
    ]},
    { titulo: "Módulo 2: Aplicação prática", aulas: [
      { titulo: "Prompt como especificação", feita: false },
      { titulo: "Avaliando a saída do modelo", feita: false },
    ]},
  ];

  function telaCurriculo(painel, ir) {
    painel.innerHTML = `
      <div class="vlz-env">
        <a class="vlz-volta" href="#demo-vlz" data-voltar-dashboard>← Início</a>
        <h1 class="vlz-h1">IA Aplicada na Operação</h1>
        <div class="vlz-progresso" style="margin-top:.6rem">
          <div class="vlz-progresso-barra"><span style="width:38%"></span></div>
          <span class="vlz-progresso-txt">5/13 aulas concluídas · 38%</span>
        </div>

        <a class="vlz-banner" href="#" data-ir-provas style="margin-top:1.1rem">
          <span class="vlz-banner-ico">📄</span>
          <span><strong>1 prova disponível</strong>
            <span class="vlz-trilha" style="display:block">Ainda sem tentativa.</span></span>
          <span class="vlz-badge">1</span>
        </a>

        <div class="vlz-mods">
          ${MODULOS.map((m) => `
            <div class="vlz-mod">
              <h3>${esc(m.titulo)}</h3>
              <ul class="vlz-mod-lista">
                ${m.aulas.map((a) => `
                  <li>${a.atual
                    ? `<button type="button" class="vlz-mod-aula atual" data-ir-aula>
                         <span class="vlz-mod-ico">▶</span>
                         <span>${esc(a.titulo)}</span>
                         <span class="vlz-mod-tag">assistindo</span>
                       </button>`
                    : `<span class="vlz-mod-aula">
                         <span class="vlz-mod-ico">${a.feita ? "✓" : "○"}</span>
                         <span>${esc(a.titulo)}</span>
                       </span>`}
                  </li>`).join("")}
              </ul>
            </div>`).join("")}
        </div>
      </div>`;

    painel.querySelector("[data-voltar-dashboard]").addEventListener("click", (e) => { e.preventDefault(); ir("dashboard"); });
    painel.querySelector("[data-ir-provas]").addEventListener("click", (e) => { e.preventDefault(); ir("cursos", "prova"); });
    const aulaAtual = painel.querySelector("[data-ir-aula]");
    if (aulaAtual) aulaAtual.addEventListener("click", () => ir("cursos", "aula"));
  }

  const CHECKLIST = [
    "Sei explicar a diferença entre um modelo que gera texto e um que decide uma ação.",
    "Consigo identificar, num processo que conheço, onde a IA entra e onde ela atrapalha.",
    "Escrevi pelo menos um prompt com papel, contexto, restrição e formato de saída.",
  ];

  function telaAula(painel, ir) {
    painel.innerHTML = `
      <div class="vlz-env">
        <a class="vlz-volta" href="#demo-vlz" data-voltar-curriculo>← IA Aplicada na Operação</a>
        <h1 class="vlz-h1">Onde a IA cabe num processo real</h1>
        <p class="vlz-trilha">Módulo 1: Fundamentos</p>

        <div class="vlz-video" id="vlz-video-caixa">
          <div class="vlz-video-facade" id="vlz-video-facade">
            <button class="vlz-video-play" type="button" id="vlz-video-btn" aria-label="Reproduzir vídeo">▶</button>
            <p class="vlz-video-titulo">Diferença entre IA, Automação e Machine Learning</p>
            <p class="vlz-video-canal">Vinicius Vaz · YouTube</p>
          </div>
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
          os pontos em que um modelo de linguagem agrega valor, e os pontos em que ele
          só adiciona risco.
        </div>

        <article class="vlz-prosa">
          <p>Antes de pensar em <em>onde colocar a IA</em>, vale perguntar qual decisão do processo
             é <strong>cara, repetitiva e reversível</strong>. Cara, porque justifica o esforço.
             Repetitiva, porque gera volume suficiente para valer a pena. Reversível, porque permite
             errar sem causar prejuízo.</p>

          <h3>Os três tipos de tarefa</h3>
          <ul>
            <li><strong>Transformar.</strong> O texto entra num formato e sai em outro. Resumo de
                ocorrência, padronização de descrição de item, extração de campo de uma nota.</li>
            <li><strong>Classificar.</strong> Dado um item, escolher entre categorias conhecidas.
                Triagem de chamado, motivo de devolução, prioridade de pedido.</li>
            <li><strong>Decidir e agir.</strong> O modelo escolhe e executa. É onde mora o risco:
                exige limite, registro e um humano no caminho.</li>
          </ul>

          <p>Na prática, a maior parte dos ganhos na operação vem dos dois primeiros tipos. O
             terceiro exige muito mais controle e é onde acontecem os erros mais caros.</p>
        </article>

        <div class="vlz-ex">
          <h3>Exercício prático</h3>
          <p>Escolha um processo que você opera hoje. Liste cinco decisões que ele exige e
             classifique cada uma em transformar, classificar ou decidir. Depois marque quais
             são reversíveis. As que forem reversíveis e repetitivas são boas candidatas para a
             primeira automação.</p>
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

    painel.querySelector("[data-voltar-curriculo]").addEventListener("click", (e) => { e.preventDefault(); ir("cursos"); });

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

    // Facade sem requisição: só carrega o iframe do YouTube quando clicado.
    painel.querySelector("#vlz-video-btn").addEventListener("click", () => {
      const caixa = painel.querySelector("#vlz-video-caixa");
      caixa.classList.add("vlz-video--tocando");
      caixa.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/fpNtmyq7SsM?autoplay=1&rel=0"
        title="Diferença entre IA, Automação e Machine Learning, por Vinicius Vaz"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        allowfullscreen loading="lazy" style="width:100%;height:100%;border:0"></iframe>`;
    });
  }

  /* ================================================================
     TURMA (lista de turmas e chat)
     ================================================================ */
  const HORA = (min) => {
    const d = new Date(Date.now() - min * 60000);
    return d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
  };

  const MSGS = [
    { autor: "Prof. Rafael Meireles", eu: false, texto: "Pessoal, subi os slides da aula 2 nos materiais. Quem não conseguiu abrir me avisa aqui.", min: 52 },
    { autor: "Camila Andrade",        eu: false, texto: "Abriu certinho, professor. Uma dúvida: no exercício, “reversível” vale para decisão que dá pra desfazer no sistema ou também no processo físico?", min: 47 },
    { autor: "Prof. Rafael Meireles", eu: false, texto: "Boa pergunta. Vale para o processo inteiro. Se desfazer custa caro no mundo real, não é reversível, mesmo que o sistema deixe apagar o registro.", min: 45 },
    { autor: "Você",                  eu: true,  texto: "Faz sentido. No estoque, estornar uma saída no sistema é fácil, mas a caixa já saiu na carreta.", min: 41 },
    { autor: "Prof. Rafael Meireles", eu: false, texto: "É exatamente esse o ponto. Guarde esse exemplo porque ele cai na prova. 😄", min: 39 },
  ];
  const RESPOSTAS = [
    "Boa! Anota isso no exercício, porque é esse o raciocínio que eu quero ver.",
    "Perfeito. Para quem quiser aprofundar, tem um material extra no módulo 3.",
    "Concordo. E repara que isso muda o controle: amostragem em vez de conferência total.",
    "Isso mesmo. Traz esse exemplo na próxima aula ao vivo para a gente discutir com a turma.",
  ];

  function telaTurmaLista(painel, ir) {
    painel.innerHTML = `
      <div class="vlz-env">
        <h1 class="vlz-h1" style="margin-top:0">Minhas turmas</h1>
        <button type="button" class="vlz-card-curso" data-ir-chat>
          <div>
            <h3>IA Aplicada na Operação · Turma 01</h3>
            <p class="vlz-trilha">3 mensagens novas desde ontem</p>
          </div>
          <span class="vlz-seta">›</span>
        </button>
      </div>`;
    painel.querySelector("[data-ir-chat]").addEventListener("click", () => ir("turma", "chat"));
  }

  function telaChat(painel, ir) {
    painel.innerHTML = `
      <div class="vlz-chat">
        <div class="vlz-chat-topo">
          <a class="vlz-volta" href="#demo-vlz" data-voltar-turma>← Minhas turmas</a>
          <h2>IA Aplicada na Operação · Turma 01</h2>
          <p>Conversa aberta entre todos os alunos desta turma e quem responde por ela.</p>
        </div>
        <div class="vlz-msgs" id="vlz-msgs"></div>
        <div class="vlz-sse"><i></i> conectado por SSE, numa rota dedicada de streaming</div>
        <form class="vlz-envio" id="vlz-form">
          <input id="vlz-input" placeholder="Escreva uma mensagem…" autocomplete="off"
                 aria-label="Mensagem para a turma">
          <button class="vlz-btn vlz-btn-forte" type="submit">Enviar</button>
        </form>
      </div>`;

    painel.querySelector("[data-voltar-turma]").addEventListener("click", (e) => { e.preventDefault(); ir("turma"); });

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
      if (window.Conquistas) window.Conquistas.ganhar("escola-chat");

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

  /* ================================================================
     PROVA
     ================================================================ */
  const QUESTOES = [
    {
      prompt: "Numa operação de estoque, qual destas é a melhor primeira candidata à automação com IA?",
      opts: ["Aprovar a baixa definitiva de um item avariado",
             "Padronizar a descrição de itens cadastrados com texto livre",
             "Decidir sozinho o remanejamento entre centros de distribuição",
             "Autorizar o pagamento de frete acima do orçado"],
      certa: 1,
      porque: "É uma tarefa repetitiva, de alto volume e reversível. Dá para revisar sem custo real.",
    },
    {
      prompt: "Por que o cronômetro de uma prova não pode viver apenas no navegador?",
      opts: ["Porque o JavaScript é lento para contar o tempo",
             "Porque o fuso horário do aluno pode estar errado",
             "Porque a submissão é um endpoint comum e pode ser chamada sem o contador rodar",
             "Porque o React perde o estado ao trocar de aba"],
      certa: 2,
      porque: "O relógio confiável é o carimbo de início gravado no banco e conferido no servidor.",
    },
    {
      prompt: "Um modelo de linguagem erra “às vezes”. Que tipo de controle isso exige?",
      opts: ["Conferência total de 100% das saídas",
             "Amostragem periódica com critério de aceitação",
             "Nenhum controle, se o modelo for grande o bastante",
             "Apenas revisão quando o usuário reclamar"],
      certa: 1,
      porque: "Conferir 100% das saídas não escala. A amostragem periódica controla o erro intermitente a um custo viável.",
    },
    {
      prompt: "O que caracteriza uma decisão “reversível” num processo logístico?",
      opts: ["Poder apagar o registro no sistema",
             "Ter aprovação de um gestor",
             "Estar documentada em procedimento",
             "Poder ser desfeita sem custo relevante no mundo real"],
      certa: 3,
      porque: "Se desfazer custa caro fisicamente, não é reversível, mesmo que o sistema permita.",
    },
  ];

  const SEG_TOTAL = 240; // 4 minutos, para a demonstração

  function telaProva(painel, ir) {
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
          <a class="vlz-volta" href="#demo-vlz" data-voltar-curriculo>← IA Aplicada na Operação</a>
          <h1 class="vlz-h1">Prova do Módulo 2</h1>
          <p class="vlz-trilha">Tentativa 1 de 2, nota mínima de 60%</p>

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
            O tempo é conferido no servidor. Fechar esta aba não pausa nada.
          </p>
        </div>`;

      painel.querySelector("[data-voltar-curriculo]").addEventListener("click", (e) => { e.preventDefault(); clearInterval(timer); ir("cursos"); });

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
      if (window.Conquistas) window.Conquistas.ganhar("escola-prova");

      const finais = expirou ? {} : respostas;
      let acertos = 0;
      QUESTOES.forEach((q, i) => { if (finais["q" + i] === q.certa) acertos++; });
      const pct = Math.round((acertos / QUESTOES.length) * 100);

      painel.innerHTML = `
        <div class="vlz-env vlz-resultado">
          <div class="vlz-nota">${pct}%</div>
          <h3>${expirou ? "Tempo esgotado" : (pct >= 60 ? "Aprovado" : "Não atingiu a nota mínima")}</h3>
          <p>${expirou
              ? "A tentativa foi encerrada em branco pelo servidor, que não aceita respostas enviadas depois do prazo."
              : `Você acertou ${acertos} de ${QUESTOES.length} questões. A correção acontece no servidor, junto com a checagem do tempo.`}</p>
          <div class="vlz-gab">
            ${QUESTOES.map((q, i) => {
              const ok = finais["q" + i] === q.certa;
              return `<div class="vlz-gab-item ${ok ? "vlz-ok" : "vlz-erro"}">
                        <strong>${i + 1}. ${ok ? "Correta" : "Incorreta"}.</strong>
                        Resposta certa: ${esc(q.opts[q.certa])}. <em>${esc(q.porque)}</em>
                      </div>`;
            }).join("")}
          </div>
          <div class="vlz-btns" style="justify-content:center;margin-top:1.4rem">
            <button class="vlz-btn" type="button" id="vlz-refazer">Refazer a demonstração</button>
            <button class="vlz-btn" type="button" id="vlz-voltar-curso">Voltar ao curso</button>
          </div>
        </div>`;

      painel.querySelector("#vlz-refazer").addEventListener("click", () => {
        respostas = {}; restante = SEG_TOTAL; enviada = false;
        pintaProva(); timer = setInterval(tick, 1000);
      });
      painel.querySelector("#vlz-voltar-curso").addEventListener("click", () => ir("cursos"));
    }

    pintaProva();
    clearInterval(timer);
    timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }

  /* ================================================================
     CALENDÁRIO
     ================================================================ */
  function telaCalendario(painel) {
    const hoje = new Date();
    const ano = hoje.getFullYear(), mes = hoje.getMonth();
    const nomeMes = hoje.toLocaleDateString("pt-BR", { month: "long", year: "numeric" });
    const primeiroDiaSemana = new Date(ano, mes, 1).getDay();
    const totalDias = new Date(ano, mes + 1, 0).getDate();

    // Eventos fictícios fixados em dias plausíveis do mês corrente.
    const eventos = {
      [Math.min(10, totalDias)]: { titulo: "Aula ao vivo do Módulo 3", tipo: "LIVE" },
      [Math.min(18, totalDias)]: { titulo: "Prova do Módulo 2 fecha", tipo: "PRAZO" },
      [Math.min(24, totalDias)]: { titulo: "Live de dúvidas com o professor", tipo: "LIVE" },
    };

    let celulas = "";
    for (let i = 0; i < primeiroDiaSemana; i++) celulas += `<div class="vlz-cal-dia vlz-cal-vazio"></div>`;
    for (let d = 1; d <= totalDias; d++) {
      const ev = eventos[d];
      const hojeMarcado = d === hoje.getDate();
      celulas += `
        ${ev
          ? `<button type="button" class="vlz-cal-dia vlz-cal-tem-evento ${hojeMarcado ? "vlz-cal-hoje" : ""}"
                     data-dia="${d}" aria-label="Dia ${d}, ${esc(ev.titulo)}">
               <span>${d}</span><i class="vlz-cal-ponto"></i>
             </button>`
          : `<div class="vlz-cal-dia ${hojeMarcado ? "vlz-cal-hoje" : ""}"><span>${d}</span></div>`}`;
    }

    painel.innerHTML = `
      <div class="vlz-env">
        <div class="vlz-cal-cabeca">
          <div>
            <h1 class="vlz-h1" style="margin-top:0">Calendário</h1>
            <p class="vlz-trilha">Aulas ao vivo, prazos de prova e avisos da sua turma.</p>
          </div>
          <button class="vlz-btn" type="button" id="vlz-ics">⭳ Exportar (.ics)</button>
        </div>
        <p class="vlz-cal-mes">${esc(nomeMes.charAt(0).toUpperCase() + nomeMes.slice(1))}</p>
        <div class="vlz-cal-semana">
          <span>D</span><span>S</span><span>T</span><span>Q</span><span>Q</span><span>S</span><span>S</span>
        </div>
        <div class="vlz-cal-grade">${celulas}</div>
        <div id="vlz-cal-detalhe" class="vlz-cal-detalhe" hidden></div>
      </div>`;

    const detalhe = painel.querySelector("#vlz-cal-detalhe");
    painel.querySelectorAll("[data-dia]").forEach((el) => {
      el.addEventListener("click", () => {
        const ev = eventos[el.dataset.dia];
        detalhe.hidden = false;
        detalhe.innerHTML = `<strong>${esc(String(el.dataset.dia))} de ${esc(nomeMes)}</strong><br>${esc(ev.titulo)}`;
      });
    });
    painel.querySelector("#vlz-ics").addEventListener("click", (e) => {
      const b = e.currentTarget;
      b.textContent = "✓ .ics gerado (demonstração)";
      setTimeout(() => { b.textContent = "⭳ Exportar (.ics)"; }, 1800);
    });
  }

  /* ================================================================
     PERFIL
     ================================================================ */
  function telaPerfil(painel) {
    painel.innerHTML = `
      <div class="vlz-env">
        <h1 class="vlz-h1" style="margin-top:0">Perfil</h1>
        <div class="vlz-perfil-card">
          <div class="vlz-perfil-nome">Estudante Demonstração</div>
          <div class="vlz-trilha">estudante@example.com</div>
          <div class="vlz-perfil-linha"><span>Turma</span><strong>IA Aplicada na Operação · Turma 01</strong></div>
          <div class="vlz-perfil-linha"><span>Aulas concluídas</span><strong>5 de 13</strong></div>
          <div class="vlz-perfil-linha"><span>Sequência de estudo</span><strong>4 dias 🔥</strong></div>
          <button class="vlz-btn" type="button" id="vlz-sair" style="margin-top:1rem">Sair</button>
          <p class="vlz-nota-demo" id="vlz-nota-sair" hidden>
            Isso aqui é só uma demonstração. No app real isso encerraria sua sessão.
          </p>
        </div>
      </div>`;

    painel.querySelector("#vlz-sair").addEventListener("click", () => {
      painel.querySelector("#vlz-nota-sair").hidden = false;
    });
  }

  /* ================================================================
     roteador e montagem das 5 abas reais
     ================================================================ */
  window.DemoEscola = function iniciar() {
    const tela = document.getElementById("vlz-tela");
    if (!tela) return;

    const abas = [...document.querySelectorAll("#demo-vlz .aba")];
    const paineis = {
      "aba-dashboard":  document.getElementById("painel-dashboard"),
      "aba-cursos":     document.getElementById("painel-cursos"),
      "aba-turma":      document.getElementById("painel-turma"),
      "aba-calendario": document.getElementById("painel-calendario"),
      "aba-perfil":     document.getElementById("painel-perfil"),
    };
    const barra = document.getElementById("vlz-url");
    let pararTimer = null;

    // sub-navegação interna de "cursos" e "turma"
    const subCursos = { atual: "curriculo" };
    const subTurma = { atual: "lista" };

    function renderCursos() {
      if (pararTimer) { pararTimer(); pararTimer = null; }
      const p = paineis["aba-cursos"];
      const ir2 = (secaoOuSub, sub) => {
        if (secaoOuSub !== "cursos") { selecionaAba("aba-" + secaoOuSub); return; }
        subCursos.atual = sub; renderCursos();
      };
      if (subCursos.atual === "aula") { telaAula(p, ir2); barra.textContent = ROTAS.aula; }
      else if (subCursos.atual === "prova") { pararTimer = telaProva(p, ir2); barra.textContent = ROTAS.provas; }
      else { telaCurriculo(p, ir2); barra.textContent = ROTAS.cursos; }
    }

    function renderTurma() {
      const p = paineis["aba-turma"];
      const ir2 = (secaoOuSub, sub) => {
        if (secaoOuSub !== "turma") { selecionaAba("aba-" + secaoOuSub); return; }
        subTurma.atual = sub; renderTurma();
      };
      if (subTurma.atual === "chat") { telaChat(p, ir2); barra.textContent = ROTAS.chat; }
      else { telaTurmaLista(p, ir2); barra.textContent = ROTAS.turmaLista; }
    }

    const irGlobal = (secao, sub) => {
      if (secao === "cursos" && sub) subCursos.atual = sub;
      if (secao === "turma" && sub) subTurma.atual = sub;
      selecionaAba("aba-" + secao);
    };

    function selecionaAba(id) {
      abas.forEach((a) => {
        const ativa = a.id === id;
        a.setAttribute("aria-selected", String(ativa));
        a.tabIndex = ativa ? 0 : -1;
        paineis[a.id].hidden = !ativa;
      });
      if (id !== "aba-cursos" && pararTimer) { pararTimer(); pararTimer = null; }

      if (id === "aba-dashboard") { telaDashboard(paineis[id], irGlobal); barra.textContent = ROTAS.dashboard; }
      else if (id === "aba-cursos") renderCursos();
      else if (id === "aba-turma") renderTurma();
      else if (id === "aba-calendario") { telaCalendario(paineis[id]); barra.textContent = ROTAS.calendario; }
      else if (id === "aba-perfil") { telaPerfil(paineis[id]); barra.textContent = ROTAS.perfil; }
    }

    abas.forEach((a) => {
      a.addEventListener("click", () => selecionaAba(a.id));
      a.addEventListener("keydown", (e) => {
        const i = abas.indexOf(a);
        let alvo = null;
        if (e.key === "ArrowRight") alvo = abas[(i + 1) % abas.length];
        if (e.key === "ArrowLeft") alvo = abas[(i - 1 + abas.length) % abas.length];
        if (e.key === "Home") alvo = abas[0];
        if (e.key === "End") alvo = abas[abas.length - 1];
        if (alvo) { e.preventDefault(); selecionaAba(alvo.id); alvo.focus(); }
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

    selecionaAba("aba-dashboard");
  };
})();
