// Conteúdos do plano: aula em blocos (arrastar), vídeo do YouTube, quiz, exercício e leitura em PDF.
// Cria professor e aluno próprios (não depende dos outros cenários).
const path = require('path');
const fs = require('fs');
const { start, login } = require('./lib');

const API = process.env.API || 'http://localhost:8080/api';
const PWD = 'Senha@123';
const YT = 'https://www.youtube.com/watch?v=dQw4w9WgXcQ';
// Código real de uma atividade pública (Compartilhar → </> → IFrame no Wordwall).
const WW_EMBED = 'https://wordwall.net/embed/2df496c85a224f49af9af1e3b25dfa7e?themeId=46&templateId=2&fontStackId=0';
const WW_CODE = `<iframe style="max-width:100%" src="${WW_EMBED.replace(/&/g, '&amp;')}" width="500" height="380" frameborder="0" allowfullscreen></iframe>`;

async function call(method, p, body, token) {
  const r = await fetch(API + p, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await r.text();
  if (!r.ok) throw new Error(`${method} ${p} -> ${r.status} ${text}`);
  try { return JSON.parse(text); } catch { return text; }
}

const assert = (cond, msg) => { if (!cond) throw new Error(msg); };

(async () => {
  const sfx = Date.now().toString(36).slice(-5);
  const teacher = `prof_cb_${sfx}`;
  const student = `aluno_cb_${sfx}`;
  await call('POST', '/auth/register/teacher', { username: teacher, email: `${teacher}@exemplo.com`, password: PWD });
  await call('POST', '/auth/register/student', { firstName: 'Duda', lastName: 'Blocos', username: student, email: `${student}@exemplo.com`, password: PWD });
  const pdf = path.join(__dirname, 'leitura.pdf');
  fs.writeFileSync(pdf, '%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj 2 0 obj<</Type/Pages/Kids[]/Count 0>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n');
  const planTitle = `Plano blocos ${sfx}`;

  /* ---------------- professor (desktop) ---------------- */
  const t = await start('05-teacher');
  await t.step('login professor', () => login(t.page, teacher, PWD));

  await t.step('assistente: aula com layout pronto e blocos reordenados', async () => {
    const { page, BASE } = t;
    await page.goto(`${BASE}/teacher/create-plan`);
    await page.fill('#plan-title', planTitle);
    await page.getByRole('button', { name: /Próximo: dias/ }).click();
    await page.fill('input[placeholder="Título do dia"]', 'Dia 1 - Blocos');
    await page.getByRole('button', { name: /Próximo: conteúdo/ }).click();
    await page.getByRole('button', { name: /^Aula$/ }).first().click();
    // Layout padrão: título, texto, pontos importantes, exemplo, dica
    await page.locator('input[value="Título da aula"]').fill('Present Perfect');
    const handles = page.getByRole('button', { name: 'Arrastar para reordenar' });
    // 0 = conteúdo; 1.. = blocos. Arrasta a "Dica" (último bloco) para o topo.
    const count = await handles.count();
    assert(count >= 6, `esperava 6 alças, achou ${count}`);
    const tipHandle = handles.nth(count - 1);
    await tipHandle.scrollIntoViewIfNeeded();
    const from = await tipHandle.boundingBox();
    const x = from.x + from.width / 2;
    await page.mouse.move(x, from.y + from.height / 2);
    await page.mouse.down();
    // Leva até a borda de cima e segura: a página rola sozinha enquanto arrasta.
    for (let i = 1; i <= 10; i++) {
      await page.mouse.move(x, from.y + (20 - from.y) * (i / 10));
      await page.waitForTimeout(16);
    }
    for (let i = 0; i < 90; i++) {
      await page.mouse.move(x, 20 + (i % 2));
      await page.waitForTimeout(25);
    }
    const target = await handles.nth(1).boundingBox();
    for (let i = 1; i <= 10; i++) {
      await page.mouse.move(x, 20 + (target.y - 30) * (i / 10));
      await page.waitForTimeout(16);
    }
    await page.mouse.up();
    await page.waitForTimeout(400);
    await t.shot('lesson-after-drag');
    // Adiciona um bloco de vocabulário
    await page.getByRole('button', { name: /^Vocabulário$/ }).click();
    await page.getByPlaceholder('Palavra / expressão').fill('gone');
    await page.getByPlaceholder('Significado / tradução').fill('particípio de go');
  });

  await t.step('assistente: vídeo do YouTube com prévia', async () => {
    const { page } = t;
    await page.getByRole('button', { name: /^Vídeo$/ }).last().click();
    await page.getByPlaceholder('https://www.youtube.com/watch?v=...').fill(YT);
    await page.locator('iframe[src*="youtube-nocookie.com/embed/dQw4w9WgXcQ"]').waitFor({ timeout: 5000 });
  });

  await t.step('assistente: quiz com 2 perguntas e alternativa correta', async () => {
    const { page } = t;
    await page.getByRole('button', { name: /^Quiz$/ }).last().click();
    await page.getByPlaceholder('Escreva a pergunta').first().fill('Particípio de "go"?');
    await page.getByPlaceholder('Alternativa A', { exact: true }).fill('went');
    await page.getByPlaceholder('Alternativa B', { exact: true }).fill('gone');
    await page.getByPlaceholder('Alternativa C', { exact: true }).fill('goed');
    await page.getByRole('button', { name: 'Marcar alternativa 2 como correta' }).click();
    await page.getByRole('button', { name: /Adicionar pergunta/ }).click();
    await page.getByPlaceholder('Escreva a pergunta').nth(1).fill('"I have ___ here for years."');
    await page.getByPlaceholder('Alternativa A', { exact: true }).nth(1).fill('lived');
    await page.getByPlaceholder('Alternativa B', { exact: true }).nth(1).fill('live');
    await t.shot('quiz-editor');
  });

  await t.step('assistente: exercício e leitura em PDF', async () => {
    const { page } = t;
    await page.getByRole('button', { name: /^Exercício$/ }).last().click();
    await page.getByPlaceholder('Escreva a pergunta').fill('Escreva o particípio de "eat".');
    await page.getByPlaceholder('Resposta correta').fill('eaten');
    await page.getByRole('button', { name: /^Leitura$/ }).last().click();
    await page.locator('input[type="file"][accept=".pdf,application/pdf"]').setInputFiles(pdf);
    await page.getByText('leitura.pdf').waitFor();
  });

  await t.step('assistente: jogo do Wordwall (link comum e código de incorporação)', async () => {
    const { page } = t;
    await page.getByRole('button', { name: /^Wordwall$/ }).last().click();
    const box = page.getByPlaceholder(/wordwall\.net\/embed/);
    await box.fill('https://evil.com/embed/x');
    await page.getByText('Isso não parece um código ou link do wordwall.net.').waitFor();
    await box.fill('https://wordwall.net/pt/resource/12345678/present-perfect');
    await page.getByRole('link', { name: /Jogar no Wordwall/ }).waitFor();
    await box.fill(WW_CODE);
    await page.getByText(/Código reconhecido/).waitFor();
    await page.locator(`iframe[src="${WW_EMBED}"]`).waitFor();
    await t.shot('wordwall-editor');
    await page.getByRole('button', { name: /Salvar rascunho/ }).click();
    await page.getByText(planTitle).first().waitFor({ timeout: 15000 });
  });

  let plan;
  const { token } = await call('POST', '/auth/login', { username: teacher, password: PWD });
  await t.step('API: tipos, blocos, perguntas e PDF salvos no banco', async () => {
    const plans = await call('GET', '/lessons/get-my-lessons', null, token);
    plan = plans.find((p) => p.title === planTitle);
    const contents = plan.days[0].contents.sort((a, b) => a.orderIndex - b.orderIndex);
    assert(contents.map((c) => c.type).join() === 'LESSON,VIDEO,QUIZ,EXERCISE,READING,WORDWALL', 'tipos: ' + contents.map((c) => c.type));
    assert(contents[5].externalUrl === WW_EMBED && contents[5].embedUrl === WW_EMBED, 'wordwall: ' + contents[5].externalUrl);
    const blocks = JSON.parse(contents[0].blocks);
    assert(blocks[0].type === 'tip', 'dica deveria estar no topo após arrastar: ' + blocks.map((b) => b.type));
    assert(blocks.some((b) => b.type === 'vocabulary'), 'bloco de vocabulário');
    assert(contents[1].videoUrl === YT, 'link do vídeo salvo');
    assert(contents[2].questions.length === 2 && contents[2].questions[0].correctAnswer === 'gone', 'quiz');
    assert(contents[3].questions[0].correctAnswer === 'eaten', 'exercício');
    assert(contents[4].attachments.length === 1 && contents[4].attachments[0].contentType === 'application/pdf', 'pdf');
  });

  await t.step('editor: arrasta conteúdo, edita quiz e vê como aluno', async () => {
    const { page } = t;
    await page.getByRole('button', { name: /Edit/ }).first().click();
    await page.getByText('Editar plano').waitFor();
    await page.getByRole('button', { name: /^Publicar$/ }).click();
    await page.getByText('Plano publicado!').waitFor({ timeout: 8000 });
    await page.getByRole('button', { name: /3\. Novo quiz/ }).click();
    await page.getByRole('button', { name: /Adicionar pergunta/ }).click();
    await page.getByPlaceholder('Escreva a pergunta').nth(2).fill('Passado de "see"?');
    await page.getByPlaceholder('Alternativa A', { exact: true }).nth(2).fill('saw');
    await page.getByPlaceholder('Alternativa B', { exact: true }).nth(2).fill('seen');
    await page.getByRole('button', { name: 'Ver como aluno' }).click();
    await page.getByText('Prévia · como o aluno verá').waitFor();
    await t.shot('editor-preview');
    await page.getByRole('button', { name: 'Voltar a editar' }).click();
    await page.getByRole('button', { name: /^Salvar$/ }).last().click();
    await page.getByText('Conteúdo salvo.').waitFor({ timeout: 8000 });
    await t.shot('editor');
  });

  await t.finish();

  /* ---------------- atribui ao aluno ---------------- */
  const students = await call('GET', '/student/get-all', null, token);
  const me = students.find((s) => s.username === student);
  const fmt = (d) => d.toLocaleDateString('pt-BR');
  await call('POST', '/assignment/create', {
    studyPlanId: plan.id, availableAt: fmt(new Date()), dueDate: fmt(new Date(Date.now() + 5 * 86400000)), students: [me.id],
  }, token);

  /* ---------------- aluno (celular) ---------------- */
  const s = await start('05-student', { mobile: true });
  await s.step('login aluno', () => login(s.page, student, PWD));
  await s.step('aluno vê aula em blocos, vídeo, quiz, exercício e PDF', async () => {
    const { page, BASE } = s;
    await page.goto(`${BASE}/student/assignment`);
    await page.getByText(planTitle).click();
    await page.getByText('Pontos importantes').waitFor({ timeout: 8000 });
    await page.getByText('particípio de go').waitFor();
    await page.locator('iframe[src*="youtube-nocookie.com/embed/dQw4w9WgXcQ"]').waitFor();
    await page.getByRole('link', { name: 'Abrir PDF' }).waitFor({ timeout: 8000 });
    const game = page.locator(`iframe[src="${WW_EMBED}"]`);
    await game.waitFor();
    await game.scrollIntoViewIfNeeded();
    await s.shot('student-wordwall');
    await s.shot('student-lesson');
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    assert(overflow <= 1, `rolagem horizontal de ${overflow}px no celular`);
  });

  await s.step('aluno responde o quiz e vê a correção', async () => {
    const { page } = s;
    await page.getByRole('radio', { name: /gone/ }).click();
    await page.getByRole('radio', { name: /^A lived$/ }).click();
    await page.getByRole('radio', { name: /^B seen$/ }).click();
    await page.getByRole('button', { name: /Enviar respostas/ }).first().click();
    await page.getByText('2 de 3 corretas').first().waitFor({ timeout: 8000 });
    await page.getByText(/Resposta correta: saw/).waitFor();
    await s.shot('student-quiz-result');
  });

  await s.step('aluno responde o exercício', async () => {
    const { page } = s;
    await page.getByPlaceholder('Sua resposta').fill('Eaten.');
    await page.getByRole('button', { name: /Enviar respostas/ }).click();
    await page.getByText('1 de 1 corretas').first().waitFor({ timeout: 8000 });
  });

  await s.step('resultado continua após recarregar', async () => {
    const { page } = s;
    await page.reload();
    await page.getByText('2 de 3 corretas').first().waitFor({ timeout: 8000 });
    await page.getByText(/última tentativa/).first().waitFor();
  });

  await s.finish();

  /* ---------------- professor (celular) ---------------- */
  const m = await start('05-teacher-mobile', { mobile: true });
  await m.step('login professor no celular', () => login(m.page, teacher, PWD));
  await m.step('editor no celular sem rolagem horizontal', async () => {
    const { page, BASE } = m;
    await page.goto(`${BASE}/teacher/study-plans`);
    await page.getByRole('button', { name: /Edit/ }).first().click();
    await page.getByText('Editar plano').waitFor();
    for (const name of [/1\. Nova aula/, /3\. Novo quiz/]) {
      await page.getByRole('button', { name }).click();
      await page.waitForTimeout(400);
      const overflow = await page.evaluate(() => Math.max(
        document.documentElement.scrollWidth - window.innerWidth,
        ...[...document.querySelectorAll('.overflow-y-auto')].map((el) => el.scrollWidth - el.clientWidth),
      ));
      assert(overflow <= 1, `rolagem horizontal de ${overflow}px no editor (${name})`);
    }
    await m.shot('editor-mobile');
  });
  await m.finish();
})();
