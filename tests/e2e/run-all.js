// Executa todos os cenários em sequência (front em :5173 e API em :8080; cria contas com sufixo aleatório).
const { execFileSync } = require('child_process');
const run = (file, env = {}) => execFileSync(process.execPath, [file], { stdio: 'inherit', cwd: __dirname, env: { ...process.env, ...env } });
run('01-auth-teacher.js');
run('02-teacher-flow.js');
run('new-student.js');
run('03-student-flow.js', { WHO: 'student3', NAME: 'Caio' });
run('04-grading-mobile.js');
run('05-content-builder.js');
run('06-account-achievements.js', { });
