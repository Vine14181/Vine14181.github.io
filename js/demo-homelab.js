/* =========================================================================
   Demo do Homelab: um simulador da rede de casa.

   Reproduz no navegador quatro situações reais do projeto:
   1. o app "Arquivos" achando o servidor sozinho, em casa ou pela VPN
      (os limites de 1,5 s e 2,5 s são os mesmos do código do app);
   2. o apagão, com a reconstrução do servidor que roda inteiro na RAM;
   3. um aparelho estranho no Wi-Fi tentando entrar onde não deve;
   4. a IA local rodando no celular, com um modelo de cada vez.

   Nenhum endereço, conta ou porta de verdade aparece aqui. Os números do
   painel são os medidos no servidor; as respostas da IA são exemplos.
   ========================================================================= */
(function () {
  "use strict";

  const menos = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const espera = (ms) => new Promise((r) => setTimeout(r, ms));
  const ganhar = (id) => { if (window.Conquistas) window.Conquistas.ganhar(id); };
  const SVGNS = "http://www.w3.org/2000/svg";

  /* Desenho em coordenadas de um viewBox 640 x 360. A casa ocupa a esquerda;
     a nuvem do Tailscale e o celular "na rua" ficam do lado de fora. */
  const NOS = {
    servidor: { x: 105, y: 100, icone: "🖥️", nome: "Servidor", sub: "Linux na RAM" },
    hd:       { x: 105, y: 215, icone: "💽", nome: "HD 1 TB", sub: "dados" },
    roteador: { x: 250, y: 170, icone: "📶", nome: "Roteador", sub: "Wi-Fi" },
    redmi:    { x: 380, y: 90,  icone: "🤖", nome: "Redmi", sub: "IA local" },
    notebook: { x: 380, y: 250, icone: "💻", nome: "Notebook", sub: "Cockpit" },
    celular:  { x: 250, y: 300, icone: "📱", nome: "Celular", sub: "app Arquivos" },
    vpn:      { x: 565, y: 105, icone: "☁️", nome: "Tailscale", sub: "VPN" },
    intruso:  { x: 120, y: 305, icone: "🕵️", nome: "Intruso", sub: "no Wi-Fi" },
  };
  const CASA_CEL = { x: 250, y: 300 };
  const RUA_CEL = { x: 565, y: 285 };

  const LIGACOES = [
    ["hd", "servidor", "fio"],
    ["servidor", "roteador", "fio"],
    ["redmi", "roteador", "wifi"],
    ["notebook", "roteador", "wifi"],
    ["celular", "roteador", "wifi"],
    ["roteador", "vpn", "internet"],
    ["vpn", "servidor", "tunel"],
    ["celular", "vpn", "movel"],
    ["intruso", "roteador", "wifi"],
  ];

  let raiz = null, svg = null, logLista = null, inicio = 0, ocupado = false;
  let celularFora = false, iaModelo = "caprichado", relogio = null;

  /* ── montagem ─────────────────────────────────────────────────────── */
  function montar() {
    raiz = document.getElementById("hl-raiz");
    if (!raiz) return;

    raiz.innerHTML = `
      <div class="hl-medidores" aria-label="Painel do Cockpit (simulado)">
        <div class="hl-medidor" data-med="servidor"><span>RAM em uso no servidor</span><strong id="hl-ram">415 MB de 7,9 GB</strong></div>
        <div class="hl-medidor" data-med="hd"><span>HD de 1 TB</span><strong>436 GB livres</strong></div>
        <div class="hl-medidor" data-med="redmi"><span>Redmi</span><strong id="hl-redmi">na tomada, ligado</strong></div>
        <div class="hl-medidor" data-med="ia"><span>IA ativa no celular</span><strong id="hl-ia">Caprichado (3B)</strong></div>
      </div>
      <div class="hl-grade">
        <div class="hl-mapa-caixa"></div>
        <div class="hl-lado">
          <p class="hl-instrucao">Escolha uma situação:</p>
          <div class="hl-acoes">
            <button type="button" class="hl-acao" data-cena="casa"><span aria-hidden="true">🏠</span>Abrir o app em casa</button>
            <button type="button" class="hl-acao" data-cena="rua"><span aria-hidden="true">🚌</span>Abrir o app fora de casa</button>
            <button type="button" class="hl-acao" data-cena="apagao"><span aria-hidden="true">⚡</span>Simular um apagão</button>
            <button type="button" class="hl-acao" data-cena="intruso"><span aria-hidden="true">🕵️</span>Tentar invadir pelo Wi-Fi</button>
            <button type="button" class="hl-acao" data-cena="ia"><span aria-hidden="true">🧠</span>Perguntar à IA do celular</button>
          </div>
          <fieldset class="hl-modelos">
            <legend>Modelo da IA</legend>
            <label><input type="radio" name="hl-modelo" value="rapido"> Rápido (1.5B)</label>
            <label><input type="radio" name="hl-modelo" value="caprichado" checked> Caprichado (3B)</label>
          </fieldset>
          <ol class="hl-log" id="hl-log" aria-live="polite" aria-label="Registro do que está acontecendo"></ol>
        </div>
      </div>`;

    raiz.querySelector(".hl-mapa-caixa").appendChild(desenhar());
    logLista = raiz.querySelector("#hl-log");
    escrever("Rede de casa no ar. Servidor, Redmi e notebook conectados.", "ok", true);

    raiz.querySelectorAll("[data-cena]").forEach((b) =>
      b.addEventListener("click", () => rodar(b.dataset.cena)));
    raiz.querySelectorAll('input[name="hl-modelo"]').forEach((r) =>
      r.addEventListener("change", () => {
        iaModelo = r.value;
        document.getElementById("hl-ia").textContent = iaModelo === "rapido" ? "Rápido (1.5B)" : "Caprichado (3B)";
      }));

    // A RAM oscila um pouco, como no painel de verdade. Só enquanto a demo aparece.
    if (!menos) {
      const ram = document.getElementById("hl-ram");
      relogio = setInterval(() => {
        if (document.hidden || !ram.isConnected || raiz.dataset.apagado === "1") return;
        const mb = 405 + Math.round(Math.random() * 24);
        ram.textContent = `${mb} MB de 7,9 GB`;
      }, 3000);
    }
  }

  function desenhar() {
    const s = document.createElementNS(SVGNS, "svg");
    s.setAttribute("viewBox", "0 0 640 360");
    s.setAttribute("class", "hl-mapa");
    s.setAttribute("role", "img");
    s.setAttribute("aria-label", "Mapa da rede: servidor, HD, roteador, Redmi, notebook e celular dentro de casa; a VPN Tailscale do lado de fora.");

    s.innerHTML = `
      <rect class="hl-casa" x="18" y="22" width="440" height="322" rx="22"></rect>
      <text class="hl-casa-rotulo" x="36" y="48">Casa</text>
      <text class="hl-casa-rotulo" x="520" y="48">Rua e internet</text>
      ${LIGACOES.map(([a, b, tipo]) => {
        const p = NOS[a], q = NOS[b];
        return `<line class="hl-lig hl-${tipo}" data-lig="${a}-${b}" x1="${p.x}" y1="${p.y}" x2="${q.x}" y2="${q.y}"></line>`;
      }).join("")}
      ${Object.entries(NOS).map(([id, n]) => `
        <g class="hl-no" data-no="${id}" transform="translate(${n.x} ${n.y})">
          <circle r="27"></circle>
          <text class="hl-icone" y="7">${n.icone}</text>
          <text class="hl-nome" y="46">${n.nome}</text>
          <text class="hl-sub" y="60">${n.sub}</text>
        </g>`).join("")}
      <circle class="hl-pacote" r="7" cx="-50" cy="-50"></circle>`;

    svg = s;
    mostrarLigacao("celular-vpn", false);
    mostrarLigacao("vpn-servidor", false);
    mostrarLigacao("intruso-roteador", false);
    no("intruso").classList.add("hl-escondido");
    return s;
  }

  /* ── utilidades do desenho ────────────────────────────────────────── */
  const no = (id) => svg.querySelector(`[data-no="${id}"]`);
  const lig = (par) => svg.querySelector(`[data-lig="${par}"]`);
  function mostrarLigacao(par, sim) { const l = lig(par); if (l) l.classList.toggle("hl-escondido", !sim); }
  function estado(id, classe) {
    const g = no(id);
    g.classList.remove("hl-desligado", "hl-alerta", "hl-ok");
    if (classe) g.classList.add(classe);
  }
  function posicao(id) {
    const t = no(id).getAttribute("transform").match(/translate\(([-\d.]+) ([-\d.]+)\)/);
    return { x: Number(t[1]), y: Number(t[2]) };
  }

  async function mover(id, destino, ms = 700) {
    const g = no(id), de = posicao(id);
    const ligacoes = id === "celular" ? ["celular-roteador", "celular-vpn"] : [];
    const passo = (k) => {
      const x = de.x + (destino.x - de.x) * k, y = de.y + (destino.y - de.y) * k;
      g.setAttribute("transform", `translate(${x} ${y})`);
      ligacoes.forEach((par) => { const l = lig(par); if (l) { l.setAttribute("x1", x); l.setAttribute("y1", y); } });
    };
    if (menos) { passo(1); return; }
    const t0 = performance.now();
    await new Promise((fim) => {
      function quadro(agora) {
        const p = Math.min(1, (agora - t0) / ms);
        passo(1 - Math.pow(1 - p, 3));
        if (p < 1) requestAnimationFrame(quadro); else fim();
      }
      requestAnimationFrame(quadro);
    });
  }

  /* Um "pacote" que percorre uma rota de aparelhos. Se bloqueado, volta. */
  async function pacote(rota, { bloqueado = false, cor = "" } = {}) {
    const bola = svg.querySelector(".hl-pacote");
    bola.setAttribute("class", "hl-pacote" + (cor ? " hl-pacote-" + cor : ""));
    const pontos = rota.map(posicao);
    if (bloqueado) pontos.splice(pontos.length - 1, 1, meio(pontos[pontos.length - 2], pontos[pontos.length - 1]));
    if (menos) { esconderPacote(); return; }
    for (let i = 0; i < pontos.length - 1; i++) {
      await trecho(bola, pontos[i], pontos[i + 1], 380);
    }
    if (bloqueado) {
      bola.classList.add("hl-pacote-barrado");
      await trecho(bola, pontos[pontos.length - 1], pontos[pontos.length - 2], 300);
    }
    esconderPacote();
  }
  const meio = (a, b) => ({ x: a.x + (b.x - a.x) * 0.62, y: a.y + (b.y - a.y) * 0.62 });
  function esconderPacote() { const b = svg.querySelector(".hl-pacote"); b.setAttribute("cx", -50); b.setAttribute("cy", -50); }
  function trecho(bola, a, b, ms) {
    const t0 = performance.now();
    return new Promise((fim) => {
      function quadro(agora) {
        const p = Math.min(1, (agora - t0) / ms);
        bola.setAttribute("cx", a.x + (b.x - a.x) * p);
        bola.setAttribute("cy", a.y + (b.y - a.y) * p);
        if (p < 1) requestAnimationFrame(quadro); else fim();
      }
      requestAnimationFrame(quadro);
    });
  }

  /* ── registro ─────────────────────────────────────────────────────── */
  function escrever(texto, tipo = "info", semTempo = false) {
    const li = document.createElement("li");
    li.className = "hl-linha hl-" + tipo;
    const s = ((performance.now() - inicio) / 1000).toFixed(1).replace(".", ",");
    li.innerHTML = `<span class="hl-tempo">${semTempo ? "" : "+" + s + " s"}</span><span></span>`;
    li.lastChild.textContent = texto;
    logLista.appendChild(li);
    while (logLista.children.length > 40) logLista.firstChild.remove();
    logLista.scrollTop = logLista.scrollHeight;
  }

  async function contador(id, limiteMs) {
    // Mostra o tempo correndo dentro do círculo do aparelho, como o app espera de verdade.
    const g = no(id), t = document.createElementNS(SVGNS, "text");
    t.setAttribute("class", "hl-contador"); t.setAttribute("y", "-36");
    g.appendChild(t);
    const t0 = performance.now();
    await new Promise((fim) => {
      (function passo() {
        const s = Math.min(limiteMs, performance.now() - t0);
        t.textContent = (s / 1000).toFixed(1).replace(".", ",") + " s";
        if (s < limiteMs) setTimeout(passo, 50); else fim();
      })();
    });
    await espera(250);
    t.remove();
  }

  /* ── cenas ────────────────────────────────────────────────────────── */
  async function rodar(cena) {
    if (ocupado) return;
    ocupado = true;
    raiz.querySelectorAll("[data-cena]").forEach((b) => { b.disabled = true; });
    raiz.setAttribute("aria-busy", "true");
    logLista.innerHTML = "";
    inicio = performance.now();
    try {
      if (cena === "casa") await cenaCasa();
      else if (cena === "rua") await cenaRua();
      else if (cena === "apagao") await cenaApagao();
      else if (cena === "intruso") await cenaIntruso();
      else if (cena === "ia") await cenaIA();
    } finally {
      ocupado = false;
      raiz.querySelectorAll("[data-cena]").forEach((b) => { b.disabled = false; });
      raiz.removeAttribute("aria-busy");
    }
  }

  async function voltarParaCasa() {
    if (!celularFora) return;
    escrever("Você voltou para casa.");
    mostrarLigacao("celular-vpn", false);
    mostrarLigacao("vpn-servidor", false);
    await mover("celular", CASA_CEL);
    mostrarLigacao("celular-roteador", true);
    celularFora = false;
  }

  async function cenaCasa() {
    await voltarParaCasa();
    escrever("Você toca no app Arquivos. Primeira tentativa: a rede de casa, com limite de 1,5 s.");
    await Promise.all([pacote(["celular", "roteador", "servidor"]), espera(menos ? 0 : 300)]);
    estado("servidor", "hl-ok");
    escrever("O servidor respondeu na hora. O FileBrowser abriu na sua pasta.", "ok");
    escrever("Pela rede de casa a família usa sem VPN, cada um com sua conta.");
    await espera(900);
    estado("servidor", null);
    ganhar("homelab-casa");
  }

  async function cenaRua() {
    if (!celularFora) {
      escrever("Você saiu de casa e está no 4G.");
      mostrarLigacao("celular-roteador", false);
      await mover("celular", RUA_CEL, 900);
      mostrarLigacao("celular-vpn", true);
      celularFora = true;
    }
    escrever("Você toca no app. Primeira tentativa: a rede de casa, com limite de 1,5 s.");
    estado("celular", "hl-alerta");
    await contador("celular", 1500);
    escrever("Sem resposta em 1,5 s. O app entende que você não está em casa.", "aviso");
    estado("celular", null);
    escrever("Segunda tentativa: o mesmo servidor pelo Tailscale, com limite de 2,5 s.");
    mostrarLigacao("vpn-servidor", true);
    await pacote(["celular", "vpn", "servidor"], { cor: "vpn" });
    estado("servidor", "hl-ok");
    escrever("Conectou pelo túnel criptografado (WireGuard). Mesmo app, mesma pasta.", "ok");
    escrever("Ninguém digitou endereço nenhum. No pior caso, a tela de erro aparece em 4 s.");
    await espera(900);
    estado("servidor", null);
    ganhar("homelab-vpn");
  }

  async function cenaApagao() {
    const ligados = ["servidor", "hd", "roteador", "notebook"];
    raiz.dataset.apagado = "1";
    raiz.classList.add("hl-sem-luz");
    ligados.forEach((id) => estado(id, "hl-desligado"));
    document.getElementById("hl-ram").textContent = "desligado";
    escrever("Faltou luz. O servidor desligou e tudo que estava só na RAM se perdeu.", "erro");
    await espera(900);
    document.getElementById("hl-redmi").textContent = "na bateria, sem Wi-Fi";
    escrever("O Redmi continua ligado pela bateria, mas sem roteador ele fica sem rede.", "aviso");
    await espera(1300);
    raiz.classList.remove("hl-sem-luz");
    ["roteador", "notebook", "hd"].forEach((id) => estado(id, null));
    document.getElementById("hl-redmi").textContent = "na tomada, ligado";
    escrever("A luz voltou. O servidor liga pelo pendrive, que é somente leitura.");
    await espera(700);
    escrever("Roda o script de restauração que fica no HD:");
    const passos = [
      "Monta o HD pelo identificador. Se não montar, para em vez de servir uma pasta vazia.",
      "Restaura as contas do Samba que ficam salvas no HD.",
      "Sobe o Samba e o FileBrowser para a família.",
      "Sobe o Tailscale fixo na porta que o firewall libera.",
      "Aplica o firewall: toda entrada bloqueada por padrão.",
      "Sobe o painel, a tela remota e o terminal, só dentro da VPN.",
    ];
    for (const p of passos) { await espera(menos ? 0 : 620); escrever(p, "ok"); }
    estado("servidor", "hl-ok");
    delete raiz.dataset.apagado;
    document.getElementById("hl-ram").textContent = "415 MB de 7,9 GB";
    escrever("Servidor de volta, com os mesmos serviços. Nenhum arquivo da família se perdeu.", "ok");
    await espera(900);
    estado("servidor", null);
    ganhar("homelab-apagao");
  }

  async function cenaIntruso() {
    await voltarParaCasa();
    no("intruso").classList.remove("hl-escondido");
    mostrarLigacao("intruso-roteador", true);
    estado("intruso", "hl-alerta");
    escrever("Um aparelho desconhecido entrou no Wi-Fi da casa.", "aviso");
    await espera(500);
    escrever("Tentativa 1: abrir o terminal root do servidor.");
    await pacote(["intruso", "roteador", "servidor"], { bloqueado: true, cor: "perigo" });
    escrever("Inalcançável. O terminal só existe dentro da VPN, e o firewall descarta o resto.", "erro");
    escrever("Tentativa 2: gravar no compartilhamento de arquivos sem senha.");
    await pacote(["intruso", "roteador", "servidor"], { bloqueado: true, cor: "perigo" });
    escrever("Acesso negado. Sem conta, não entra.", "erro");
    escrever("Tentativa 3: mandar um comando para a API do celular.");
    await pacote(["intruso", "roteador", "redmi"], { bloqueado: true, cor: "perigo" });
    escrever("Erro 403. A API só aceita conversa do próprio celular e do notebook pela VPN.", "erro");
    escrever("As três tentativas foram bloqueadas. Antes das auditorias, as três funcionavam.", "ok");
    await espera(1100);
    estado("intruso", null);
    mostrarLigacao("intruso-roteador", false);
    no("intruso").classList.add("hl-escondido");
    ganhar("homelab-firewall");
  }

  const RESPOSTAS = {
    rapido: "Um NAS é um computador ligado à rede que guarda arquivos para todos os aparelhos da casa.",
    caprichado: "NAS é um servidor de arquivos na rede de casa: cada pessoa salva e abre os próprios arquivos nele, do computador ou do celular, como se fosse uma pasta compartilhada.",
  };

  async function cenaIA() {
    const rapido = iaModelo === "rapido";
    escrever(`Pergunta do notebook: "O que é um NAS?" Modelo escolhido: ${rapido ? "Rápido (1.5B)" : "Caprichado (3B)"}.`);
    await pacote(["notebook", "roteador", "redmi"], { cor: "vpn" });
    estado("redmi", "hl-alerta");
    escrever("O celular tira o outro modelo da memória e carrega este, porque os dois juntos não cabem na RAM.");
    const barra = document.createElement("li");
    barra.className = "hl-linha hl-carga";
    barra.innerHTML = `<span class="hl-tempo"></span><span class="hl-barra"><i></i></span>`;
    logLista.appendChild(barra);
    const i = barra.querySelector("i");
    const total = menos ? 0 : 2200;
    const t0 = performance.now();
    await new Promise((fim) => {
      (function passo() {
        const p = total ? Math.min(1, (performance.now() - t0) / total) : 1;
        i.style.width = (p * 100).toFixed(0) + "%";
        if (p < 1) requestAnimationFrame(passo); else fim();
      })();
    });
    escrever("Modelo carregado. No celular de verdade, essa carga leva uns 45 s.", "ok");
    await espera(menos ? 0 : 600);
    estado("redmi", "hl-ok");
    escrever(rapido ? "Resposta pronta em cerca de 14 s depois da carga." : "Resposta pronta em cerca de 54 s depois da carga.", "ok");
    const balao = document.createElement("li");
    balao.className = "hl-linha hl-resposta";
    balao.innerHTML = `<span class="hl-tempo">IA</span><span></span>`;
    balao.lastChild.textContent = RESPOSTAS[iaModelo] + " (resposta de exemplo)";
    logLista.appendChild(balao);
    logLista.scrollTop = logLista.scrollHeight;
    await espera(700);
    estado("redmi", null);
    ganhar("homelab-ia");
  }

  window.DemoHomelab = function iniciar() {
    if (!raiz) montar();
  };
  window.addEventListener("pagehide", () => { if (relogio) clearInterval(relogio); });
})();
