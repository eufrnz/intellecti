// Conquistas, "Minha conta" e painéis completos (aluno e professor).
const { start, login } = require('./lib');
const creds = require('./creds.json');

const API = 'http://localhost:8080/api';
const expectText = async (page, text, timeout = 10000) =>
  page.getByText(text, { exact: false }).first().waitFor({ state: 'visible', timeout });

(async () => {
  const who = creds.student3 || creds.student;
  const { page, step, shot, finish, BASE } = await start('06');

  // ---------- Aluno ----------
  await step('aluno novo entrega 1 atividade e recebe o aviso de conquista no login', async () => {
    const fresh = `nova_${Date.now().toString(36).slice(-5)}`;
    const json = async (r) => { if (!r.ok) throw new Error(`${r.status} ${await r.text()}`); return r.status === 204 ? null : r.json(); };
    await json(await fetch(`${API}/auth/register/student`, { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ firstName: 'Nova', lastName: 'Conquista', username: fresh, email: `${fresh}@exemplo.com`, password: creds.pwd }) }));
    const { token } = await json(await fetch(`${API}/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: fresh, password: creds.pwd }) }));
    const topic = await json(await fetch(`${API}/student/activities/topics/${creds.ppTopic}`, { headers: { Authorization: `Bearer ${token}` } }));
    const explanation = topic.activities.find((a) => a.type === 'EXPLANATION');
    await json(await fetch(`${API}/student/activities/${explanation.id}/submission`, { method: 'POST', headers: { Authorization: `Bearer ${token}` }, body: new FormData() }));
    await login(page, fresh, creds.pwd);
    await page.getByText(/Nova conquista|Você desbloqueou/).first().waitFor({ timeout: 8000 });
    await shot('aluno-toast-conquista');
    await page.evaluate(() => localStorage.clear());
  });
  await step('login aluno do fluxo', () => login(page, who, creds.pwd));
  await step('painel do aluno: meta da semana, próximas conquistas e ranking', async () => {
    await expectText(page, 'Meta da semana');
    await expectText(page, 'Próximas conquistas');
    await page.getByRole('heading', { name: 'Ranking' }).waitFor();
    await page.getByText('Você', { exact: true }).first().waitFor();
    await shot('aluno-painel');
  });
  await step('tela de conquistas: 9 famílias, níveis infinitos e histórico', async () => {
    await page.goto(`${BASE}/student/achievements`);
    await page.getByRole('heading', { name: 'Conquistas', exact: true }).waitFor();
    await expectText(page, 'Próximos níveis');
    const cards = await page.locator('article').count();
    if (cards !== 9) throw new Error(`esperava 9 famílias, veio ${cards}`);
    await expectText(page, 'Faltam');
    await expectText(page, 'Histórico');
    await shot('aluno-conquistas');
  });
  await step('API: conquistas marcadas como vistas após o aviso', async () => {
    const token = await page.evaluate(() => localStorage.getItem('token'));
    const r = await fetch(`${API}/student/achievements`, { headers: { Authorization: `Bearer ${token}` } });
    const data = await r.json();
    if (data.unlocked.some((a) => !a.seen)) throw new Error('ainda há conquistas não vistas');
    const streak = data.families.find((f) => f.code === 'STREAK');
    if (!(streak.nextTarget > streak.previousTarget)) throw new Error('próximo alvo inválido');
  });
  await step('perfil do aluno mostra conquistas reais', async () => {
    await page.goto(`${BASE}/student/profile`);
    await expectText(page, 'níveis');
    await expectText(page, 'Editar dados e senha');
  });

  await step('minha conta: editar nome atualiza o menu', async () => {
    await page.goto(`${BASE}/student/account`);
    await page.getByRole('heading', { name: 'Minha conta' }).waitFor();
    await page.getByLabel('Nome', { exact: true }).fill('Caio Editado');
    await page.getByRole('button', { name: 'Salvar alterações' }).click();
    await expectText(page, 'Dados atualizados');
    await page.locator('aside').getByText('Caio Editado', { exact: false }).first().waitFor();
    await shot('aluno-conta');
  });
  await step('minha conta: usuário já usado mostra erro no campo', async () => {
    await page.getByLabel('Nome de usuário').fill(creds.teacher);
    await page.getByRole('button', { name: 'Salvar alterações' }).click();
    await expectText(page, 'já está em uso');
    await page.getByLabel('Nome de usuário').fill(who);
  });
  const newUser = `${who}_x`;
  await step('minha conta: trocar usuário mantém a sessão (token novo)', async () => {
    await page.getByLabel('Nome de usuário').fill(newUser);
    await page.getByRole('button', { name: 'Salvar alterações' }).click();
    await expectText(page, 'Dados atualizados');
    await page.goto(`${BASE}/student/dashboard`);
    await expectText(page, 'Meta da semana');
    if (!page.url().includes('/student/dashboard')) throw new Error('sessão perdida após trocar usuário');
  });
  await step('minha conta: senha atual errada é recusada', async () => {
    await page.goto(`${BASE}/student/account`);
    await page.getByLabel('Senha atual').fill('Errada@123');
    await page.getByLabel('Nova senha', { exact: true }).fill('Nova@1234');
    await page.getByLabel('Confirmar nova senha').fill('Nova@1234');
    await page.getByRole('button', { name: 'Alterar senha' }).click();
    await expectText(page, 'senha atual está incorreta');
  });
  await step('minha conta: trocar senha e entrar com a nova', async () => {
    await page.getByLabel('Senha atual').fill(creds.pwd);
    await page.getByRole('button', { name: 'Alterar senha' }).click();
    await expectText(page, 'Senha alterada');
    await page.locator('main').getByRole('button', { name: 'Sair da conta' }).click();
    await page.getByRole('button', { name: 'Sair', exact: true }).click();
    await page.waitForURL(/\/login/);
    await login(page, newUser, 'Nova@1234');
  });
  await step('restaura usuário e senha originais', async () => {
    await page.goto(`${BASE}/student/account`);
    await page.getByLabel('Nome de usuário').fill(who);
    await page.getByLabel('Nome', { exact: true }).fill('Caio');
    await page.getByRole('button', { name: 'Salvar alterações' }).click();
    await expectText(page, 'Dados atualizados');
    await page.getByLabel('Senha atual').fill('Nova@1234');
    await page.getByLabel('Nova senha', { exact: true }).fill(creds.pwd);
    await page.getByLabel('Confirmar nova senha').fill(creds.pwd);
    await page.getByRole('button', { name: 'Alterar senha' }).click();
    await expectText(page, 'Senha alterada');
  });

  // ---------- Professor ----------
  await step('login professor', async () => {
    await page.evaluate(() => localStorage.clear());
    await login(page, creds.teacher, creds.pwd);
  });
  await step('painel do professor: atenção e conquistas dos alunos', async () => {
    await expectText(page, 'Precisam de atenção');
    await expectText(page, 'Conquistas recentes dos alunos');
    await expectText(page, 'Conclusão média');
    await page.getByRole('heading', { name: /Conquistas recentes/ }).locator('xpath=ancestor::section').getByRole('button').first().waitFor();
    await shot('professor-painel');
  });
  await step('análises: alunos ativos, distribuição das notas e abas', async () => {
    await page.goto(`${BASE}/teacher/analytics`);
    await expectText(page, 'Alunos ativos por semana');
    await expectText(page, 'Distribuição das notas');
    await expectText(page, 'Desempenho por aba');
    await shot('professor-analises');
  });
  await step('detalhe do aluno mostra conquistas', async () => {
    await page.goto(`${BASE}/teacher/students`);
    await page.getByText('Caio', { exact: false }).first().click();
    await page.getByRole('heading', { name: 'Conquistas' }).waitFor();
    await expectText(page, 'meta da semana');
    await shot('professor-aluno-conquistas');
  });
  await step('professor define nome na conta e o painel cumprimenta pelo nome', async () => {
    await page.goto(`${BASE}/teacher/account`);
    await page.getByLabel('Nome (opcional)', { exact: true }).fill('Marina');
    await page.getByLabel('Sobrenome (opcional)', { exact: true }).fill('Prof');
    await page.getByRole('button', { name: 'Salvar alterações' }).click();
    await expectText(page, 'Dados atualizados');
    await page.goto(`${BASE}/teacher/dashboard`);
    await expectText(page, 'Olá, Marina');
  });

  // ---------- Celular ----------
  await step('celular: conquistas e conta sem rolagem horizontal', async () => {
    await page.setViewportSize({ width: 390, height: 844 });
    for (const path of ['/teacher/account', '/teacher/dashboard', '/teacher/analytics']) {
      await page.goto(`${BASE}${path}`);
      await page.waitForTimeout(800);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
      if (overflow) throw new Error(`rolagem horizontal em ${path}`);
    }
    await shot('mobile-professor-painel');
  });

  await finish();
})();
