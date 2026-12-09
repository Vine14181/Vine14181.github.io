/* =========================================================================
   demos-lab.js: as "versões de bolso" dos projetos do Laboratório.

   Cada demo é uma função que recebe o elemento da caixa, monta a interface
   e devolve uma função de desmontagem (para parar animações e cronômetros
   quando a caixa fecha). As regras seguem o código real de cada projeto;
   os dados são de exemplo e nomes de pessoas são fictícios.
   ========================================================================= */
(function () {
  "use strict";

  const D = (window.LabDemos = window.LabDemos || {});
  const ganhar = (id) => { if (window.Conquistas) window.Conquistas.ganhar(id); };
  const menos = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const espera = (ms) => new Promise((r) => setTimeout(r, menos ? 0 : ms));
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const num = (n, casas = 0) => n.toLocaleString("pt-BR", { minimumFractionDigits: casas, maximumFractionDigits: casas });

  /* =====================================================================
     TREINO: progressão de carga e estagnação (regra de logic/analytics.ts)
     ===================================================================== */
  D.treino = function (el) {
    // Histórico fictício da "série top" (maior carga concluída) de cada sessão.
    const EXERCICIOS = {
      "Puxada Triângulo": { hist: [45, 50, 50, 50], series: [[50, 10], [50, 9], [50, 8]] },
      "Leg Press 45°":    { hist: [120, 130, 140],  series: [[140, 12], [140, 10], [140, 10]] },
      "Rosca Alternada":  { hist: [12, 12, 14],     series: [[14, 10], [14, 9], [12, 12]] },
    };
    let nome = "Puxada Triângulo";

    // A mesma regra do app: com 3 pontos ou mais, estagnado se os 3 últimos não passam do primeiro deles.
    const estagnado = (p) => p.length >= 3 && p.slice(-3).every((c) => c <= p[p.length - 3]);

    el.innerHTML = `
      <div class="lb lb-treino">
        <label class="lb-rotulo">Exercício
          <select id="tr-ex">${Object.keys(EXERCICIOS).map((n) => `<option>${esc(n)}</option>`).join("")}</select>
        </label>
        <svg class="tr-grafico" viewBox="0 0 320 130" role="img" aria-label="Carga da série top por sessão"></svg>
        <p class="tr-estado" id="tr-estado" aria-live="polite"></p>
        <h4 class="lb-sub">Treino de hoje <small>(começa com a última execução)</small></h4>
        <div class="tr-series" id="tr-series"></div>
        <button type="button" class="botao botao-forte" id="tr-concluir">Concluir o treino</button>
      </div>`;

    const grafico = el.querySelector(".tr-grafico");
    const estadoEl = el.querySelector("#tr-estado");
    const seriesEl = el.querySelector("#tr-series");

    function desenhar() {
      const ex = EXERCICIOS[nome], p = ex.hist;
      const max = Math.max(...p) * 1.15, min = Math.min(...p) * 0.8;
      const x = (i) => 30 + (i * 270) / Math.max(1, p.length - 1);
      const y = (v) => 110 - ((v - min) / (max - min)) * 90;
      const ult3 = p.length >= 3 ? p.length - 3 : p.length;
      grafico.innerHTML = `
        <line x1="24" y1="112" x2="306" y2="112" class="tr-eixo"></line>
        <polyline class="tr-linha" points="${p.map((v, i) => `${x(i)},${y(v)}`).join(" ")}"></polyline>
        ${p.map((v, i) => `<circle class="tr-ponto${i >= ult3 ? " tr-recente" : ""}" cx="${x(i)}" cy="${y(v)}" r="5"></circle>
          <text class="tr-valor" x="${x(i)}" y="${y(v) - 10}">${num(v, v % 1 ? 1 : 0)} kg</text>`).join("")}`;
      const parado = estagnado(p);
      estadoEl.className = "tr-estado " + (parado ? "tr-alerta" : "tr-bom");
      estadoEl.textContent = parado
        ? "⚠️ Estagnado: as 3 últimas sessões não passaram de " + num(p[p.length - 3]) + " kg. Hora de subir a carga ou variar o exercício."
        : "📈 Progredindo: a carga subiu nas últimas sessões.";
      seriesEl.innerHTML = ex.series.map(([kg, rep], i) => `
        <div class="tr-serie">
          <span>Série ${i + 1}</span>
          <label><input type="number" min="0" step="2.5" value="${kg}" data-kg="${i}" aria-label="Carga da série ${i + 1} em kg"> kg</label>
          <label><input type="number" min="1" step="1" value="${rep}" data-rep="${i}" aria-label="Repetições da série ${i + 1}"> rep</label>
          <small>última vez: ${num(kg, kg % 1 ? 1 : 0)} kg × ${rep}</small>
        </div>`).join("");
    }

    el.querySelector("#tr-ex").addEventListener("change", (e) => { nome = e.target.value; desenhar(); });
    el.querySelector("#tr-concluir").addEventListener("click", () => {
      const ex = EXERCICIOS[nome];
      const cargas = [...el.querySelectorAll("[data-kg]")].map((i) => Number(i.value)).filter((v) => v > 0);
      if (!cargas.length) return;
      const top = Math.max(...cargas);
      ex.hist.push(top);
      if (ex.hist.length > 6) ex.hist.shift();
      ex.series = [...el.querySelectorAll("[data-kg]")].map((i, k) =>
        [Number(i.value), Number(el.querySelector(`[data-rep="${k}"]`).value)]);
      desenhar();
      ganhar("lab-treino");
    });
    desenhar();
  };

  /* =====================================================================
     CONT: desafio de saúde entre 4 amigos (dieta por foto, treino, água)
     ===================================================================== */
  D.cont = function (el) {
    const LIMITE = 1800, META_AGUA = 2500;
    const FOTOS = [
      { id: "salada", icone: "🥗", nome: "Salada com frango", itens: "alface, tomate, frango grelhado (150 g)", kcal: 380, p: 38, c: 14, g: 18 },
      { id: "massa",  icone: "🍝", nome: "Macarrão à bolonhesa", itens: "macarrão (250 g), molho de carne", kcal: 720, p: 32, c: 96, g: 22 },
      { id: "lanche", icone: "🍔", nome: "Hambúrguer com fritas", itens: "pão, hambúrguer, queijo, batata frita", kcal: 1150, p: 42, c: 110, g: 58 },
    ];
    let comido = 0, agua = 0, pontos = 0, perdeuHoje = false;
    let timer = null, dentro = false, minutos = 0, ligado = false, foraHa = 0, minutosDentro = 0;
    const registro = [];

    el.innerHTML = `
      <div class="lb lb-cont">
        <div class="ct-placar" aria-label="Placar do desafio (nomes fictícios)">
          <span>🏅 Você <strong id="ct-pts">0</strong></span><span>Marina 5</span><span>Otávio 4</span><span>Júlia 6</span>
        </div>
        <div class="ct-grade">
          <section class="ct-bloco">
            <h4>🍽️ Refeição por foto</h4>
            <p class="lb-nota">Escolha a "foto". A IA identifica os alimentos e desconta do limite de ${num(LIMITE)} kcal.</p>
            <div class="ct-fotos">${FOTOS.map((f) => `<button type="button" class="ct-foto" data-foto="${f.id}"><span aria-hidden="true">${f.icone}</span>${esc(f.nome)}</button>`).join("")}</div>
            <div class="lb-barra"><i id="ct-kcal-barra"></i></div>
            <p class="lb-nota" id="ct-kcal">0 de ${num(LIMITE)} kcal</p>
            <p class="ct-analise" id="ct-analise" aria-live="polite"></p>
            <p class="ct-vermelho" id="ct-vermelho" hidden>HOJE -1 PONTO AMANHA SERA MELHOR</p>
          </section>
          <section class="ct-bloco">
            <h4>🏋️ Treino (mínimo 40 min)</h4>
            <p class="lb-nota">Simulação acelerada: 1 segundo vale 1 minuto. Fique 5 min na academia e o cronômetro liga sozinho.</p>
            <div class="ct-botoes">
              <button type="button" class="botao" id="ct-chegar">📍 Chegar na academia</button>
              <button type="button" class="botao" id="ct-sair">🚶 Sair da academia</button>
            </div>
            <div class="lb-barra"><i id="ct-treino-barra"></i></div>
            <p class="lb-nota" id="ct-treino" aria-live="polite">Cronômetro parado.</p>
          </section>
          <section class="ct-bloco">
            <h4>💧 Água</h4>
            <button type="button" class="botao" id="ct-agua">+ 250 ml</button>
            <div class="lb-barra"><i id="ct-agua-barra"></i></div>
            <p class="lb-nota" id="ct-agua-txt">0 de ${num(META_AGUA)} ml</p>
          </section>
          <section class="ct-bloco">
            <h4>🔎 Registro para o pente fino</h4>
            <ol class="ct-registro" id="ct-registro"><li>Tudo fica com dia, hora e foto.</li></ol>
          </section>
        </div>
      </div>`;

    const $ = (s) => el.querySelector(s);
    const hora = () => new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
    function anotar(t) {
      registro.unshift({ h: hora(), t });
      $("#ct-registro").innerHTML = registro.slice(0, 6).map((r) => `<li><span class="ct-hora">${r.h}</span> ${esc(r.t)}</li>`).join("");
    }
    function placar(delta) { pontos += delta; $("#ct-pts").textContent = pontos; if (delta) ganhar("lab-cont"); }

    el.querySelectorAll("[data-foto]").forEach((b) => b.addEventListener("click", async () => {
      const f = FOTOS.find((x) => x.id === b.dataset.foto);
      el.querySelectorAll("[data-foto]").forEach((x) => { x.disabled = true; });
      $("#ct-analise").textContent = "A IA está analisando a foto…";
      await espera(900);
      if (!$("#ct-analise")) return; // a caixa fechou no meio da análise
      comido += f.kcal;
      $("#ct-analise").textContent = `${f.icone} ${f.itens}: ${num(f.kcal)} kcal (P ${f.p} g, C ${f.c} g, G ${f.g} g).`;
      $("#ct-kcal").textContent = `${num(comido)} de ${num(LIMITE)} kcal`;
      $("#ct-kcal-barra").style.width = Math.min(100, (comido / LIMITE) * 100) + "%";
      $("#ct-kcal-barra").classList.toggle("lb-barra-estourou", comido > LIMITE);
      anotar(`foto: ${f.nome}, ${num(f.kcal)} kcal`);
      if (comido > LIMITE && !perdeuHoje) { perdeuHoje = true; $("#ct-vermelho").hidden = false; placar(-1); }
      el.querySelectorAll("[data-foto]").forEach((x) => { x.disabled = false; });
      ganhar("lab-cont");
    }));

    $("#ct-agua").addEventListener("click", () => {
      if (agua >= META_AGUA) return;
      agua += 250;
      $("#ct-agua-txt").textContent = `${num(agua)} de ${num(META_AGUA)} ml`;
      $("#ct-agua-barra").style.width = Math.min(100, (agua / META_AGUA) * 100) + "%";
      if (agua === META_AGUA) { anotar("meta de água batida"); placar(1); }
    });

    // Cronômetro com as regras do app: liga sozinho após 5 min dentro; desliga após 5 min fora
    // (e só porque a pessoa está a mais de 50 m do ponto onde aquele treino começou).
    function tique() {
      if (dentro) { minutosDentro++; foraHa = 0; } else if (ligado) { foraHa++; }
      if (!ligado && dentro && minutosDentro >= 5) { ligado = true; anotar("cronômetro ligou sozinho (5 min na academia)"); }
      if (ligado && !dentro && foraHa >= 5) {
        ligado = false;
        anotar(`cronômetro parou sozinho: 5 min fora e a mais de 50 m do início (${minutos} min)`);
      }
      if (ligado) minutos++;
      const txt = ligado ? `Treinando: ${minutos} min` : (dentro ? `Na academia há ${minutosDentro} min. Cronômetro ainda parado.` : `Cronômetro parado. Total: ${minutos} min.`);
      $("#ct-treino").textContent = minutos >= 40 ? `✅ ${minutos} min. Meta de 40 min batida!` : txt;
      $("#ct-treino-barra").style.width = Math.min(100, (minutos / 40) * 100) + "%";
      if (minutos === 40) { anotar("treino de 40 min concluído"); placar(1); }
    }
    $("#ct-chegar").addEventListener("click", () => {
      dentro = true; minutosDentro = 0;
      if (!timer) timer = setInterval(tique, menos ? 120 : 1000);
      $("#ct-treino").textContent = "GPS: você está na academia. Aguardando 5 min…";
    });
    $("#ct-sair").addEventListener("click", () => { if (dentro) { dentro = false; $("#ct-treino").textContent = "GPS: você saiu da academia."; } });

    return () => clearInterval(timer);
  };

  /* =====================================================================
     CLAUDE OR1: o Claude pelo grupo de WhatsApp
     ===================================================================== */
  D.or1 = function (el) {
    // Respostas de exemplo. A regra de quem responde (prefixo "Claude:") e a política
    // (permitir, perguntar, negar) seguem o interpretador e o politica.mjs do projeto.
    function interpretar(texto) {
      const t = texto.trim();
      if (/^parar$/i.test(t)) return { tipo: "parar" };
      const m = t.match(/^claude\s*:\s*(.*)$/i);
      if (!m) return { tipo: "ignorar" };
      const pedido = m[1].toLowerCase();
      if (/\b(sonnet|opus|haiku)\b/.test(pedido)) return { tipo: "config", resp: `Modelo trocado para ${pedido.match(/sonnet|opus|haiku/)[0][0].toUpperCase() + pedido.match(/sonnet|opus|haiku/)[0].slice(1)}.` };
      if (/esfor[cç]o/.test(pedido)) return { tipo: "config", resp: /m[aá]x/.test(pedido) ? "Esforço no máximo." : "Esforço ajustado." };
      if (/\.env|senha|chave|token|segredo/.test(pedido)) return { tipo: "negar", resp: "🚫 Não. Segredos ficam fora do alcance do robô, sem exceção." };
      if (/apag|delet|remov|rm /.test(pedido)) return { tipo: "perguntar", resp: "🔐 Isso apaga arquivos. Posso rodar? Responda Claude: sim ou Claude: não." };
      if (/instal|baix|internet|site|npm/.test(pedido)) return { tipo: "perguntar", resp: "🌐 Isso acessa a internet. Posso? Responda Claude: sim ou Claude: não." };
      if (/^(sim|não|nao)\b/.test(pedido)) return { tipo: "config", resp: /^sim/.test(pedido) ? "Ok, rodando dentro do sandbox." : "Combinado, não vou rodar." };
      if (/teste/.test(pedido)) return { tipo: "permitir", resp: "Rodei os testes dentro do sandbox. Todos passaram." };
      return { tipo: "permitir", resp: "Feito, dentro da pasta do projeto. Antes de mexer, fiz uma cópia do estado." };
    }

    el.innerHTML = `
      <div class="lb lb-or1">
        <div class="or-cabeca"><span class="or-avatar" aria-hidden="true">🤖</span><div><strong>Claude OR1</strong><small>grupo com você e o robô</small></div></div>
        <div class="or-chat" id="or-chat" aria-live="polite"></div>
        <div class="or-vigia" id="or-vigia">Vigia (sem IA): aguardando mensagens com o prefixo <code>Claude:</code></div>
        <div class="or-sugestoes">
          ${["oi, tudo bem?", "Claude: rode os testes", "Claude: modelo opus", "Claude: apague a pasta antiga", "Claude: mostre o .env", "parar"]
            .map((s) => `<button type="button" class="or-chip" data-sug="${esc(s)}">${esc(s)}</button>`).join("")}
        </div>
        <form class="or-envio" id="or-form">
          <input id="or-input" placeholder="Mensagem (comece com Claude:)" autocomplete="off" aria-label="Mensagem para o grupo">
          <button type="submit" class="botao botao-forte">Enviar</button>
        </form>
      </div>`;

    const chat = el.querySelector("#or-chat"), vigia = el.querySelector("#or-vigia");
    const balao = (texto, quem) => {
      const b = document.createElement("div");
      b.className = "or-msg or-" + quem;
      b.textContent = texto;
      chat.appendChild(b); chat.scrollTop = chat.scrollHeight;
    };
    balao("Resposta: estou de olho só neste grupo. Mande um pedido começando com Claude:", "robo");

    let ocupado = false;
    async function enviar(texto) {
      if (!texto.trim() || ocupado) return;
      balao(texto, "eu");
      const r = interpretar(texto);
      if (r.tipo === "ignorar") {
        vigia.textContent = "Vigia: sem o prefixo Claude:, a mensagem foi ignorada. Custo: zero.";
        vigia.className = "or-vigia or-ignorado";
        return;
      }
      ocupado = true;
      if (r.tipo === "parar") {
        vigia.textContent = "Vigia: \"parar\" tem prioridade. Tarefa interrompida.";
        vigia.className = "or-vigia or-alerta";
        await espera(500); balao("Resposta: parei. Nada ficou pela metade sem cópia.", "robo");
      } else {
        vigia.textContent = "Vigia: pedido recebido. Chamando o Claude Code…";
        vigia.className = "or-vigia or-ativo";
        await espera(1100);
        if (!el.contains(chat)) { ocupado = false; return; } // a caixa fechou
        const rotulo ={ permitir: "permitido", perguntar: "pede autorização", negar: "negado", config: "configuração" }[r.tipo];
        vigia.textContent = `Política de segurança: ${rotulo}.`;
        vigia.className = "or-vigia " + (r.tipo === "negar" ? "or-alerta" : "or-ativo");
        balao("Resposta: " + r.resp, "robo");
      }
      ocupado = false;
      ganhar("lab-or1");
    }
    el.querySelector("#or-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const i = el.querySelector("#or-input"); enviar(i.value); i.value = "";
    });
    el.querySelectorAll("[data-sug]").forEach((b) => b.addEventListener("click", () => enviar(b.dataset.sug)));
  };

  /* =====================================================================
     A LUZ DE GATOLÂNDIA: minijogo de bolso (devolver a luz ao mundo)
     ===================================================================== */
  D.gato = function (el) {
    el.innerHTML = `
      <div class="lb lb-gato">
        <p class="lb-nota">Leve o gato até as luzes. Cada uma devolve cor a um pedaço do mundo.
          <strong>Setas ou WASD</strong> no teclado, ou <strong>toque/clique</strong> para onde ele deve ir.</p>
        <canvas id="gt-tela" width="640" height="320" tabindex="0" aria-label="Minijogo: leve o gato até as luzes"></canvas>
        <p class="gt-placar" id="gt-placar" aria-live="polite">Luzes: 0 de 5</p>
      </div>`;
    const tela = el.querySelector("#gt-tela"), ctx = tela.getContext("2d");
    const W = 640, H = 320;

    // Cenário colorido desenhado uma vez numa tela de apoio.
    const cena = document.createElement("canvas"); cena.width = W; cena.height = H;
    const c2 = cena.getContext("2d");
    const ceu = c2.createLinearGradient(0, 0, 0, H);
    ceu.addColorStop(0, "#5ab8f0"); ceu.addColorStop(1, "#ffd9a0");
    c2.fillStyle = ceu; c2.fillRect(0, 0, W, H);
    c2.fillStyle = "#ffe066"; c2.beginPath(); c2.arc(540, 60, 30, 0, 7); c2.fill();
    [["#6cc070", 250, 520], ["#4fa85a", 270, 380], ["#3d8c4a", 300, 700]].forEach(([cor, y, larg], i) => {
      c2.fillStyle = cor; c2.beginPath(); c2.ellipse(i * 260 + 120, y + 60, larg / 2, 110, 0, 0, 7); c2.fill();
    });
    [[90, 205, "#e76f51"], [250, 215, "#f4a261"], [430, 200, "#e9c46a"], [560, 212, "#9b5de5"]].forEach(([x, y, cor]) => {
      c2.fillStyle = cor; c2.fillRect(x, y, 46, 38);
      c2.fillStyle = "#7a3b2e"; c2.beginPath(); c2.moveTo(x - 6, y); c2.lineTo(x + 23, y - 24); c2.lineTo(x + 52, y); c2.fill();
      c2.fillStyle = "#fff3b0"; c2.fillRect(x + 17, y + 14, 12, 12);
    });

    const ESCURO = "rgba(22, 24, 32, 0.86)";
    const luzes = [[120, 120], [300, 80], [470, 150], [580, 250], [210, 270]].map(([x, y]) => ({ x, y, pega: false }));
    const acesas = [];
    const gato = { x: 40, y: 260, alvo: null };
    const teclas = new Set();
    let pegas = 0, quadro = null, fim = false;

    // A escuridão fica numa camada própria. Furar com destination-out direto na tela
    // apagaria também o cenário embaixo (era o que acontecia na primeira versão).
    const sombra = document.createElement("canvas"); sombra.width = W; sombra.height = H;
    const s2 = sombra.getContext("2d");

    function desenhar(t) {
      s2.globalCompositeOperation = "source-over";
      s2.clearRect(0, 0, W, H);
      s2.fillStyle = ESCURO; s2.fillRect(0, 0, W, H);
      s2.globalCompositeOperation = "destination-out";
      acesas.forEach((a) => {
        a.r = Math.min(a.r + (menos ? 999 : 4 * dt), fim ? 900 : 120);
        const g = s2.createRadialGradient(a.x, a.y, a.r * 0.55, a.x, a.y, a.r);
        g.addColorStop(0, "rgba(0,0,0,1)"); g.addColorStop(1, "rgba(0,0,0,0)");
        s2.fillStyle = g; s2.beginPath(); s2.arc(a.x, a.y, a.r, 0, 7); s2.fill();
      });
      ctx.drawImage(cena, 0, 0);
      ctx.drawImage(sombra, 0, 0);
      luzes.forEach((l) => {
        if (l.pega) return;
        const pulso = menos ? 0 : Math.sin(t / 300 + l.x) * 3;
        const g = ctx.createRadialGradient(l.x, l.y, 2, l.x, l.y, 22 + pulso);
        g.addColorStop(0, "rgba(255,250,200,1)"); g.addColorStop(1, "rgba(255,220,90,0)");
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(l.x, l.y, 22 + pulso, 0, 7); ctx.fill();
      });
      ctx.font = "34px system-ui, 'Noto Color Emoji', sans-serif";
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText("🐈‍⬛", gato.x, gato.y);
      if (fim) {
        ctx.fillStyle = "rgba(255,255,255,.88)"; ctx.fillRect(120, 130, 400, 60);
        ctx.fillStyle = "#17191c"; ctx.font = "600 20px Georgia, serif";
        ctx.fillText("A luz voltou para Gatolândia! ✨", W / 2, 160);
      }
    }

    // Movimento pelo tempo decorrido, não por quadro: a 60 Hz ou a 144 Hz o gato anda
    // na mesma velocidade. O teto (3) evita um "pulo" depois de trocar de aba.
    let anterior = null, dt = 1;
    function passo(t) {
      dt = anterior === null ? 1 : Math.min(3, (t - anterior) / 16.67);
      anterior = t;
      const v = 3.2 * dt;
      let dx = 0, dy = 0;
      if (teclas.has("ArrowLeft") || teclas.has("a")) dx -= v;
      if (teclas.has("ArrowRight") || teclas.has("d")) dx += v;
      if (teclas.has("ArrowUp") || teclas.has("w")) dy -= v;
      if (teclas.has("ArrowDown") || teclas.has("s")) dy += v;
      if (!dx && !dy && gato.alvo) {
        const ax = gato.alvo.x - gato.x, ay = gato.alvo.y - gato.y, d = Math.hypot(ax, ay);
        if (d < v) gato.alvo = null; else { dx = (ax / d) * v; dy = (ay / d) * v; }
      }
      gato.x = Math.max(18, Math.min(W - 18, gato.x + dx));
      gato.y = Math.max(18, Math.min(H - 18, gato.y + dy));
      luzes.forEach((l) => {
        if (!l.pega && Math.hypot(l.x - gato.x, l.y - gato.y) < 28) {
          l.pega = true; pegas++; acesas.push({ x: l.x, y: l.y, r: 10 });
          el.querySelector("#gt-placar").textContent = `Luzes: ${pegas} de ${luzes.length}`;
          if (pegas === luzes.length) {
            fim = true;
            el.querySelector("#gt-placar").textContent = "Todas as luzes de volta. No jogo de verdade são 5 capítulos inteiros.";
            ganhar("lab-gato");
          }
        }
      });
      desenhar(t);
      quadro = requestAnimationFrame(passo);
    }

    const tecla = (e, sim) => {
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "w", "a", "s", "d"].includes(k)) {
        e.preventDefault(); if (sim) teclas.add(k); else teclas.delete(k);
      }
    };
    const baixo = (e) => tecla(e, true), cima = (e) => tecla(e, false);
    tela.addEventListener("keydown", baixo);
    tela.addEventListener("keyup", cima);
    tela.addEventListener("pointerdown", (e) => {
      const r = tela.getBoundingClientRect();
      gato.alvo = { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H };
      tela.focus();
    });
    quadro = requestAnimationFrame(passo);
    setTimeout(() => tela.focus(), 50);
    return () => cancelAnimationFrame(quadro);
  };

  /* =====================================================================
     88 IGUATU: abrir um chamado pelo mapa (simulação do fluxo)
     ===================================================================== */
  D.iguatu = function (el) {
    const CATS = [["buraco", "🕳️", "Buraco na via"], ["lixo", "🗑️", "Coleta de lixo"], ["luz", "💡", "Iluminação"]];
    let pino = null, categoria = null, protocolo = 1022;
    el.innerHTML = `
      <div class="lb lb-iguatu">
        <p class="lb-nota">1. Toque no mapa onde está o problema. 2. Escolha o tipo. 3. Envie.</p>
        <svg class="ig-mapa" viewBox="0 0 400 220" role="img" aria-label="Mapa ilustrativo de ruas. Clique para marcar o local.">
          <rect width="400" height="220" class="ig-fundo"></rect>
          ${[40, 110, 180].map((y) => `<rect x="0" y="${y}" width="400" height="16" class="ig-rua"></rect>`).join("")}
          ${[60, 170, 290].map((x) => `<rect x="${x}" y="0" width="16" height="220" class="ig-rua"></rect>`).join("")}
          <rect x="190" y="60" width="90" height="44" rx="6" class="ig-praca"></rect>
          <text x="235" y="87" class="ig-txt">Praça</text>
          <g id="ig-pino" class="ig-pino" hidden><text y="-4">📍</text></g>
        </svg>
        <div class="ig-cats" role="group" aria-label="Tipo do problema">
          ${CATS.map(([id, ic, nome]) => `<button type="button" class="or-chip" data-cat="${id}" aria-pressed="false">${ic} ${nome}</button>`).join("")}
        </div>
        <button type="button" class="botao botao-forte" id="ig-enviar" disabled>Enviar chamado</button>
        <ol class="ig-status" id="ig-status" aria-live="polite"></ol>
      </div>`;
    const svg = el.querySelector(".ig-mapa"), pinoEl = el.querySelector("#ig-pino"), enviar = el.querySelector("#ig-enviar");
    const pronto = () => { enviar.disabled = !(pino && categoria); };
    svg.addEventListener("click", (e) => {
      const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY;
      const q = p.matrixTransform(svg.getScreenCTM().inverse());
      pino = { x: Math.round(q.x), y: Math.round(q.y) };
      pinoEl.setAttribute("transform", `translate(${q.x} ${q.y})`); pinoEl.hidden = false; pronto();
    });
    el.querySelectorAll("[data-cat]").forEach((b) => b.addEventListener("click", () => {
      categoria = b.dataset.cat;
      el.querySelectorAll("[data-cat]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      pronto();
    }));
    enviar.addEventListener("click", async () => {
      enviar.disabled = true;
      const nome = CATS.find((c) => c[0] === categoria)[2];
      const st = el.querySelector("#ig-status");
      protocolo++;
      const etapas = [`Chamado enviado: ${nome}, com a localização marcada.`,
        `Protocolo IGU-2026-${String(protocolo).padStart(6, "0")} confirmado. Guarde este número.`,
        "Status: recebido pela equipe responsável.", "Status: encaminhado para atendimento."];
      st.innerHTML = "";
      for (const t of etapas) { const li = document.createElement("li"); li.textContent = t; st.appendChild(li); await espera(650); }
      if (!el.contains(st)) return; // a caixa fechou
      ganhar("lab-iguatu");
      enviar.disabled = false;
    });
  };

  /* =====================================================================
     TRIAGEM DE VAGAS: n8n + modelo local de 3B (regras no código)
     ===================================================================== */
  D.n8n = function (el) {
    const VAGAS = [
      { t: "Analista de Automação Júnior", req: "Python, n8n, APIs", regra: null, falta: [], nota: 8, motivo: "Pede automação e integração de APIs, que é o foco do currículo." },
      { t: "Desenvolvedor Full Stack Pleno", req: "React, Node, 3 anos", regra: "nível pleno ou sênior", falta: [], nota: null },
      { t: "Assistente de Dados", req: "Excel, SQL, Power BI", regra: null, falta: ["SQL avançado"], nota: 6, motivo: "Boa parte bate com logística e Excel. SQL avançado é lacuna." },
      { t: "Suporte de TI com inglês fluente", req: "inglês fluente", regra: "inglês fluente obrigatório", falta: [], nota: null },
    ];
    el.innerHTML = `
      <div class="lb lb-n8n">
        <ol class="n8-fluxo" aria-label="Etapas do fluxo">
          <li data-et="1">📥 Lê os links</li><li data-et="2">🌐 Baixa cada vaga</li><li data-et="3">📏 Regras no código</li>
          <li data-et="4">🧠 Modelo dá nota</li><li data-et="5">📊 Relatório</li>
        </ol>
        <button type="button" class="botao botao-forte" id="n8-rodar">▶ Rodar o fluxo</button>
        <div class="n8-tabela" id="n8-tab" aria-live="polite"></div>
        <p class="lb-nota">As regras fixas e a lista de tecnologias ficam no código. Quando estavam no prompt, o modelo
          de 3B copiava as lacunas como se fossem requisitos da vaga. O modelo só dá a nota, e quem decide sou eu.
          Nenhuma candidatura é enviada sozinha.</p>
      </div>`;
    const etapa = (n) => el.querySelectorAll("[data-et]").forEach((li) => li.classList.toggle("n8-ativa", Number(li.dataset.et) <= n));
    el.querySelector("#n8-rodar").addEventListener("click", async (e) => {
      const b = e.currentTarget; b.disabled = true;
      const tab = el.querySelector("#n8-tab"); tab.innerHTML = "";
      for (let i = 1; i <= 5; i++) {
        etapa(i);
        if (i === 3) {
          tab.innerHTML = VAGAS.map((v) => `<div class="n8-linha ${v.regra ? "n8-fora" : ""}"><strong>${esc(v.t)}</strong>
            <span>${v.regra ? "❌ descartada pela regra: " + esc(v.regra) : "✅ passou nas regras"}</span></div>`).join("");
        }
        if (i === 4 || i === 5) {
          tab.innerHTML = VAGAS.filter((v) => !v.regra).map((v) => `<div class="n8-linha"><strong>${esc(v.t)}</strong>
            <span class="n8-nota">${i === 4 ? "nota…" : v.nota + "/10"}</span>
            ${i === 5 ? `<small>${esc(v.motivo)}${v.falta.length ? " Lacuna marcada pelo código: " + esc(v.falta.join(", ")) + "." : ""}</small>` : ""}</div>`).join("")
            + (i === 5 ? `<p class="lb-nota">2 descartadas pelas regras, 2 avaliadas pelo modelo. No teste real foram 4 vagas, cerca de 2 min cada.</p>` : "");
        }
        await espera(800);
        if (!el.contains(tab)) return; // a caixa fechou no meio do fluxo
      }
      b.disabled = false;
      ganhar("lab-n8n");
    });
  };

  /* =====================================================================
     iRUN: qual corrida rendeu mais? (fórmulas de src/lib/calc.ts)
     ===================================================================== */
  D.irun = function (el) {
    const CORRIDAS = [
      { app: "Uber", valor: 28.5, km: 12.4, min: 35, recibo: "Uber\nVocê recebeu R$ 28,50\nDistância: 12,4 km\nDuração: 35 min" },
      { app: "99", valor: 18, km: 8, min: 22, recibo: "99\nTotal da corrida R$ 18,00\n8 km\n22 min" },
      { app: "InDriver", valor: 42, km: 20.5, min: 70, recibo: "InDriver\nValor acordado R$ 42,00\n20,5 km\n1 h 10 min" },
    ];
    // As mesmas contas do app: ganho por km, por hora, combustível e lucro líquido.
    const porKm = (c) => c.valor / c.km;
    const porHora = (c) => c.valor / (c.min / 60);
    const combustivel = (c, p) => (c.km / p.consumo) * p.preco;
    const brl = (v) => "R$ " + num(v, 2);

    el.innerHTML = `
      <div class="lb lb-irun">
        <div class="ir-perfil">
          <label class="lb-rotulo">Consumo do carro <span><input type="number" id="ir-consumo" value="11" min="1" step="0.5"> km/L</span></label>
          <label class="lb-rotulo">Gasolina <span>R$ <input type="number" id="ir-preco" value="6.19" min="0" step="0.01"> /L</span></label>
        </div>
        <p class="lb-nota"><strong>Palpite:</strong> qual destas três corridas rendeu mais? Toque num recibo.</p>
        <div class="ir-recibos">${CORRIDAS.map((c, i) =>
          `<button type="button" class="ir-recibo" data-i="${i}"><pre>${esc(c.recibo)}</pre></button>`).join("")}</div>
        <div id="ir-resultado" aria-live="polite"></div>
        <details class="ir-colar">
          <summary>Colar um recibo de verdade</summary>
          <p class="lb-nota">O app lê o texto do recibo e tira o app, o valor, os km e os minutos.</p>
          <textarea id="ir-texto" rows="4" aria-label="Texto do recibo">99
Total da corrida R$ 23,40
9,8 km
26 min</textarea>
          <button type="button" class="botao" id="ir-ler">Ler o recibo</button>
          <p class="lb-nota" id="ir-lido" aria-live="polite"></p>
        </details>
      </div>`;

    const perfil = () => ({ consumo: Number(el.querySelector("#ir-consumo").value) || 11,
                            preco: Number(el.querySelector("#ir-preco").value) || 6.19 });
    let palpite = null;

    function mostrar() {
      if (palpite === null) return;
      const p = perfil();
      const linhas = CORRIDAS.map((c) => ({ c, km: porKm(c), h: porHora(c), comb: combustivel(c, p), lucro: c.valor - combustivel(c, p) }));
      const melhor = linhas.reduce((a, b) => (b.km > a.km ? b : a));
      const maisLucro = linhas.reduce((a, b) => (b.lucro > a.lucro ? b : a));
      const maisHora = linhas.reduce((a, b) => (b.h > a.h ? b : a));
      const acertou = CORRIDAS[palpite] === melhor.c;
      el.querySelector("#ir-resultado").innerHTML = `
        <table class="lb-tabela">
          <thead><tr><th>App</th><th>R$/km</th><th>R$/h</th><th>Combustível</th><th>Lucro</th></tr></thead>
          <tbody>${linhas.map((l) => `<tr class="${l === melhor ? "lb-destaque" : ""}">
            <td>${l === melhor ? "👑 " : ""}${esc(l.c.app)}</td><td>${brl(l.km)}</td><td>${brl(l.h)}</td>
            <td>${brl(l.comb)}</td><td>${brl(l.lucro)}</td></tr>`).join("")}</tbody>
        </table>
        <p class="lb-nota">${acertou ? "✅ Acertou!" : "Quase."} Pelo critério do iRun, o melhor app é o de maior <strong>R$/km</strong>:
          ${esc(melhor.c.app)}. Repare que ${esc(maisLucro.c.app)} deu o maior lucro em reais e ${esc(maisHora.c.app)} o melhor R$/h.
          Por isso o app mostra as três métricas lado a lado. Mude o consumo ou o preço da gasolina e veja o lucro mudar.</p>`;
      ganhar("lab-irun");
    }

    el.querySelectorAll(".ir-recibo").forEach((b) => b.addEventListener("click", () => {
      palpite = Number(b.dataset.i);
      el.querySelectorAll(".ir-recibo").forEach((x) => x.classList.toggle("ir-escolhido", x === b));
      mostrar();
    }));
    el.querySelectorAll("#ir-consumo, #ir-preco").forEach((i) => i.addEventListener("input", mostrar));

    // Leitura do recibo colado: app, valor (prioriza "total", "recebeu", "ganhos"), km e minutos.
    el.querySelector("#ir-ler").addEventListener("click", () => {
      const t = el.querySelector("#ir-texto").value;
      const app = (t.match(/\b(uber|99|indriver)\b/i) || [])[1];
      const linhaValor = t.split("\n").find((l) => /total|recebeu|valor|ganhos/i.test(l) && /R\$/.test(l));
      const valores = (linhaValor || t).match(/R\$\s*([\d.]*\d,\d{2}|\d+)/g) || [];
      const valor = Math.max(0, ...valores.map((v) => Number(v.replace(/R\$\s*/, "").replace(/\./g, "").replace(",", "."))));
      const km = Number(((t.match(/([\d.,]+)\s*km/i) || [])[1] || "").replace(",", "."));
      const hm = t.match(/(\d+)\s*h\s*(\d+)\s*min/i), m = t.match(/(\d+)\s*min/i);
      const min = hm ? Number(hm[1]) * 60 + Number(hm[2]) : m ? Number(m[1]) : 0;
      const saida = el.querySelector("#ir-lido");
      if (!app || !valor || !km || !min) { saida.textContent = "Não consegui ler tudo. Confira se o recibo tem o app, o valor em R$, os km e os minutos."; return; }
      const c = { valor, km, min };
      saida.textContent = `${app}: ${brl(valor)}, ${num(km, 1)} km, ${min} min. Rendeu ${brl(porKm(c))}/km e ${brl(porHora(c))}/h.`;
      ganhar("lab-irun");
    });
  };

  /* =====================================================================
     NA PONTA: importação do banco e o "Técnico" aprendendo uma regra
     ===================================================================== */
  D.naponta = function (el) {
    // Rótulo que o banco manda pelo Open Finance → categoria e subcategoria (mapa real do projeto).
    const MAPA = {
      "Supermercado": ["🍽️ Alimentação", "Supermercado"],
      "Delivery de comida": ["🍽️ Alimentação", "Delivery"],
      "Eletricidade": ["💡 Contas", "Luz"],
      "Streaming": ["🎮 Lazer", "Streaming"],
      "Táxi e transporte privado urbano": ["🚗 Transporte", "Uber/Táxi"],
      "Farmácia": ["💊 Saúde", "Farmácia"],
    };
    const CATEGORIAS = ["🏠 Moradia", "🍽️ Alimentação", "🚗 Transporte", "💊 Saúde", "📚 Educação", "👕 Vestuário",
      "🎮 Lazer", "💡 Contas", "🐕 Pets", "💇 Pessoal", "📦 Compras", "💳 Financeiro", "📌 Outros"];
    const ORIGINAIS = [
      { desc: "MERCADO BOA COMPRA", rotulo: "Supermercado", valor: 312.4 },
      { desc: "APP DE ENTREGA *PEDIDO", rotulo: "Delivery de comida", valor: 58.9 },
      { desc: "CIA DE ENERGIA", rotulo: "Eletricidade", valor: 187.35 },
      { desc: "ASSINATURA DE VIDEO", rotulo: "Streaming", valor: 44.9 },
      { desc: "CORRIDA POR APLICATIVO", rotulo: "Táxi e transporte privado urbano", valor: 23.5 },
      { desc: "DROGARIA CENTRAL", rotulo: "Farmácia", valor: 36.8 },
      { desc: "ACADEMIA FORCA TOTAL", rotulo: null, valor: 109.9 },
    ];
    let trans = [];
    const regras = [];
    const sem = (s) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^\w\s/]/g, "").trim();

    el.innerHTML = `
      <div class="lb lb-naponta">
        <button type="button" class="botao botao-forte" id="np-importar">🏦 Importar do banco (Open Finance)</button>
        <ul class="np-lista" id="np-lista" aria-live="polite"></ul>
        <form class="np-tecnico" id="np-form" hidden>
          <label for="np-regra"><strong>🧑‍🔧 Técnico:</strong> ensine uma regra com suas palavras</label>
          <div class="np-linha">
            <input id="np-regra" value='tudo com "academia" vai para Saúde > Academia' autocomplete="off">
            <button type="submit" class="botao">Ensinar</button>
          </div>
          <p class="lb-nota" id="np-resp" aria-live="polite">No app de verdade, a IA transforma a frase em regra, que também pode reclassificar os lançamentos antigos.</p>
        </form>
        <div class="np-grafico" id="np-grafico"></div>
      </div>`;

    function categorizar(t) {
      const r = regras.find((x) => sem(t.desc).includes(x.trecho));
      if (r) return [r.cat, r.sub, "regra do Técnico"];
      if (t.rotulo && MAPA[t.rotulo]) return [...MAPA[t.rotulo], "rótulo do banco"];
      return ["📌 Outros", "Outros", "sem rótulo"];
    }
    function pintar() {
      el.querySelector("#np-lista").innerHTML = trans.map((t) => {
        const [cat, sub, por] = categorizar(t);
        return `<li><span>${esc(t.desc)}</span><span class="np-cat">${esc(cat)} › ${esc(sub)}<small>${esc(por)}</small></span><span class="np-valor">${"R$ " + num(t.valor, 2)}</span></li>`;
      }).join("");
      const totais = {};
      trans.forEach((t) => { const c = categorizar(t)[0]; totais[c] = (totais[c] || 0) + t.valor; });
      const max = Math.max(1, ...Object.values(totais));
      el.querySelector("#np-grafico").innerHTML = Object.entries(totais).sort((a, b) => b[1] - a[1]).map(([c, v]) =>
        `<div class="np-barra"><span>${esc(c)}</span><i style="width:${(v / max) * 100}%"></i><b>${"R$ " + num(v, 2)}</b></div>`).join("");
    }

    el.querySelector("#np-importar").addEventListener("click", async (e) => {
      e.currentTarget.disabled = true;
      trans = [];
      for (const t of ORIGINAIS) {
        if (!el.querySelector("#np-lista")) return; // a caixa fechou no meio da importação
        trans.push(t); pintar(); await espera(220);
      }
      if (!el.querySelector("#np-form")) return;
      el.querySelector("#np-form").hidden = false;
    });
    el.querySelector("#np-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const frase = el.querySelector("#np-regra").value;
      const m = frase.match(/["“]?([^"”]+?)["”]?\s+vai para\s+(.+?)\s*>\s*(.+)$/i);
      const resp = el.querySelector("#np-resp");
      const cat = m && CATEGORIAS.find((c) => sem(c).includes(sem(m[2])));
      if (!m || !cat) { resp.textContent = 'Não entendi. Tente assim: tudo com "palavra" vai para Categoria > Subcategoria.'; return; }
      const trecho = sem(m[1].replace(/^tudo com\s+/i, "").replace(/["“”]/g, ""));
      const antes = trans.filter((t) => categorizar(t)[0] !== cat && sem(t.desc).includes(trecho)).length;
      regras.push({ trecho, cat, sub: m[3].trim() });
      pintar();
      resp.textContent = `Regra guardada. ${antes} ${antes === 1 ? "lançamento antigo foi reclassificado" : "lançamentos antigos foram reclassificados"}.`;
      ganhar("lab-naponta");
    });
  };

  /* =====================================================================
     ESTUDO DAS ESCRITURAS: quiz com correção (formato real do app)
     ===================================================================== */
  D.escrituras = function (el) {
    // As perguntas 1, 2 e 3 são exemplos que estão no próprio prompt do app.
    const PERGUNTAS = [
      { p: "Quem escreveu o Livro de Mórmon?", certo: /profeta|m[oó]rmon|n[eé]fi|mor[oô]ni/i, parcial: /joseph|smith/i, pct: 50,
        ok: "Profetas antigos do continente americano escreveram os registros, e o profeta Mórmon os reuniu. Joseph Smith fez a tradução.",
        meio: "Joseph Smith traduziu o livro. Quem escreveu foram profetas antigos, e Mórmon reuniu os registros." },
      { p: "Quantos artigos de fé existem?", certo: /\b13\b|treze/i, parcial: /\b1[0-9]\b|doze|catorze|quatorze/i, pct: 30,
        ok: "São 13 artigos de fé.", meio: "Chegou perto, mas são 13." },
      { p: "O que fazemos no templo?", certo: /ordenan|conv[eê]nio|selament|batism|investidura/i, parcial: /ora|adora|aprend|paz|deus/i, pct: 60,
        ok: "No templo fazemos ordenanças sagradas, como batismos pelos antepassados, investiduras e selamentos, e fazemos convênios com Deus.",
        meio: "No templo também se ora e se aprende. O centro são as ordenanças sagradas e os convênios com Deus." },
      { p: "O que é a oração?", certo: /(fala|convers|comunic)\w*.{0,30}(deus|pai)|(deus|pai).{0,30}(fala|convers)/i, parcial: /reza|ped|agradec/i, pct: 60,
        ok: "Oração é conversar com o Pai Celestial, em nome de Jesus Cristo, para agradecer e pedir.",
        meio: "Agradecer e pedir fazem parte. A oração é uma conversa com o Pai Celestial, em nome de Jesus Cristo." },
    ];
    let i = 0, acertos = 0, feitas = 0;
    el.innerHTML = `
      <div class="lb lb-escrituras">
        <p class="es-placar" id="es-placar">Perguntas: 0 | Acertos: 0</p>
        <p class="es-pergunta" id="es-pergunta"></p>
        <form id="es-form" class="np-linha">
          <input id="es-resposta" placeholder="Sua resposta" autocomplete="off" aria-label="Sua resposta">
          <button type="submit" class="botao botao-forte">Responder</button>
        </form>
        <div class="es-veredito" id="es-veredito" aria-live="polite"></div>
        <p class="es-provedor" id="es-provedor"></p>
        <div class="ct-botoes"><button type="button" class="botao" id="es-proxima">Próxima pergunta</button>
          <button type="button" class="botao" id="es-zerar">Nova rodada</button></div>
      </div>`;
    const $ = (s) => el.querySelector(s);
    function mostrar() {
      $("#es-pergunta").textContent = PERGUNTAS[i].p;
      $("#es-veredito").innerHTML = ""; $("#es-resposta").value = "";
      $("#es-placar").textContent = `Perguntas: ${feitas} | Acertos: ${acertos}`;
    }
    $("#es-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const r = $("#es-resposta").value.trim(), q = PERGUNTAS[i];
      if (!r) return;
      $("#es-veredito").textContent = "A IA está avaliando…";
      feitas++;
      // O app real tem reserva de provedor: se o Gemini falhar, a Groq assume sem o usuário perceber.
      $("#es-provedor").textContent = feitas === 3 ? "Gemini sem cota agora. A correção passou para a Groq." : "Corrigido pelo Gemini.";
      await espera(700);
      if (!$("#es-veredito")) return; // a caixa fechou antes da correção
      let html;
      if (q.certo.test(r)) { acertos++; html = `<strong>✅ Correto!</strong> ${esc(q.ok)}`; }
      else if (q.parcial && q.parcial.test(r)) { html = `<strong>🟡 Parcialmente correto (${q.pct}%)</strong> ${esc(q.meio)}`; }
      else { html = `<strong>❌ Incorreto</strong> ${esc(q.ok)}`; }
      $("#es-veredito").innerHTML = html;
      $("#es-placar").textContent = `Perguntas: ${feitas} | Acertos: ${acertos}`;
      ganhar("lab-escrituras");
    });
    $("#es-proxima").addEventListener("click", () => { i = (i + 1) % PERGUNTAS.length; mostrar(); $("#es-resposta").focus(); });
    $("#es-zerar").addEventListener("click", () => { i = 0; acertos = 0; feitas = 0; $("#es-provedor").textContent = ""; mostrar(); });
    mostrar();
  };
})();
