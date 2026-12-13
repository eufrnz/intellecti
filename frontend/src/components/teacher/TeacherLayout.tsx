import { LayoutDashboard, BookOpen, ClipboardList, Users, BarChart2, User, FolderOpen, Settings } from 'lucide-react';
import { AppShell } from '../shared/AppShell';

const navItems = [
  { id: '/teacher/dashboard', label: 'Painel', icon: LayoutDashboard },
  { id: '/teacher/study-plans', label: 'Planos de estudo', icon: BookOpen },
  { id: '/teacher/activities', label: 'Atividades', icon: FolderOpen },
  { id: '/teacher/assignments', label: 'Atribuições', icon: ClipboardList },
  { id: '/teacher/students', label: 'Alunos', icon: Users },
  { id: '/teacher/analytics', label: 'Análises', icon: BarChart2 },
  { id: '/teacher/profile', label: 'Perfil', icon: User },
  { id: '/teacher/account', label: 'Minha conta', icon: Settings },
];

function getPageTitle(path: string) {
  if (path.startsWith('/teacher/study-plans') || path === '/teacher/create-plan') return 'Planos de estudo';
  if (path.startsWith('/teacher/activities')) return 'Atividades';
  if (path.startsWith('/teacher/students')) return 'Alunos';
  if (path === '/teacher/dashboard') return 'Painel';
  if (path === '/teacher/assignments') return 'Atribuições';
  if (path === '/teacher/analytics') return 'Análises';
  if (path === '/teacher/profile') return 'Perfil';
  if (path === '/teacher/account') return 'Minha conta';
  return 'Portal do professor';
}

function isActiveItem(id: string, path: string) {
  return (
    path === id ||
    (id === '/teacher/study-plans' && path === '/teacher/create-plan') ||
    (id !== '/teacher/dashboard' && path.startsWith(`${id}/`))
  );
}

export function TeacherLayout() {
  return (
    <AppShell
      items={navItems}
      portalLabel="Portal do professor"
      profilePath="/teacher/profile"
      isActiveItem={isActiveItem}
      getPageTitle={getPageTitle}
    />
  );
}
