# vine14181.github.io

Meu site currículo, publicado em **<https://vine14181.github.io>**.

É uma página única em HTML, CSS e JavaScript escritos à mão, sem framework,
sem bundler e sem etapa de build. O que está neste repositório é exatamente o
que o navegador baixa. A página não faz nenhuma requisição a terceiros, com uma
exceção: o vídeo do YouTube na demonstração da Escola VLZ, que só carrega se o
visitante clicar para reproduzir.

## Por que sem framework

O projeto que eu mais quero mostrar tem o código fechado. Então esta página
também serve de amostra de código: quem quiser avaliar como eu escrevo abre o
`Ctrl+U` e lê tudo, sem transpilação no caminho.

A decisão mais importante foi **não carregar webfont de terceiros**. Uma folha
de estilo externa de fonte bloqueia a execução do JavaScript até resolver, e as
demonstrações interativas não rodariam num navegador sem rede ou atrás de um
proxy restritivo. A página inteira usa as fontes do sistema. A única exceção
são as fontes do app Na Ponta (Atkinson Hyperlegible, licença OFL), servidas
por este próprio site e usadas só dentro da réplica dele: o navegador só baixa
uma fonte quando algum texto usa ela, então elas não atrasam nada e não saem de
nenhum servidor de fora.

## O que a página mostra

- **Sobre e Trajetória.** Cinco anos em operações de logística e produção e a
  passagem para o desenvolvimento de software.
- **IA aplicada.** O que eu sei de RAG, harness de agentes, MCP, fine-tuning,
  LLM local, prompt e contexto, segurança em IA e uso de vários agentes, cada
  tema com o nível dito com honestidade (construí, uso ou estudei) e onde
  aconteceu. Embaixo, uma bancada com quatro experimentos:
  - **RAG ao vivo:** o currículo é cortado em trechos, a busca usa BM25 e a
    resposta é montada só com o que foi achado, citando a fonte. Quando não
    acha, diz que não sabe.
  - **O porteiro do harness:** o modelo pede uma ferramenta e a política
    decide entre permitir, perguntar e negar, com as categorias do Claude OR1.
  - **MCP passo a passo:** as mensagens JSON-RPC do protocolo, do `initialize`
    ao `tools/call`.
  - **LoRA na ponta do lápis:** quantos parâmetros o LoRA treina e se um
    modelo de 4B cabe numa placa de 6 GB.
- **Escola VLZ.** Plataforma de ensino em Next.js, com as 5 áreas reais de
  navegação reconstruídas.
- **Atento.** Copiloto de IA para TDAH, numa moldura de celular.
- **Homelab.** Simulador da rede de casa: o app que acha o servidor sozinho, o
  apagão com a reconstrução do servidor, um intruso barrado pelo firewall e a
  IA local no celular. Sem nenhum endereço real.
- **Laboratório.** Seis apps em abas, cada um refeito com o layout de verdade
  numa moldura de celular: Na Ponta, iRun, Treino, Cont, Claude OR1 e Estudo
  das Escrituras.
- **Ferramentas e Contato.**

Duas brincadeiras atravessam a página:

- **Conquistas.** Um troféu no canto conta quantas demonstrações o visitante
  explorou (são 22) e dá dicas das que faltam. O progresso fica só no
  navegador de quem visita.
- **Terminal.** O botão `>_` do topo abre um terminal com comandos como
  `ajuda`, `ia`, `projetos`, `abrir`, `contato` e `tema`. Tem alguns segredos.

## Fidelidade das réplicas

Cada app do Laboratório foi refeito a partir do código dele:

| App | De onde veio o visual e a lógica |
|---|---|
| Na Ponta | a interface do app Android é HTML, CSS e JS num WebView. Abri ela no navegador do PC com dados inventados para ver o layout final e repliquei a marcação do `ui.js`, o `app.css`, os gráficos do `charts.js` e as categorias do `data.js` |
| iRun | telas do React + Tailwind; `calc.ts` e `parseReceipt.ts` portados linha a linha |
| Treino | telas do React Native e o `analytics.ts` (estagnação nas 3 últimas execuções, semana ISO, sequência de semanas) |
| Cont | tema escuro do app e a regra de pontos do `pontuacao.ts` |
| Claude OR1 | mensagens do `mensagens.mjs` e as categorias da `politica.mjs` |
| Estudo das Escrituras | CSS e textos do `index.html` do app e o formato de correção do prompt |

Os dados são inventados. Nomes de pessoas, perfis e lugares reais foram
trocados por fictícios, e nenhuma réplica faz requisição de rede.

## Segurança

- **Política de segurança de conteúdo (CSP)** no `<head>`: só roda script deste
  site, nenhuma conexão com servidor de fora (`connect-src` cai no `'none'`) e
  a única moldura permitida é o player do YouTube sem cookies.
- Todo texto digitado pelo visitante entra na página por `textContent` ou
  passa por uma função de escape antes de virar HTML.
- Nenhum `eval`, nenhum script dentro do HTML e nenhuma chave de API: as
  "IAs" das demonstrações são simuladas.

## Estrutura

```
index.html            conteúdo e marcação semântica
css/style.css         tokens de tema, layout, demos, caixas, conquistas, terminal e IA
css/lab.css           a vitrine do Laboratório e as réplicas dos apps
fonts/                fontes do Na Ponta e LICENCAS.txt (OFL, ISC e MIT)
js/main.js            tema, navegação, revelações, contadores e arranque das demos
js/conquistas.js      troféu, lista de conquistas e avisos
js/terminal.js        o terminal do botão >_
js/ia.js              a bancada da seção de IA (RAG, porteiro, MCP e LoRA)
js/demo-escola.js     as 5 áreas da Escola VLZ
js/demo-atento.js     o app do Atento
js/demo-homelab.js    o simulador da rede de casa
js/laboratorio.js     abas da vitrine, montagem e zoom das réplicas
js/lab/*.js           uma réplica por app
img/                  favicon, foto e imagem de compartilhamento
```

## Acessibilidade e desempenho

Marcação semântica, link para pular ao conteúdo, abas navegáveis pelas setas do
teclado, foco sempre visível, hierarquia de títulos correta, `aria-pressed` e
`aria-selected` nos controles com estado. As caixas usam o `<dialog>` nativo
(o Esc fecha e o foco volta para o botão de origem). As demos só montam quando
a seção chega perto da tela, e só a réplica da aba aberta fica montada: ao
trocar de aba, a anterior para os cronômetros dela. O tema segue o do sistema
e a escolha manual fica salva. Tudo que anima respeita `prefers-reduced-motion`.

## Rodar localmente

```bash
python3 -m http.server 8000 --bind 127.0.0.1
```

E abrir <http://localhost:8000>.

---

Vinicius Gabriel Prates Vaz, Curitiba (PR).
Contato: viniciuspratesvaz@gmail.com, (41) 99573-2179 e
[LinkedIn](https://www.linkedin.com/in/vinicius-gpv).
