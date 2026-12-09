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
- **Escola VLZ.** Plataforma de ensino em Next.js, com demonstração interativa.
- **Atento.** Copiloto de IA para TDAH, com demonstração interativa.
- **Homelab.** Servidores domésticos montados com hardware reaproveitado. O
  repositório desse projeto é privado, e a seção não mostra endereço, porta
  interna nem credencial.
- **Outros projetos e ferramentas.** iRun, Na Ponta, 88 Iguatu e as
  tecnologias que uso no trabalho e nos projetos pessoais.
- **Contato.**

## As demonstrações

As duas demonstrações rodam no navegador do visitante, sem back-end e sem
enviar dado nenhum.

- **Escola VLZ.** Reconstrução das 5 áreas de navegação (Início, Meus cursos,
  Turma, Calendário e Perfil) da plataforma de ensino que eu construí, com as
  telas de aula, chat da turma e prova cronometrada funcionando. O sistema real
  está em <https://escola-vlz.onrender.com>, tem o código em repositório
  privado e exige login, então a página traz uma réplica fiel ao layout, às
  cores e ao comportamento, inclusive o cronômetro e a correção com gabarito.
- **Atento.** Versão local do meu copiloto de IA para TDAH, dentro de uma
  moldura de celular, do jeito que uma conta comum vê o app. Dá para adicionar
  tarefa, quebrar em micropassos, usar o modo Disjuntor e marcar hábitos. No
  app real os micropassos vêm do Google Gemini por uma função serverless. Aqui
  são exemplos gravados.

## Estrutura

```
index.html          conteúdo e marcação semântica (7 seções)
css/style.css       tokens de tema, layout e os dois escopos de demonstração
js/main.js          tema, navegação, revelações, contadores e arranque das demos
js/demo-escola.js   as 5 áreas da Escola VLZ
js/demo-atento.js   o app do Atento
img/                favicon, foto e imagem de compartilhamento
```

## Acessibilidade e desempenho

Marcação semântica, link para pular ao conteúdo, abas navegáveis pelas setas do
teclado, foco sempre visível, hierarquia de títulos correta, `aria-pressed` e
`aria-selected` nos controles com estado. O tema segue o do sistema e a escolha
manual fica salva. Tudo que anima respeita `prefers-reduced-motion`.

## Rodar localmente

```bash
python3 -m http.server 8000
```

E abrir <http://localhost:8000>.

---

Vinicius Gabriel Prates Vaz, Curitiba (PR).
Contato: viniciuspratesvaz@gmail.com, (41) 99573-2179 e
[LinkedIn](https://www.linkedin.com/in/vinicius-gpv).
