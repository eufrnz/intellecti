# Planejamento de Sprints — Intellecti

O projeto é apresentado **a cada 4 semanas, até março de 2027**. Cada sprint dura 4 semanas e termina numa
apresentação que mostra **um fluxo completo, de ponta a ponta**, e não um pedaço solto de back-end ou de front.

| Sprint | Período | Apresentação | Tema | Situação |
|---|---|---|---|---|
| [01](sprints/SPRINT-01.md) | 17/11 – 14/12/2026 | **14/12/2026** | Acesso e criação de atividades | pronta para apresentar |
| [02](sprints/SPRINT-02.md) | 15/12/2026 – 11/01/2027 | 11/01/2027 | Planos de estudo e atribuições | código pronto, faltam ajustes |
| [03](sprints/SPRINT-03.md) | 12/01 – 08/02/2027 | 08/02/2027 | Aluno em ação: entregas, correção, pontos e conquistas | código pronto, faltam ajustes |
| 04 | 09/02 – 08/03/2027 | 08/03/2027 | Qualidade e entrega final | **a definir** (ver backlog abaixo) |

Como muita coisa já foi programada antes do calendário de apresentações, as sprints 02 e 03 começam
com o código existente e usam as 4 semanas para **corrigir, testar e polir** o que vai ser mostrado.
A sprint 04 só será detalhada depois da apresentação de 08/02, a partir do que sobrar no backlog.

## O que cada sprint mostra

**01 — Acesso e criação de atividades.** Cadastro de professor e aluno, login, perfis separados, "Minha conta"
(dados e senha). O professor monta a biblioteca: abas Gramática/Vocabulário/Skills, pastas por tema,
atividades de cada tipo (explicação, vídeo, escrita, Wordwall, caderno, quiz, teste), questões e anexos.

**02 — Planos de estudo e atribuições.** O professor cria um plano dia a dia no assistente (aula em blocos,
vídeo do YouTube, quiz, exercício, leitura em PDF, Wordwall), publica e atribui a alunos com início e prazo.
O aluno abre o plano, estuda os conteúdos em ordem, responde as questões e vê o próprio progresso;
o professor acompanha o progresso de cada aluno.

**03 — Aluno em ação.** O aluno faz as atividades da biblioteca, entrega escrita e foto do caderno, faz quiz e
teste; o professor corrige com nota e comentário. Revisão semanal valendo pontos, ranking, sequência de dias,
conquistas infinitas com meta semanal dinâmica, painéis e análises com dados reais.

**04 — Qualidade e entrega (a definir).** Correções do backlog, idioma PT/EN, testes, deploy e guia de uso.

## De onde veio cada commit

Cada commit foi lido (arquivos alterados) e atribuído à sprint do assunto dele, não à data em que foi feito.
Os commits `feat(sprint-NN)` de 29/11 seguiam o plano antigo de 11 sprints de 2 semanas; alguns cobrem dois
assuntos e aparecem em duas sprints (marcados com *parte*). A documentação técnica do plano antigo continua em
[`sprints/anteriores/`](sprints/anteriores/) e é citada nas sprints novas.

### Sprint 01 — Acesso e criação de atividades
| Commit | Data | O que faz |
|---|---|---|
| `0787ed6` | 13/07 | Projeto Spring Boot inicial |
| `2053563` | 13/07 | Pasta do front-end (remove `.idea`) |
| `02837f8` | 13/07 | PostgreSQL com Flyway e Swagger |
| `2f220c3` | 13/07 | Usuário e aluno: tabelas, JWT, cadastro e login |
| `cd67eac` | 13/07 | Cadastro e login do professor |
| `3c1f17c` | 13/07 | CORS |
| `4c049aa` | 13/07 | Telas de login e cadastro (React + Vite) |
| `a31b993` | 21/07 | Validações dos formulários de cadastro *(parte; o resto é da 02)* |
| `4bb9a20` | 29/11 | Segurança: autorização por perfil, dono do recurso, erros padronizados, senha forte |
| `93dec19` | 29/11 | Anexos de arquivos com controle de acesso (usados nas atividades e nos planos) |
| `eb75872` | 29/11 | Biblioteca de atividades: abas, pastas por tema, tipos de atividade (API) |
| `864cb6a` | 29/11 | Questões de quiz e teste de conhecimento *(parte; entregas e correção são da 03)* |
| `500eaa1` | 29/11 | Telas do professor para a biblioteca de atividades |
| `2a00bdf` | 29/11 | Pastas de exemplo (Present Perfect, Wild Animals) *(parte; qualidade é da 04)* |
| não commitado | 13/12 | Tela "Minha conta" (dados, usuário, e-mail, troca de senha) e nome do professor |

### Sprint 02 — Planos de estudo e atribuições
| Commit | Data | O que faz |
|---|---|---|
| `abd4c0b` | 13/07 | Modelos e migrações de planos, dias, conteúdos, atribuições e progresso |
| `df9bd8f` | 14/07 | API de criação de plano (dia, conteúdo e questão) |
| `7864d71` | 14/07 | Remove componente sem uso |
| `d60600f` | 14/07 | Contador de planos |
| `427db98` | 15/07 | Front: telas do professor e do aluno, criação de plano |
| `e6db35c` | 15/07 | Front: ajustes na criação de plano |
| `069f7f5` | 15/07 | Front: atribuir plano aos alunos |
| `97a769d` | 15/07 | API: atribuir plano aos alunos *(também versionou `backend/bin`, ver backlog)* |
| `a31b993` | 21/07 | Validações de planos e atribuições *(parte)* |
| `20f8b8e` | 21/07 | Aluno lista as próprias atribuições |
| `e094b2d` | 12/08 | Aluno abre a atribuição e vê o plano |
| `56bf66f` | 12/08 | Front: tela do plano aberto, alunos e layouts |
| `e50946c` | 17/09 | Ajustes em dias e na abertura do plano |
| `9ca2555` | 29/11 | Edição completa de planos e questões de fixação |
| `a8874a0` | 29/11 | Progresso individual do aluno e respostas das questões |
| não commitado | 13/12 | Assistente de conteúdo: tipos de conteúdo, aula em blocos, quiz no plano, Wordwall (V17, V18) |

