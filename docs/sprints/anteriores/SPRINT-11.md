# Sprint 11 — Homologação no navegador e entrega

**Período planejado:** 19/04 – 30/04/2027 · **Branch:** `sprint/11-entrega`

## Como foi testado
Backend e frontend rodando localmente (API em `:8080` com PostgreSQL limpo, Vite em `:5173`) e testes manuais
automatizados no **Google Chrome** com Playwright (`tests/e2e/`), em desktop (1366×860) e celular (390×844).
Cada cenário registra erros de console, respostas HTTP ≥ 400 da API, tempo de cada tela e screenshot.

| Cenário | Cobertura |
|---|---|
| `01-auth-teacher.js` | cadastro (senha fraca rejeitada), login errado com mensagem, todas as telas do professor |
| `02-teacher-flow.js` | criar plano no assistente, publicar, questão de fixação, anexo, atribuir a 2 alunos, pastas de exemplo, atividade com anexo, quiz, revisão semanal, dashboard e analytics |
| `03-student-flow.js` | dashboard, tarefas, responder questão (errada e certa), anexo, concluir/desmarcar, quiz semanal, explicação, vídeo, Wordwall, escrita, caderno com foto, teste (1 tentativa), progresso, notas, perfil |
| `04-grading-mobile.js` | professor corrige escrita e caderno, detalhe do aluno; aluno vê nota e comentário; 8 telas no celular sem rolagem horizontal |

Resultado final: todos os cenários passando, **nenhum erro de console ou de API**, telas abrindo em ~1 s.

## Problemas encontrados e corrigidos
1. **Nenhuma mensagem aparecia no app** — o `<Toaster />` do `sonner` nunca foi montado. Corrigido em
   `frontend/src/main.tsx`.
2. **Página montada duas vezes / texto digitado apagado** — os layouts usavam `AnimatePresence mode="wait"` com
   `key={pathname}` em volta do `<Outlet />`. Durante a animação de saída o container antigo já renderizava a
   nova página e depois um segundo container a montava de novo: o que o aluno digitava nos primeiros ~200 ms
   sumia e cada tela fazia as requisições duas vezes. Agora há apenas animação de entrada
   (`StudentLayout.tsx`, `TeacherLayout.tsx`) — a navegação ficou ~200 ms mais rápida.
3. **Dashboard e Analytics do professor eram fictícios** (gráficos e números fixos, "Alex Johnson").
   Novo `GET /api/teacher/overview` (`TeacherOverviewService`): alunos, planos, atribuições, entregas por semana
   (8 semanas), conclusão média, nota média, engajamento da semana, atividades mais difíceis, entregas recentes e
   top 5 do ranking. `TeacherDashboard.tsx` e `Analytics.tsx` reescritos sobre esses dados.
4. **Tela de alunos fictícia** ("0 lessons", nota "A", histórico inventado). Lista com pontos, posição e último
   acesso; detalhe com `GET /api/teacher/overview/students/{id}` (atribuições e entregas **somente** do professor logado).
5. **Dashboard, Progresso/Notas e Perfil do aluno fictícios** ("Hey, Alex!", "2,840 pontos", "B1 Level").
   Agora usam `/me/student`, atribuições, revisão semanal, pontos e o novo `GET /api/student/activities/submissions`;
   conquistas calculadas a partir dos dados reais; removidos controles sem função (bio editável, troca de senha).
6. Menu do aluno destacava "Progress" e "Grades" juntos; "1 dias" → "1 dia"; mês do calendário capitalizado.

## Como executar a homologação
```bash
# banco limpo + API em :8080 + front em :5173 (ver README)
cd tests/e2e && npm install && npm test
```
As capturas de tela ficam em `tests/e2e/shots/` (ignoradas pelo git).

## Entrega
- Integração sugerida: PR de cada `sprint/NN` em ordem para `develop` e, ao final, `develop` → `main`.
- Variáveis de produção: `DATABASE_URL`, `DATABASE_NAME`, `DATABASE_PASSWORD`, `JWT_SECRET`,
  `CORS_ALLOWED_ORIGINS` (URL do front) e, no front, `VITE_API_BASE_URL`.
- Documentação de todas as sprints: `docs/sprints/`.

## Rodada final: conquistas, "Minha conta" e painéis completos

### Conquistas infinitas e dinâmicas (aluno)
- 9 famílias calculadas sobre dados reais (`AchievementService`): Sequência de fogo (maior sequência de dias),
  Presença (dias de estudo), **Meta batida** (metas semanais), Colecionador de pontos, Mão na massa (entregas),
  Gabaritou (notas máximas), Explorador (conteúdos concluídos), Missão cumprida (planos concluídos) e Revisão em dia.
- **Níveis infinitos** (`AchievementFamily`): alvos fixos nos primeiros níveis e depois um passo constante
  (ex.: sequência 3, 7, 14, 30, 60, 100, 150, 200, ...). Nomes: Bronze, Prata, Ouro, Platina, Diamante, Mestre,
  Lenda I, Lenda II, ...; sempre existe um próximo nível.
- **Meta semanal dinâmica** (`StudyCalendar`): a meta de dias de estudo de cada semana é a média das 4 semanas
  anteriores + 1 (entre 2 e 7). Quem estuda mais recebe metas maiores; quem está voltando, metas alcançáveis.
- Cada nível alcançado é gravado uma vez (`student_achievement`, migração V19, `insert ... on conflict do nothing`)
  e nunca se perde, mesmo se o valor cair (ex.: atribuição removida pelo fechamento automático).
- Aviso (toast) de conquista nova ao navegar no portal do aluno; depois a conquista é marcada como vista.
- API: `GET /api/student/achievements`, `POST /api/student/achievements/seen`. As conquistas também são
  atualizadas no login.
- Telas: **Conquistas** (`/student/achievements`), cartões no Painel, Perfil e no detalhe do aluno (professor).

### Minha conta (aluno e professor)
- `/student/account` e `/teacher/account`: nome e sobrenome (opcional para o professor, migração V19),
  usuário, e-mail, troca de senha (exige a senha atual) e sair da conta.
- API: `GET/PUT /api/account` (devolve um token novo, porque o token carrega o nome de usuário) e
  `PUT /api/account/password`.

### Painéis
- **Aluno**: meta da semana, próximas conquistas (3 mais perto de subir de nível) e ranking com a posição do aluno.
- **Professor**: 8 indicadores, "Precisam de atenção" (sem acesso há 7+ dias, prazo vencido ou ≥ 30 pontos
  percentuais atrás do esperado pelo calendário) e conquistas recentes dos alunos.
- **Análises**: alunos ativos por semana, distribuição das notas e desempenho por aba (Gramática/Vocabulário/Skills).

### Testes
- Unitários: `AchievementRulesTest`, `AccountServiceTest` (64 testes no total, todos passando).
- E2E: novo `tests/e2e/06-account-achievements.js`. Os cenários 02/03 agora usam as pastas do professor criado
  na execução, então a bateria também passa num banco que já tem dados (97 passos, nenhuma falha).
