# Sprint 02 — Planos de estudo e atribuições

**Período:** 15/12/2026 – 11/01/2027 · **Apresentação:** 11/01/2027 · **Situação:** código pronto, faltam ajustes

## Objetivo
O professor monta um plano de estudos dia a dia, entrega para os alunos com prazo e acompanha quem está
em dia; o aluno sabe exatamente o que estudar hoje.

## O que entra
- **Assistente de plano**: plano → dias → conteúdos em ordem, de 6 tipos: aula em blocos (layouts prontos,
  blocos reordenáveis), vídeo do YouTube com prévia, quiz, exercício, leitura em PDF e jogo do Wordwall.
- Editar e remover dias e conteúdos; arrastar para reordenar; "ver como aluno"; rascunho/publicado.
- Questão de fixação por conteúdo, com gabarito, explicação e pontos.
- **Atribuição** de um plano a vários alunos, com data de início e prazo.
- Aluno: "Minhas tarefas", abrir o plano, estudar os conteúdos, responder quiz e questões, marcar como concluído.
- Progresso individual (percentual e nota) visto pelo aluno e pelo professor.

## O que falta arrumar nesta sprint
- Fechamento automático **apaga** atribuições vencidas, levando as notas e pontos do aluno (backlog #2):
  trocar por "encerrada", mantendo o histórico.
- Wordwall: aceitar só o link do jogo ou o código de incorporação; avisar quando for link de busca (backlog #7).
- Commitar o assistente de conteúdo (hoje só no diretório de trabalho: migrações V17 e V18).
- Rodar `02-teacher-flow.js`, `03-student-flow.js` e `05-content-builder.js` em banco limpo.

## Roteiro sugerido da apresentação
1. Professor cria um plano de 2 dias no assistente, com aula em blocos, vídeo, quiz e PDF; publica.
2. Atribui a dois alunos com prazo de uma semana.
3. Aluno abre "Minhas tarefas", estuda o dia 1, erra e acerta uma questão, vê o progresso subir.
4. Professor vê o progresso e a nota de cada aluno na atribuição.

## Como funciona (documentação técnica)
- Planos e questões de fixação: [anteriores/SPRINT-02.md](anteriores/SPRINT-02.md)
- Progresso do aluno: [anteriores/SPRINT-03.md](anteriores/SPRINT-03.md)

## Commits
Lista completa em [SPRINTS.md](../SPRINTS.md#sprint-02--planos-de-estudo-e-atribuições).