### Sprint 03 — Aluno em ação
| Commit | Data | O que faz |
|---|---|---|
| `83bb023` | 16/07 | Painel do professor com o número real de alunos |
| `22fedd5` | 21/07 | Endpoints `/me`, sequência de dias (streak) e dias acessados |
| `f9d75fe` | 21/07 | Front: perfil e painel do aluno com dados reais |
| `864cb6a` | 29/11 | Entregas dos alunos, correção automática e manual *(parte)* |
| `9d09082` | 29/11 | Revisão semanal com pontos e ranking |
| `f81fe94` | 29/11 | Telas do aluno: atividades, entregas, revisão semanal e pontos |
| `3e1bbdd` | 29/11 | Painéis e análises com dados reais *(parte; homologação é da 04)* |
| não commitado | 13/12 | Conquistas infinitas e meta semanal, painéis completos, cartão informativo das conquistas |

### Sprint 04 — Qualidade e entrega
| Commit | Data | O que faz |
|---|---|---|
| `173af83`, `7ce1ee3` | 21/07 | Deploy do front e logo |
| `4733ef5`, `bc1b96e` | 14/08 | Dockerfile do back-end |
| `8a9bcbd`, `0edd685`, `f36a0bf` | 14/08 | Ajustes de segurança para o deploy no Render |
| `ccfb7f4` | 14/08 | Variáveis do front para produção |
| `2a00bdf` | 29/11 | Skeletons, carregamento sob demanda, testes de API *(parte)* |
| `3e1bbdd` | 29/11 | Homologação no Chrome com Playwright *(parte)* |
| `aa396a2` … `820fb37` | 29/11 | Documentação das sprints antigas (agora em `sprints/anteriores/`) |

### Sem conteúdo de produto
`d40541f`, `451e7cf`, `ce03085` (checkpoints automáticos do VS Code que repetem o esqueleto do back-end) e os
merges de PR `#1`–`#22`.

## Backlog (o que ainda precisa arrumar)

Itens encontrados na homologação e na leitura do código. A sprint indica quando faz sentido resolver.

| # | Item | Sprint |
|---|---|---|
| 1 | O aluno vê as pastas publicadas de **todos** os professores (com o banco atual, há várias cópias das pastas de exemplo) | 01/03 |
| 2 | O fechamento automático **apaga** as atribuições vencidas, e o aluno perde notas e pontos; deveria só encerrar | 02 |
| 3 | A sequência de dias só conta quando o aluno faz login (quem fica logado de um dia para o outro não soma) | 03 |
| 4 | Idioma: interface em português **e** inglês, escolhido por usuário (decisão do produto, ainda não feito) | 04 |
| 5 | `backend/bin/` (arquivos `.class` compilados) e pasta `.idea` versionados por engano | 04 |
| 6 | `jwt.expiration` do `application.yaml` não é usado (o token vale 1 dia fixo no código) | 04 |
| 7 | Jogo do Wordwall: links de busca da comunidade não abrem em iframe (só o link do jogo) | 02 |
| 8 | Testes E2E: rodar a bateria em banco limpo antes de cada apresentação | todas |
| 9 | Modo escuro (deixado para depois) | 04 |

## Branches

As branches `sprint/01-seguranca-base` … `sprint/11-entrega` seguem o plano antigo e **não foram renomeadas**
(já estão no GitHub). Sugestão para as próximas: `sprint/01-acesso-e-atividades`, `sprint/02-planos-e-atribuicoes`,
`sprint/03-aluno-em-acao`, `sprint/04-qualidade-e-entrega`.

## Escopo funcional (resumo)

### Contas e acesso
- Cadastro de aluno e professor com perfis separados; e-mail e usuário únicos.
- Login com JWT, sessão stateless, senha com BCrypt (mín. 8 caracteres + 1 caractere especial).
- Autorização por perfil (`ROLE_TEACHER`/`ROLE_STUDENT`) e verificação de dono em cada recurso.
- "Minha conta": nome, usuário, e-mail e troca de senha.

### Planos de estudo e atribuições
- Plano → dias → conteúdos ordenados (aula, vídeo, quiz, exercício, leitura em PDF, Wordwall); rascunho/publicado.
- Atribuição a vários alunos com início e prazo; progresso individual; fechamento diário automático.

### Atividades na plataforma
- Abas **Gramática**, **Vocabulário**, **Skills**; pastas por tema com explicação, vídeo curto, exercício de escrita,
  jogo do Wordwall, exercício no caderno (foto), quiz e teste de conhecimento.
- Anexos nas atividades e nas entregas; revisão semanal valendo pontos, com início e prazo.

### Engajamento
- Sequência diária, pontos e ranking, conquistas com níveis infinitos e meta semanal dinâmica.
