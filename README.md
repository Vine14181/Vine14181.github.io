# vine14181.github.io

Meu site currículo, publicado em **<https://vine14181.github.io>**.

É uma página única em HTML, CSS e JavaScript escritos à mão — sem framework,
sem bundler, sem etapa de build e sem nenhuma requisição a terceiros. O que
está neste repositório é exatamente o que o navegador baixa.

## Por que sem framework

O projeto que eu mais quero mostrar tem o código fechado. Então esta página
precisa fazer as vezes de amostra de código: quem quiser avaliar como eu
escrevo abre o `Ctrl+U` e lê tudo, sem transpilação no caminho.

A decisão mais importante foi **não carregar webfont**. Uma folha de estilo
externa de fonte bloqueia a execução do JavaScript até resolver — e as
demonstrações interativas desta página simplesmente não rodariam num navegador
sem rede ou atrás de um proxy restritivo. Sem webfont: zero requisição externa,
zero FOUT, zero CLS de fonte, e a página funciona offline.

## As demonstrações

As duas peças centrais rodam de verdade no navegador do visitante, sem
back-end e sem enviar dado nenhum:

- **Escola VLZ** — reconstrução das três telas principais (aula, chat da turma
  e prova cronometrada) da plataforma de ensino que eu construí. O sistema real
  está em <https://escola-vlz.onrender.com>, tem o código em repositório
  privado e exige login, então a página traz uma réplica fiel ao layout, às
  cores e ao comportamento — inclusive o cronômetro e a correção com gabarito.
- **Atento** — versão local do meu co-piloto de IA para TDAH, dentro de uma
  moldura de celular. Dá para adicionar tarefa, quebrar em micro-passos, usar o
  modo Disjuntor e marcar hábitos. No app real os micro-passos vêm do modelo de
  IA por uma função serverless; aqui são exemplos gravados.

## Estrutura

```
index.html          conteúdo e marcação semântica
css/style.css       tokens de tema, layout e os dois escopos de demonstração
js/main.js          tema, navegação, revelações, contadores
js/demo-escola.js   as três telas da Escola VLZ
js/demo-atento.js   o app do Atento
img/                favicon e imagem de compartilhamento
```

## Acessibilidade e desempenho

Marcação semântica, link para pular ao conteúdo, abas navegáveis por setas do
teclado, foco sempre visível, hierarquia de títulos correta, `aria-pressed` e
`aria-selected` nos controles com estado. O tema segue o do sistema e a escolha
manual fica salva. Tudo que anima respeita `prefers-reduced-motion`.

## Rodar localmente

```bash
python -m http.server 8000
```

E abrir <http://localhost:8000>.

---

Vinicius Gabriel Prates Vaz · Curitiba-PR
[LinkedIn](https://www.linkedin.com/in/vinicius-gpv) · viniciuspratesvaz@gmail.com
