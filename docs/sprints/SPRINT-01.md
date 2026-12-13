# Sprint 01 — Acesso e criação de atividades

**Período:** 17/11 – 14/12/2026 · **Apresentação:** 14/12/2026 · **Situação:** pronta

## Objetivo
Uma pessoa nova consegue criar a conta, entrar com o perfil certo (professor ou aluno) e o professor
consegue montar a biblioteca de atividades que os alunos vão usar.

## O que entra
### Contas e acesso
- Cadastro separado de **professor** e **aluno** (aluno com nome e sobrenome); e-mail e usuário únicos.
- Senha com no mínimo 8 caracteres e um caractere especial, guardada com BCrypt.
- Login com token JWT; cada perfil só abre as próprias telas e só acessa os próprios dados.
- Mensagens claras de erro: senha fraca, usuário ou senha incorretos, e-mail já cadastrado, sessão expirada.
- **Minha conta** (aluno e professor): nome, usuário, e-mail, troca de senha (exige a senha atual) e sair.

### Criação de atividades (professor)
- Abas **Gramática**, **Vocabulário** e **Skills**; pastas por tema com público-alvo (kids, teens, adults, todos).
- Tipos de atividade: explicação, vídeo curto, exercício de escrita, jogo do Wordwall, exercício no caderno
  (com foto), quiz e teste de conhecimento.
- Questões de quiz/teste: múltipla escolha, verdadeiro/falso e resposta curta, com gabarito e explicação.
- Pontos, data de início, prazo, rascunho/publicado e anexos (PDF, imagem, áudio, vídeo…).
- Botão "Criar pastas de exemplo" (Present Perfect e Wild Animals) para começar rápido.

## Fora desta sprint
Planos de estudo e atribuições (sprint 02); entregas, correção, pontos e conquistas (sprint 03).
Essas telas já existem no app, mas a apresentação de hoje não passa por elas.

## Roteiro da apresentação (≈ 10 min)
1. **Cadastro com senha fraca** → mostrar a mensagem de erro. Cadastrar com senha forte.
2. **Cadastro do professor** e **do aluno** (escolher "Sou professor" / "Sou aluno").
3. **Login errado** → "Usuário ou senha incorretos". Login certo do professor → cai no painel do professor.
4. **Atividades** → aba Gramática → **Nova pasta** (ex.: "Simple Past", Teens).
5. Dentro da pasta, criar: uma **explicação**, um **vídeo** (link do YouTube com prévia) e um **quiz** com
   uma questão de múltipla escolha e uma de verdadeiro/falso. Anexar um PDF à explicação. **Publicar**.
6. Mostrar "Criar pastas de exemplo" para ver uma pasta completa com todos os tipos.
7. **Minha conta** → trocar o nome do professor → o menu e o painel passam a mostrar o nome.
8. Sair e entrar como **aluno** → mostrar que ele não abre telas do professor e vê a pasta publicada.

### Antes de apresentar
- Usar um **banco limpo** ou contas novas: no banco de desenvolvimento atual o aluno vê várias cópias das pastas
  de exemplo, criadas por professores de teste (backlog #1).
- Conferir: `cd tests/e2e && node 01-auth-teacher.js` (cadastro, login e telas do professor).

## Como funciona (documentação técnica)
- Segurança, autorização e erros: [anteriores/SPRINT-01.md](anteriores/SPRINT-01.md)
- Anexos de arquivos: [anteriores/SPRINT-04.md](anteriores/SPRINT-04.md)
- Biblioteca de atividades (API): [anteriores/SPRINT-05.md](anteriores/SPRINT-05.md)
- Questões de quiz e teste: [anteriores/SPRINT-06.md](anteriores/SPRINT-06.md)
- Telas do professor: [anteriores/SPRINT-08.md](anteriores/SPRINT-08.md)
- Minha conta: `AccountController` (`GET/PUT /api/account`, `PUT /api/account/password`). O `PUT` devolve um
  token novo, porque o token carrega o nome de usuário. Nome do professor: migração `V19`.

## Commits
Lista completa em [SPRINTS.md](../SPRINTS.md#sprint-01--acesso-e-criação-de-atividades).
