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

A decisão mais importante foi **não carregar webfont**. Uma folha de estilo
externa de fonte bloqueia a execução do JavaScript até resolver, e as
demonstrações interativas desta página não rodariam num navegador sem rede ou
atrás de um proxy restritivo. Sem webfont, a página não depende de servidor
externo, não troca de fonte no meio do carregamento (FOUT), não tem salto de
layout causado pela fonte (CLS) e funciona offline.

## O que a página mostra

- **Sobre e Trajetória.** Cinco anos em operações de logística e produção e a
  passagem para o desenvolvimento de software.
- **Escola VLZ.** Plataforma de ensino em Next.js, com as 5 áreas reais de
  navegação reconstruídas.
- **Atento.** Copiloto de IA para TDAH, numa moldura de celular.
- **Homelab.** Simulador da rede de casa: o app que acha o servidor sozinho, o
  apagão com a reconstrução do servidor, um intruso barrado pelo firewall e a
  IA local no celular. Sem nenhum endereço real.
- **Laboratório.** Nove projetos com filtro por assunto, cada um com uma
  versão de bolso que abre numa caixa: iRun, Na Ponta, Treino, Cont, Claude
  OR1, A Luz de Gatolândia (um minijogo), Estudo das Escrituras, 88 Iguatu e
  uma triagem de vagas com n8n.
- **Ferramentas e Contato.**

Duas brincadeiras atravessam a página:

- **Conquistas.** Um troféu no canto conta quantas demonstrações o visitante
  explorou (são 21) e dá dicas das que faltam. O progresso fica só no
  navegador de quem visita.
- **Terminal.** O botão `>_` do topo abre um terminal com comandos como
  `ajuda`, `projetos`, `abrir`, `contato` e `tema`. Tem alguns segredos.

## Fidelidade das demonstrações

As regras das demos foram tiradas do código de cada projeto: as fórmulas do
iRun, o mapa de categorias e o "Técnico" do Na Ponta, a regra de estagnação do
Treino, as regras de GPS e de calorias do Cont, a política de segurança do
Claude OR1, o formato da correção do quiz e os tempos de espera do app do
Homelab. Os dados são de exemplo e os nomes de pessoas são fictícios.

## Estrutura

```
index.html            conteúdo e marcação semântica
css/style.css         tokens de tema, layout, demos, caixas, conquistas e terminal
js/main.js            tema, navegação, revelações, contadores e arranque das demos
js/conquistas.js      troféu, lista de conquistas e avisos
js/terminal.js        o terminal do botão >_
js/demo-escola.js     as 5 áreas da Escola VLZ
js/demo-atento.js     o app do Atento
js/demo-homelab.js    o simulador da rede de casa
js/laboratorio.js     filtros do Laboratório e a caixa das demos
js/demos-lab.js       as nove versões de bolso
img/                  favicon, foto e imagem de compartilhamento
```

## Acessibilidade e desempenho

Marcação semântica, link para pular ao conteúdo, abas navegáveis pelas setas do
teclado, foco sempre visível, hierarquia de títulos correta, `aria-pressed` e
`aria-selected` nos controles com estado. As caixas usam o `<dialog>` nativo
(o Esc fecha e o foco volta para o botão de origem). O minijogo aceita teclado
e toque. As demos só montam quando a seção chega perto da tela e param
cronômetros e animações quando a caixa fecha. O tema segue o do sistema e a
escolha manual fica salva. Tudo que anima respeita `prefers-reduced-motion`.

## Rodar localmente

```bash
python3 -m http.server 8000 --bind 127.0.0.1
```

E abrir <http://localhost:8000>.

---

Vinicius Gabriel Prates Vaz, Curitiba (PR).
Contato: viniciuspratesvaz@gmail.com, (41) 99573-2179 e
[LinkedIn](https://www.linkedin.com/in/vinicius-gpv).
